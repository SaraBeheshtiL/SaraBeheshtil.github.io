class MusicPlayer {
  constructor() {
    this.synth = null;

    this.part = null;

    this.score = null;

    this.playing = false;

    this.unlocked = false;

    this.currentName = "";

    this.activeKeys = [];

    this.generation = 0;

    // Correspond to the keyboard's 14 white keys.

    this.pianoNotes = [
      "C3",
      "D3",
      "E3",
      "F3",
      "G3",
      "A3",
      "B3",

      "C4",
      "D4",
      "E4",
      "F4",
      "G4",
      "A4",
      "B4",
    ];
  }

  // =========================
  // ENABLE BROWSER AUDIO
  // =========================

  async unlock() {
    try {
      await Tone.start();

      this.unlocked = true;

      this.status("Audio is ready.");

      // Play a saved composition if audio was blocked.

      if (this.score && !this.playing) {
        this.play(this.score);
      }
    } catch (error) {
      this.unlocked = false;

      console.error(error);

      this.status("Audio unavailable: " + error.message);
    }
  }

  // =========================
  // CREATE THE INSTRUMENT
  // =========================

  createInstrument() {
    this.synth = new Tone.PolySynth(Tone.Synth).toDestination();

    // Create a soft piano-like sound.

    this.synth.set({
      oscillator: {
        type: "triangle",
      },

      envelope: {
        attack: 0.008,
        decay: 0.25,
        sustain: 0.15,
        release: 0.5,
      },
    });

    this.synth.volume.value = -14;
  }

  // =========================
  // PLAY AN AI COMPOSITION
  // =========================

  play(composition) {
    this.stopPlayback();

    this.score = composition;

    this.currentName = composition.title;

    if (!this.unlocked) {
      this.status("Composition ready. Click Enable audio.");

      return;
    }

    this.createInstrument();

    let generation = this.generation;

    let synth = this.synth;

    let transport = Tone.getTransport();

    // The AI determines the tempo.

    transport.bpm.value = composition.tempo;

    let secondsPerBeat = 60 / composition.tempo;

    let elapsedBeats = 0;

    let events = [];

    // Convert the AI notes into scheduled events.

    for (let event of composition.notes) {
      let duration = event.beats * secondsPerBeat;

      // Remove rests from the playable notes.

      let pitches = [event.left, event.right].filter((note) => note !== "rest");

      // Convert note names into keyboard indices.

      let keys = pitches
        .map((note) => this.pianoNotes.indexOf(note))
        .filter((index) => index >= 0);

      // Tone.js transport position in musical ticks.

      let ticks = Math.round(elapsedBeats * transport.PPQ);

      events.push([
        ticks + "i",

        {
          pitches: pitches,
          duration: duration,
          keys: keys,
        },
      ]);

      elapsedBeats += event.beats;
    }

    // Schedule all the musical events.

    this.part = new Tone.Part(
      (time, event) => {
        if (generation !== this.generation) {
          return;
        }

        // Produce the sound.

        if (event.pitches.length > 0) {
          synth.triggerAttackRelease(
            event.pitches,
            event.duration * 0.85,
            time,
            0.65,
          );
        }

        // Synchronize the visual piano keys
        // with the sound.

        Tone.getDraw().schedule(() => {
          if (generation !== this.generation) {
            return;
          }

          this.activeKeys = event.keys;
        }, time);

        // Release the visual keys.

        Tone.getDraw().schedule(
          () => {
            if (generation === this.generation) {
              this.activeKeys = [];
            }
          },
          time + event.duration * 0.85,
        );
      },

      events,
    );

    // Repeat the complete composition.

    this.part.loop = true;

    this.part.loopEnd = Math.round(elapsedBeats * transport.PPQ) + "i";

    this.part.start(0);

    this.playing = true;

    transport.start("+0.1", 0);

    this.status(
      'Now playing "' + composition.title + '" — ' + composition.tempo + " BPM",
    );
  }

  // =========================
  // STOP CURRENT COMPOSITION
  // =========================

  stopPlayback() {
    this.generation++;

    this.playing = false;

    this.activeKeys = [];

    if (this.part) {
      this.part.stop();

      this.part.dispose();

      this.part = null;
    }

    if (this.unlocked) {
      let transport = Tone.getTransport();

      transport.stop();

      transport.cancel(0);

      transport.position = 0;
    }

    if (this.synth) {
      this.synth.dispose();

      this.synth = null;
    }
  }

  stop() {
    this.stopPlayback();

    this.score = null;

    this.currentName = "";

    this.status("");
  }

  status(message) {
    let element = document.querySelector("#audio-status");

    if (element) {
      element.textContent = message;
    }
  }
}
