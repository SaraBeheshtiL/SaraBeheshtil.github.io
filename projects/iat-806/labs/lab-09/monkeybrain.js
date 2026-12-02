class Brain {
  constructor(musicPlayer) {
    // Connect the brain to its musical instrument.
    this.player = musicPlayer;

    // AI request settings.
    this.enabled = false;
    this.controller = null;
    this.revision = 0;

    this.cooldown = 3000;
    this.requestTimeout = 60000;

    this.nextRequestAt = -Infinity;
    this.dailyLimitReached = false;

    // Appropriate reactions for each facial cue.
    // The first mood is the immediate reaction.
    // The AI can choose from the available options.

    this.appropriateMoods = {
      smiling: ["happy", "curious"],
      frowning: ["concerned", "gentle"],
      surprised: ["curious", "happy"],
      neutral: ["gentle", "curious", "happy"],
      sad: ["concerned", "gentle"],
      crying: ["concerned", "gentle"],
      angry: ["concerned", "gentle"],
      tired: ["sleepy", "gentle"],
    };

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

    // Ignore unsupported facial cues.

    if (!Object.hasOwn(this.appropriateMoods, expression)) {
      return;
    }

    // =========================
    // IMMEDIATE FACIAL REACTION
    // =========================

    if (expression !== this.expression) {
      this.expression = expression;

      this.pending = true;

      // Immediately change Monkey's mood.
      // No need to wait for OpenRouter.

      this.mood = this.appropriateMoods[expression][0];

      // Remember recent facial expressions.

      this.memory.push(expression);

      if (this.memory.length > 3) {
        this.memory.shift();
      }

      console.log("Monkey observes:", expression);

      console.log("Immediate monkey mood:", this.mood);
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

    if (this.thinking || !this.pending || millis() < this.nextRequestAt) {
      return;
    }

    this.thinking = true;
    this.pending = false;

    // The cooldown runs during AI generation.

    this.nextRequestAt = millis() + this.cooldown;

    let revision = this.revision;

    let controller = new AbortController();

    this.controller = controller;

    let timeout = setTimeout(() => {
      controller.abort();
    }, this.requestTimeout);

    // Get appropriate moods for this facial cue.

    let allowedMoods = this.appropriateMoods[expression];

    // =========================
    // MONKEY'S PERSONALITY
    // =========================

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


YOUR CURRENT MOOD:

${this.mood}


YOUR CREATIVE TASK:

Compose an original short piano piece
in response to this particular interaction.

Choose your own melody, harmony,
rhythm, tempo, and composition title.

Your musical response should be sensitive
to the participant's visible facial cue.

Facial cues are imperfect observations.
Do not assume you know exactly how
the participant feels.


YOUR FACIAL REACTION:

You are an emotionally responsive
musical companion.

For the current facial cue, you MUST choose
your mood from these options:

${allowedMoods.join(", ")}

The available moods have these meanings:

happy:
Playful, cheerful, or excited.

gentle:
Peaceful, calm, or affectionate.

curious:
Intrigued, interested, or surprised.

concerned:
Sympathetic, caring, or thoughtful.

sleepy:
Quiet, relaxed, or drowsy.

Never choose a mood outside
the permitted options.

Do not respond to sadness or crying
with a happy facial reaction.

Your composition and message should
be consistent with your chosen mood.


MUSICAL REQUIREMENTS:

Create exactly 8 musical events.

Choose a tempo between 50 and 140 BPM.

Available left-hand notes:

C3, D3, E3, F3, G3, A3, B3, rest.

Available right-hand notes:

C4, D4, E4, F4, G4, A4, B4, rest.

Each musical event contains:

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


MUSICAL EXPRESSION:

If your chosen mood is happy,
you may use lively rhythms,
ascending melodies, and playful harmonies.

If your chosen mood is gentle,
you may use peaceful rhythms,
soft intervals, and longer notes.

If your chosen mood is curious,
you may use unexpected melodic movements,
interesting rhythms, and playful variation.

If your chosen mood is concerned,
you may use slower melodies,
reflective harmonies, and descending phrases.

If your chosen mood is sleepy,
you may use slow rhythms,
minimal melodies, and repeated soft patterns.

These are creative suggestions,
not predefined compositions.

Make your own musical decisions.


YOUR MESSAGE:

Write one or two short original sentences.

Speak as a little monkey pianist,
not as an assistant or therapist.

Connect your message to the music
you have composed.

You may refer to your piano,
little paws, tail, musical imagination,
or imaginary adventures.

You may occasionally call
the participant "Luv".

Be creative and spontaneous.

Do not repeat previous messages.

Do not diagnose emotions.

Do not assume what happened
in the participant's personal life.

If the participant looks sad or concerned,
offer gentle companionship.

If the participant smiles,
you may respond playfully.

If the participant looks tired,
create a quiet atmosphere.


OUTPUT FORMAT:

Return ONLY a valid JSON object
with these five properties:

{
  "message": "Original short message",
  "title": "Original composition title",
  "mood": "${allowedMoods[0]}",
  "tempo": 80,
  "notes": [
    {
      "left": "C3",
      "right": "E4",
      "beats": 1
    }
  ]
}

The example only demonstrates the format.

Choose your own appropriate mood.

Generate exactly 8 original musical events.

Do not copy the example melody.

Do not include Markdown or explanations.

`;

    // =========================
    // GENERATE MUSIC AND MESSAGE
    // =========================

    this.status("Monkey is composing music...");

    let generationStart = millis();

    try {
      console.log("Requesting AI composition for:", expression);

      console.log("Allowed monkey moods:", allowedMoods);

      let answer = await chat(prompt, controller.signal);

      // Ignore responses from stopped sessions.

      if (!this.enabled || revision !== this.revision) {
        return;
      }

      if (controller.signal.aborted) {
        throw new Error("Composition request timed out.");
      }

      // Measure AI generation time.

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

      // Convert the AI response into an object.

      let result = JSON.parse(answer);

      // Validate the generated composition.

      let composition = this.validateComposition(result);

      // =========================
      // VALIDATE THE MONKEY'S MOOD
      // =========================

      // Check if the AI chose an appropriate mood
      // for the facial cue that triggered the request.

      if (!allowedMoods.includes(composition.mood)) {
        console.warn("Inappropriate AI mood:", composition.mood);

        // Use the appropriate default mood.

        composition.mood = allowedMoods[0];
      }

      // =========================
      // STORE CREATIVE DECISIONS
      // =========================

      this.composition = composition;

      this.music = composition.title;

      // Only update Monkey's facial reaction
      // if the participant's facial cue
      // has not changed during AI generation.

      if (this.expression === expression) {
        this.mood = composition.mood;
      } else {
        // Keep the reaction to the latest facial cue.
        // An old AI response must not overwrite it.

        console.log(
          "Facial cue changed during generation.",
          "Keeping current monkey mood:",
          this.mood,
        );
      }

      // =========================
      // REMEMBER RECENT MESSAGES
      // =========================

      this.messageMemory.push(composition.message);

      if (this.messageMemory.length > 3) {
        this.messageMemory.shift();
      }

      // =========================
      // REMEMBER COMPOSITIONS
      // =========================

      this.compositionMemory.push(composition.title);

      if (this.compositionMemory.length > 3) {
        this.compositionMemory.shift();
      }

      // Display Monkey's original message.

      this.setMessage(composition.message);

      // =========================
      // DEBUGGING INFORMATION
      // =========================

      console.log("Facial cue used for composition:", expression);

      console.log("Current facial cue:", this.expression);

      console.log("Composition mood:", composition.mood);

      console.log("Current monkey mood:", this.mood);

      console.log("Monkey says:", composition.message);

      console.log("Composition:", composition.title);

      console.log("Tempo:", composition.tempo);

      console.table(composition.notes);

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
          this.nextRequestAt = millis() + 60000;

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

        // Keep the previous composition
        // and message visible.

        // The immediate facial reaction
        // still works without the API.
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

    this.mood = "gentle";

    // Keep the previous music and message.

    // Allow unfinished compositions to complete.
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
