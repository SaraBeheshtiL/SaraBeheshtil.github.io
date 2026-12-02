class Brain {
  constructor() {
    // YOU decide which music corresponds
    // to each facial expression.

    this.responses = {
      smiling: {
        music: "happy",
        mood: "happy",
      },

      frowning: {
        music: "calming",
        mood: "gentle",
      },

      surprised: {
        music: "playful",
        mood: "curious",
      },

      neutral: {
        music: "peaceful",
        mood: "gentle",
      },

      sad: {
        music: "sad",
        mood: "concerned",
      },

      crying: {
        music: "crying",
        mood: "concerned",
      },

      angry: {
        music: "angry",
        mood: "gentle",
      },

      tired: {
        music: "tired",
        mood: "sleepy",
      },
    };

    this.enabled = false;
    this.controller = null;
    this.revision = 0;

    this.reset();
  }

  // =========================
  // RESET THE BRAIN
  // =========================

  reset() {
    this.expression = null;

    this.music = "peaceful";
    this.mood = "gentle";

    // Remember previous facial expressions.
    this.memory = [];

    // Remember previous AI-generated messages.
    this.messageMemory = [];

    this.thinking = false;
    this.requested = false;

    this.lastRequest = -Infinity;

    // No predefined greeting.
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
  }

  // =========================
  // OBSERVE THE PARTICIPANT
  // =========================

  async observe(expression) {
    if (!this.enabled) return;

    if (!Object.hasOwn(this.responses, expression)) {
      return;
    }

    // A new stable facial expression is detected.

    if (expression !== this.expression) {
      // Cancel the previous AI request.
      this.controller?.abort();

      this.controller = null;
      this.thinking = false;

      this.expression = expression;

      this.revision++;

      this.requested = false;

      // Remember the latest five expressions.

      this.memory.push(expression);

      if (this.memory.length > 5) {
        this.memory.shift();
      }

      // Select the corresponding music.

      let response = this.responses[expression];

      this.music = response.music;

      // Temporary facial reaction while AI responds.
      this.mood = response.mood;

      console.log("Detected expression:", expression);
      console.log("Selected music:", this.music);

      // Clear the previous message.
      // Wait for the AI to generate a new one.

      this.setMessage("");

      this.status("The monkey is choosing its words...");
    }

    // =========================
    // CHECK THE API KEY
    // =========================

    let key = document.querySelector("#key");

    if (!key || !key.value.trim()) {
      this.status("Enter your OpenRouter API key to let the monkey speak.");

      return;
    }

    // Avoid sending requests every frame.

    if (this.thinking || this.requested || millis() - this.lastRequest < 5000) {
      return;
    }

    this.thinking = true;
    this.requested = true;

    this.lastRequest = millis();

    let revision = this.revision;

    let controller = new AbortController();

    this.controller = controller;

    // Cancel the request after 30 seconds.

    let timeout = setTimeout(() => {
      controller.abort();
    }, 30000);

    // =========================
    // THE MONKEY'S PERSONALITY
    // =========================

    let prompt = `

You are Monkey, a little musical creature
who communicates through piano music
and short, thoughtful conversations.

You are a character with your own personality,
not an assistant or a chatbot.

You are affectionate, curious, gentle,
occasionally mischievous, and playful.

You enjoy sitting beside people
and playing music for them.

Music is your primary way of communicating.


YOUR CURRENT OBSERVATION:

The participant's visible facial cue is:

${expression}

Their recent facial cues were:

${this.memory.join(", ")}

You are currently playing:

${this.music} music.


YOUR PREVIOUS MESSAGES:

${this.messageMemory.join("\n") || "No previous messages."}


YOUR BEHAVIOR:

Observe the participant's facial movements
and respond naturally to the interaction.

Facial expressions are imperfect observations.
You cannot know exactly how someone feels.

If the participant is smiling,
you may become playful or cheerful.

If the participant appears sad,
offer warmth and gentle companionship.

If the participant shows a crying-like expression,
respond softly without assuming they are crying.

If the participant appears angry,
respond patiently without judging them.

If the participant appears tired,
create a quiet and relaxed atmosphere.

If the participant appears surprised,
respond with playful curiosity.

If the participant is neutral,
you can be curious, playful, or quietly companionable.


YOUR COMMUNICATION STYLE:

Speak in the first person.

Write as if you are the little monkey
sitting behind the piano.

Occasionally refer to your piano,
your little paws, your tail,
or your musical imagination.

Be creative and spontaneous.

You can occasionally call the participant "Luv".

Do not repeat your previous messages.

Do not use generic motivational quotes.

Do not sound like a therapist.

Do not diagnose emotions.

Do not assume what happened in the person's life.

Do not describe the facial detection technology.

Keep your response to one or two short sentences.

Create your own original message
for this particular interaction.


YOUR FACIAL REACTION:

Choose one of these moods for yourself:

happy
gentle
curious
concerned
sleepy


Return ONLY a valid JSON object
with these two properties:

{
  "message": "...",
  "mood": "..."
}

`;

    // =========================
    // ASK THE AI
    // =========================

    this.status("The monkey is thinking of something to say...");

    try {
      let answer = await chat(prompt, controller.signal);

      // Ignore an outdated AI response.

      if (!this.enabled || revision !== this.revision) {
        return;
      }

      // Remove unnecessary Markdown formatting.

      answer = answer
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");

      let result = JSON.parse(answer);

      // Validate the AI-generated message.

      if (typeof result.message !== "string" || !result.message.trim()) {
        throw new Error("Invalid AI message.");
      }

      // =========================
      // AI-GENERATED MONKEY MOOD
      // =========================

      let validMoods = ["happy", "gentle", "curious", "concerned", "sleepy"];

      if (validMoods.includes(result.mood)) {
        this.mood = result.mood;
      }

      // =========================
      // AI-GENERATED MESSAGE
      // =========================

      let generatedMessage = result.message.trim().slice(0, 300);

      // Remember the latest five AI messages.

      this.messageMemory.push(generatedMessage);

      if (this.messageMemory.length > 5) {
        this.messageMemory.shift();
      }

      // Display the message created by Monkey.

      this.setMessage(generatedMessage);

      console.log("Monkey says:", generatedMessage);
      console.log("Monkey's mood:", this.mood);

      this.status("The monkey is playing " + this.music + " music.");
    } catch (error) {
      if (this.enabled && revision === this.revision) {
        console.error("OpenRouter:", error);

        // Do not replace the AI response
        // with a predefined message.

        this.status("Monkey could not generate a message: " + error.message);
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
  // NO FACE DETECTED
  // =========================

  noFace() {
    if (this.expression === null) return;

    this.revision++;

    this.expression = null;

    this.requested = false;

    this.controller?.abort();

    this.controller = null;

    this.thinking = false;

    this.setMessage("");
  }

  // =========================
  // MESSAGE DISPLAY
  // =========================

  setMessage(message) {
    this.message = message;

    this.visibleMessage = "";

    this.lastCharacterTime = millis();

    document.querySelector("#message").textContent = "";
  }

  // Typing animation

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

  // Status messages for the interface.

  status(message) {
    document.querySelector("#status").textContent = message;
  }
}
