class MusicPlayer {
  constructor() {
    // Music for different facial expressions
    this.tracks = {
      happy: "./music/happy.mp3",
      calming: "./music/calming.mp3",
      playful: "./music/playful.mp3",
      peaceful: "./music/peaceful.mp3",
      sad: "./music/sad.mp3",
      crying: "./music/crying.mp3",
      angry: "./music/angry.mp3",
      tired: "./music/tired.mp3",
    };

    // Use one audio element for all recordings
    this.audio = new Audio();
    this.audio.loop = true;
    this.audio.volume = 0.4;
    this.audio.preload = "auto";
    this.currentName = "";
    this.playing = false;
    this.requestID = 0;
  }

  // Play the selected music
  async play(name, retry = false) {
    // Use peaceful music if the category does not exist
    if (!Object.hasOwn(this.tracks, name)) {
      name = "peaceful";
    }

    // Avoid restarting the same music in draw()
    if (this.currentName === name && !retry) {
      return;
    }

    let id = ++this.requestID;

    // Stop the previous recording
    this.audio.pause();
    this.playing = false;

    // Select the new recording
    this.currentName = name;
    this.audio.src = this.tracks[name];

    // Clear previous error messages
    this.status("");

    try {
      await this.audio.play();

      // Ignore outdated playback requests
      if (id !== this.requestID) return;

      this.playing = true;

      this.status("Now playing: " + name);

      console.log("Now playing:", this.audio.src);
    } catch (error) {
      if (id !== this.requestID) return;

      this.playing = false;

      console.error("Audio:", error);

      console.log("Requested music:", this.audio.src);

      if (error.name === "NotAllowedError") {
        this.status("Playback blocked. Please click Retry music.");
      } else if (error.name === "NotSupportedError") {
        this.status(
          "Could not load " +
            this.tracks[name] +
            ". Check the filename and folder.",
        );
      } else {
        this.status("Music error: " + error.message);
      }
    }
  }

  // Stop playing music
  stop() {
    this.requestID++;
    this.audio.pause();
    this.audio.currentTime = 0;
    this.playing = false;
    this.currentName = "";
    this.status("");
  }

  // Update the audio status in HTML
  status(message) {
    let element = document.querySelector("#audio-status");
    if (element) {
      element.textContent = message;
    }
  }
}
