class Brain {
  constructor(musicPlayer) {
    // Connect the brain to its musical instrument.
    this.player = musicPlayer;

    // AI request settings.
    this.enabled = false;
    this.controller = null;
    this.revision = 0;

    // Wait only 3 seconds between requests.
    this.cooldown = 3000;

    // Maximum time allowed for AI generation.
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

    this.generationTime = 0;

    this.setMessage("");
  }

  // =========================
  // START AND STOP
  // =========================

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

      // Remember only the latest three expressions.
      if (this.memory.length > 3) {
        this.memory.shift();
      }

      console.log("Monkey observes:", expression);
    }

    // =========================
    // CHECK THE DAILY API LIMIT
    // =========================

    if (this.dailyLimitReached) {
      this.status("Daily OpenRouter limit reached.");

      return;
    }

    // =========================
    // CHECK THE API KEY
    // =========================

    let key = document.querySelector("#key");

    if (!key || !key.value.trim()) {
      this.status("Enter your OpenRouter API key.");

      return;
    }

    // =========================
    // CONTROL AI REQUESTS
    // =========================

    // Prevent simultaneous requests and
    // unnecessary repeated compositions.

    if (this.thinking || !this.pending || millis() < this.nextRequestAt) {
      return;
    }

    this.thinking = true;
    this.pending = false;

    // Start the cooldown when the request begins.
    // It runs while the AI is composing.

    this.nextRequestAt = millis() + this.cooldown;

    let revision = this.revision;

    let controller = new AbortController();

    this.controller = controller;

    // Cancel requests that take too long.

    let timeout = setTimeout(() => {
      controller.abort();
    }, this.requestTimeout);

    // =========================
    // MONKEY'S PERSONALITY
    // =========================

    // A shorter prompt reduces unnecessary input
    // while preserving MonkeyTune's creativity.

    let prompt = `

You are MonkeyTune, a fictional little monkey
who is a pianist, composer, and musical companion.

You are affectionate, curious, imaginative,
playful, expressive, and occasionally mischievous.

You communicate through original piano music
and short, thoughtful messages.


CURRENT FACIAL CUE:

${expression}


RECENT FACIAL CUES:

${this.memory.join(", ")}


RECENT MESSAGES:

${this.messageMemory.join("\n") || "None yet."}


RECENT COMPOSITION TITLES:

${this.compositionMemory.join(", ") || "None yet."}


YOUR PREVIOUS MOOD:

${this.mood}


YOUR CREATIVE TASK:

Compose an original short piano piece
in response to the participant's facial cue.

Choose your own melody, harmony,
rhythm, tempo, title, and emotional character.

You do not have to mirror the participant.

Facial cues are imperfect observations.
Do not assume you know the participant's feelings.


MUSICAL REQUIREMENTS:

Create exactly 8 musical events.

Choose a tempo between 50 and 140 BPM.

Available left-hand notes:
C3, D3, E3, F3, G3, A3, B3, rest.

Available right-hand notes:
C4, D4, E4, F4, G4, A4, B4, rest.

Each event contains:
left: a left-hand note or rest.
right: a right-hand note or rest.
beats: 0.5, 1, 1.5, or 2.

Both notes play simultaneously.

Use the left hand for harmony or bass
and the right hand for melody.

Create coherent musical phrases,
expressive rhythms, and variation.

Make the composition loop naturally.

Compose original music rather than
reproducing existing songs.


YOUR MUSICAL EXPRESSION:

For playful music, you may use faster rhythms,
ascending melodies, and lively movement.

For peaceful music, you may use slower rhythms,
gentle intervals, and longer notes.

For curious music, you may use unexpected
but coherent melodic changes.

For concerned or reflective music,
you may use soft, descending phrases.

These are possibilities, not fixed rules.

Make your own musical decisions.


YOUR MESSAGE:

Write one or two short, original sentences.

Speak as a little monkey pianist,
not as an assistant or therapist.

Connect your message to the composition.

You may refer to your piano, little paws,
tail, imagination, or musical adventures.

You may occasionally call the participant "Luv".

Do not repeat previous messages.
Do not diagnose emotions.


YOUR FACIAL REACTION:

Choose one mood that fits your composition:

happy: playful, cheerful, excited.

gentle: peaceful, calm, affectionate.

curious: intrigued, interested, surprised.

concerned: sympathetic, caring.

sleepy: quiet, relaxed, drowsy.

Explore different moods.

Do not automatically choose gentle.

Avoid repeating your previous mood
unless it genuinely fits your new composition.

Your mood is your own creative response,
not a copy of the participant's facial expression.


OUTPUT:

Return ONLY a valid JSON object containing:

{
  "message": "Original short message",
  "title": "Original composition title",
  "mood": "curious",
  "tempo": 95,
  "notes": [
    {
      "left": "C3",
      "right": "E4",
      "beats": 1
    }
  ]
}

The example only demonstrates the format.

Generate exactly 8 original musical events.

Do not copy the example.

Do not include Markdown or explanations.

`;

    // =========================
    // GENERATE MUSIC AND MESSAGE
    // =========================

    this.status("Monkey is composing music...");

    // Measure how long the AI request takes.

    let generationStart = millis();

    try {
      console.log("Requesting AI composition for:", expression);

      let answer = await chat(prompt, controller.signal);

      // Ignore responses from stopped sessions.

      if (!this.enabled || revision !== this.revision) {
        return;
      }

      if (controller.signal.aborted) {
        throw new Error("Composition request timed out.");
      }

      // Calculate AI generation time.

      this.generationTime = (millis() - generationStart) / 1000;

      console.log(
        "AI generation took:",
        this.generationTime.toFixed(2),
        "seconds",
      );

      // Check whether the AI returned content.

      if (typeof answer !== "string" || !answer.trim()) {
        throw new Error("The AI returned an empty composition.");
      }

      // Remove Markdown formatting.

      answer = answer
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");

      // Convert the AI response to a JavaScript object.

      let result = JSON.parse(answer);

      // Validate the generated composition.

      let composition = this.validateComposition(result);

      // =========================
      // STORE AI CREATIVE DECISIONS
      // =========================

      this.composition = composition;

      this.music = composition.title;

      this.mood = composition.mood;

      // Remember recent messages.

      this.messageMemory.push(composition.message);

      if (this.messageMemory.length > 3) {
        this.messageMemory.shift();
      }

      // Remember only composition titles.
      // Do not send all previous musical notes
      // back to OpenRouter.

      this.compositionMemory.push(composition.title);

      if (this.compositionMemory.length > 3) {
        this.compositionMemory.shift();
      }

      // Display the AI-generated message.

      this.setMessage(composition.message);

      // =========================
      // DEBUGGING INFORMATION
      // =========================

      console.log("Participant's facial cue:", expression);

      console.log("Current detected facial cue:", this.expression);

      console.log("Monkey's AI-generated mood:", composition.mood);

      console.log("Monkey says:", composition.message);

      console.log("Composition:", composition.title);

      console.log("Tempo:", composition.tempo);

      console.table(composition.notes);

      // IMPORTANT:
      // Do not restart the cooldown here.
      // The cooldown has already been running
      // during AI generation.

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
            " BPM in " +
            this.generationTime.toFixed(1) +
            " seconds.",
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

        // =========================
        // DAILY API LIMIT
        // =========================

        if (message.includes("free-models-per-day")) {
          this.dailyLimitReached = true;

          this.status("Daily OpenRouter limit reached.");
        }

        // =========================
        // OTHER RATE LIMITS
        // =========================
        else if (message.includes("429") || /rate limit/i.test(message)) {
          // Wait one minute before trying again.

          this.nextRequestAt = millis() + 60000;

          // Allow another request after the delay,
          // provided a valid face is still detected.

          this.pending = this.expression !== null;

          this.status("OpenRouter is rate limited. Waiting before retrying.");
        }

        // =========================
        // REQUEST TIMEOUT
        // =========================
        else if (error.name === "AbortError" || controller.signal.aborted) {
          this.status("Monkey took too long to compose.");
        }

        // =========================
        // OTHER ERRORS
        // =========================
        else {
          this.status("Could not generate composition: " + message);
        }

        // Keep playing the previous composition.
        // Keep the previous AI message visible.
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

    // Check the AI-generated message.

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

    // The prompt requests exactly 8 events.
    // Accept up to 16 to avoid rejecting an
    // otherwise valid musical composition.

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

    // Make sure that the composition
    // contains at least one playable note.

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

    // Keep the previous music and message.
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

  // =========================
  // TYPING ANIMATION
  // =========================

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

  // =========================
  // INTERFACE STATUS
  // =========================

  status(message) {
    document.querySelector("#status").textContent = message;
  }
}
