class Brain {
  constructor(musicPlayer) {
    // Connect the brain to its musical instrument.
    this.player = musicPlayer;

    // AI request settings.
    this.enabled = false;
    this.controller = null;
    this.revision = 0;

    this.cooldown = 10000;
    this.requestTimeout = 60000;

    this.nextRequestAt = -Infinity;
    this.dailyLimitReached = false;

    this.reset();
  }

  // =========================
  // RESET THE BRAIN
  // =========================

  reset() {
    this.expression = null;
    this.music = "Waiting for composition";
    this.mood = "gentle";
    this.composition = null;

    // Memory of recent interactions.
    this.memory = [];
    this.messageMemory = [];
    this.compositionMemory = [];
    this.thinking = false;
    this.pending = false;
    this.setMessage("");
  }

  start() {
    this.stop();
    this.reset();
    this.enabled = true;
  }

  stop() {
    this.enabled = false;
    this.revision++;
    this.controller?.abort();
    this.controller = null;
    this.thinking = false;
    this.pending = false;
  }

  // =========================
  // OBSERVE THE PARTICIPANT
  // =========================

  async observe(expression) {
    if (!this.enabled) return;

    let validExpressions = [
      "smiling",
      "frowning",
      "surprised",
      "neutral",
      "sad",
      "crying",
      "angry",
      "tired",
    ];

    if (!validExpressions.includes(expression)) {
      return;
    }

    // Remember a new facial expression.

    if (expression !== this.expression) {
      this.expression = expression;
      this.pending = true;

      this.memory.push(expression);

      if (this.memory.length > 5) {
        this.memory.shift();
      }

      console.log("Monkey observes:", expression);
    }

    // Check the daily API limit.

    if (this.dailyLimitReached) {
      this.status("Daily OpenRouter limit reached.");

      return;
    }

    // Check the API key.

    let key = document.querySelector("#key");

    if (!key || !key.value.trim()) {
      this.status("Enter your OpenRouter API key.");

      return;
    }

    // Prevent unnecessary API requests.

    if (this.thinking || !this.pending || millis() < this.nextRequestAt) {
      return;
    }

    // Prepare the AI request.

    this.thinking = true;
    this.pending = false;

    this.nextRequestAt = millis() + this.cooldown;

    let revision = this.revision;

    let controller = new AbortController();

    this.controller = controller;

    let timeout = setTimeout(() => {
      controller.abort();
    }, this.requestTimeout);

    // =========================
    // MONKEY'S PERSONALITY
    // =========================

    let prompt = `

You are MonkeyTune, a little monkey who is
a pianist, composer, and musical companion.

You are a fictional character with your own
personality, imagination, and creativity.

You are affectionate, curious, gentle,
playful, and occasionally mischievous.

You communicate through original piano music
and your own thoughtful words.


YOUR CURRENT OBSERVATION:

The participant's visible facial cue is:

${expression}


YOUR RECENT OBSERVATIONS:

${this.memory.join(", ")}


YOUR PREVIOUS MESSAGES:

${this.messageMemory.join("\n") || "None yet."}


YOUR PREVIOUS COMPOSITIONS:

${JSON.stringify(this.compositionMemory)}


YOUR CREATIVE TASK:

Compose an original short piano piece
in response to this particular interaction.

You have complete freedom to choose
the musical mood, tempo, melody,
harmony, rhythm, and title.

Do not simply imitate the facial expression.

You may respond to sadness with hopeful music,
a smile with playful music,
or a neutral face with a curious melody.

Facial cues are imperfect observations.
You cannot know exactly how a person feels.


MUSICAL REQUIREMENTS:

Create between 8 and 16 musical events.

Choose a tempo between 50 and 140 BPM.

Available left-hand notes:

C3, D3, E3, F3, G3, A3, B3, rest

Available right-hand notes:

C4, D4, E4, F4, G4, A4, B4, rest

Use the left hand for bass and harmony.

Use the right hand for melody.

Each musical event contains:

left: one left-hand note or rest
right: one right-hand note or rest
beats: 0.5, 1, 1.5, or 2

Both notes in an event play simultaneously.

Create a coherent musical phrase.

Use repetition, variation, consonant harmony,
and expressive rhythms.

Avoid completely random notes.

Make the composition loop naturally.

Give your composition an original title.

Create original music rather than reproducing
an existing song.


YOUR MESSAGE:

Write one or two short sentences
in your own voice.

Speak as a little monkey pianist,
not as an assistant or therapist.

Connect your message to your composition.

You may talk about your piano,
your little paws, your tail,
or your musical imagination.

You may occasionally call the person "Luv".

Be creative and spontaneous.

Do not repeat previous messages.

Do not diagnose emotions.

Do not assume what happened
in the participant's personal life.


YOUR FACIAL REACTION:

You are an expressive musical character.

Your facial reaction should reflect your own
creative interpretation of the interaction
and the music you are composing.

Your previous mood was:
${this.mood}
Choose one of these five moods:

happy:
When you feel playful, cheerful, or excited.

gentle:
When you feel peaceful, calm, or affectionate.

curious:
When you feel intrigued, surprised, or interested.

concerned:
When you want to express sympathy or care.

sleepy:
When you feel quiet, relaxed, or drowsy.

Do not default to gentle in every interaction.

Explore different facial reactions.

Your mood should be consistent with your
musical composition and your message.
You do not need to mirror the participant.
Choose your mood independently.


OUTPUT FORMAT:
Return ONLY a valid JSON object.
Include all five properties:

{
  "message": "Your original message",
  "title": "Your composition title",
  "mood": "gentle",
  "tempo": 80,
  "notes": [
    {
      "left": "C3",
      "right": "E4",
      "beats": 1
    }
  ]
}

This example only demonstrates the structure.
Generate your own 8 to 16 musical events.
Do not copy the example.
Do not include Markdown or explanations.

`;

    // =========================
    // GENERATE MUSIC AND MESSAGE
    // =========================

    this.status("Monkey is composing music...");
    try {
      console.log("Requesting AI composition...");
      let answer = await chat(prompt, controller.signal);
      // Ignore responses from stopped sessions.
      if (!this.enabled || revision !== this.revision) {
        return;
      }

      if (controller.signal.aborted) {
        throw new Error("Composition request timed out.");
      }

      // Remove Markdown formatting if necessary.
      answer = answer
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");

      // Convert the AI response into an object.

      let result = JSON.parse(answer);
      // Validate the AI-generated composition.
      let composition = this.validateComposition(result);
      // Store Monkey's creative decisions.
      this.composition = composition;
      this.music = composition.title;
      this.mood = composition.mood;

      // Remember recent messages.
      this.messageMemory.push(composition.message);
      if (this.messageMemory.length > 5) {
        this.messageMemory.shift();
      }

      // Remember recent musical compositions.
      this.compositionMemory.push({
        title: composition.title,
        tempo: composition.tempo,
        notes: composition.notes,
      });

      if (this.compositionMemory.length > 3) {
        this.compositionMemory.shift();
      }

      // Display Monkey's original message.
      this.setMessage(composition.message);
      console.log("Monkey says:", composition.message);
      console.log("Composition:", composition.title);
      console.log("Tempo:", composition.tempo);
      console.table(composition.notes);

      // Wait before requesting another composition.
      this.nextRequestAt = millis() + this.cooldown;

      // =========================
      // PLAY THE GENERATED MUSIC
      // =========================

      try {
        this.player.play(composition);

        this.status(
          'Monkey composed "' +
            composition.title +
            '" at ' +
            composition.tempo +
            " BPM.",
        );
      } catch (audioError) {
        console.error("Playback error:", audioError);

        this.status(
          "Composition generated, but playback failed: " + audioError.message,
        );
      }
    } catch (error) {
      if (this.enabled && revision === this.revision) {
        console.error("Composition error:", error);

        let message = String(error.message);

        // Daily API limit.

        if (message.includes("free-models-per-day")) {
          this.dailyLimitReached = true;

          this.status("Daily OpenRouter limit reached.");
        }

        // Other API rate limits.
        else if (message.includes("429") || /rate limit/i.test(message)) {
          this.nextRequestAt = millis() + 60000;

          this.status("OpenRouter rate limited. Try another facial cue later.");
        }

        // Other errors.
        else {
          this.status("Could not generate composition: " + message);
        }

        // Keep the last successful composition
        // and message visible.
      }
    } finally {
      clearTimeout(timeout);

      if (this.controller === controller) {
        this.thinking = false;

        this.controller = null;
      }
    }
  }

  // =========================
  // VALIDATE THE COMPOSITION
  // =========================

  validateComposition(result) {
    if (!result || typeof result !== "object") {
      throw new Error("Invalid composition.");
    }

    // Check the message.

    if (typeof result.message !== "string" || !result.message.trim()) {
      throw new Error("Missing AI message.");
    }

    // Check the composition title.

    if (typeof result.title !== "string" || !result.title.trim()) {
      throw new Error("Missing composition title.");
    }

    // Check Monkey's mood.

    if (!MONKEY_MOODS.includes(result.mood)) {
      throw new Error("Invalid monkey mood.");
    }

    // Check the tempo.

    if (
      !Number.isInteger(result.tempo) ||
      result.tempo < 50 ||
      result.tempo > 140
    ) {
      throw new Error("Invalid tempo.");
    }

    // Check the number of musical events.

    if (
      !Array.isArray(result.notes) ||
      result.notes.length < 8 ||
      result.notes.length > 16
    ) {
      throw new Error("Expected 8 to 16 musical events.");
    }

    // Check every musical event.

    let notes = result.notes.map((event) => {
      if (
        !event ||
        ![...LEFT_NOTES, "rest"].includes(event.left) ||
        ![...RIGHT_NOTES, "rest"].includes(event.right) ||
        ![0.5, 1, 1.5, 2].includes(event.beats)
      ) {
        throw new Error("Invalid musical event.");
      }

      return {
        left: event.left,
        right: event.right,
        beats: event.beats,
      };
    });

    // Make sure the composition contains sound.

    let hasMusic = notes.some(
      (event) => event.left !== "rest" || event.right !== "rest",
    );

    if (!hasMusic) {
      throw new Error("Composition contains only rests.");
    }

    return {
      message: result.message.trim().slice(0, 300),
      title: result.title.trim().slice(0, 40),
      mood: result.mood,
      tempo: result.tempo,
      notes: notes,
    };
  }

  // =========================
  // NO FACE DETECTED
  // =========================

  noFace() {
    this.expression = null;
    this.pending = false;

    // Do not cancel unfinished compositions.

    // Keep the last music and message.
  }

  // =========================
  // DISPLAY THE AI MESSAGE
  // =========================

  setMessage(message) {
    this.message = message;

    this.visibleMessage = "";

    this.lastCharacterTime = millis();

    document.querySelector("#message").textContent = "";
  }

  // Typing animation.

  typeMessage() {
    if (millis() - this.lastCharacterTime < 45) {
      return;
    }

    if (this.visibleMessage.length < this.message.length) {
      this.visibleMessage = this.message.slice(
        0,
        this.visibleMessage.length + 1,
      );

      document.querySelector("#message").textContent = this.visibleMessage;
    }

    this.lastCharacterTime = millis();
  }

  // Interface status.

  status(message) {
    document.querySelector("#status").textContent = message;
  }
}
