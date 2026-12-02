class Brain {
  constructor() {
    // Music and initial mood for each facial expression.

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

    // AI request settings.

    this.enabled = false;

    this.controller = null;

    this.revision = 0;

    // Wait 30 seconds between AI requests.

    this.cooldown = 30000;

    // Give the AI 60 seconds to respond.

    this.requestTimeout = 60000;

    this.lastRequest = -Infinity;

    // Stop requests when the daily limit is reached.

    this.dailyLimitReached = false;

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

    // No predefined greeting.

    this.setMessage("");
  }

  // =========================
  // START EXPERIENCE
  // =========================

  start() {
    this.stop();

    this.reset();

    this.enabled = true;
  }

  // =========================
  // STOP EXPERIENCE
  // =========================

  stop() {
    this.enabled = false;

    this.revision++;

    // Cancel the AI request when the experience stops.

    this.controller?.abort();

    this.controller = null;

    this.thinking = false;
  }

  // =========================
  // OBSERVE THE PARTICIPANT
  // =========================

  async observe(expression) {
    if (!this.enabled) return;

    // Ignore unsupported facial expressions.

    if (!Object.hasOwn(this.responses, expression)) {
      return;
    }

    // A new stable facial expression is detected.

    if (expression !== this.expression) {
      this.expression = expression;

      this.requested = false;

      // Remember the latest five expressions.

      this.memory.push(expression);

      if (this.memory.length > 5) {
        this.memory.shift();
      }

      // Select corresponding music.

      let response = this.responses[expression];

      this.music = response.music;

      // Update Monkey's initial facial reaction.

      this.mood = response.mood;

      console.log("Detected expression:", expression);

      console.log("Selected music:", this.music);

      // IMPORTANT:
      // Do not cancel the current AI request.
      // Do not clear the previous message.
    }

    // =========================
    // CHECK DAILY API LIMIT
    // =========================

    if (this.dailyLimitReached) {
      this.status(
        "Daily OpenRouter limit reached. " +
          "Monkey can still play music, but cannot generate new messages.",
      );

      return;
    }

    // =========================
    // CHECK THE API KEY
    // =========================

    let key = document.querySelector("#key");

    if (!key || !key.value.trim()) {
      this.status("Enter your OpenRouter API key to let Monkey speak.");

      return;
    }

    // =========================
    // CONTROL API REQUESTS
    // =========================

    // Do not send a new request when:
    // 1. Monkey is already thinking.
    // 2. Monkey has responded to this expression.
    // 3. The 30-second cooldown has not passed.

    if (
      this.thinking ||
      this.requested ||
      millis() - this.lastRequest < this.cooldown
    ) {
      return;
    }

    // Start a new AI request.

    this.thinking = true;

    this.requested = true;

    this.lastRequest = millis();

    let revision = this.revision;

    let controller = new AbortController();

    this.controller = controller;

    // Cancel the request if it exceeds 60 seconds.

    let timeout = setTimeout(() => {
      controller.abort();
    }, this.requestTimeout);

    // =========================
    // MONKEY'S PERSONALITY
    // =========================

    let prompt = `

You are MonkeyTune, a little musical creature
who communicates through piano music
and short, thoughtful conversations.

You are a fictional character with your own
personality, imagination, and musical preferences.

You are not an assistant or a chatbot.

You are affectionate, curious, gentle,
occasionally mischievous, and playful.

You enjoy sitting beside people
and playing music for them.

Music is your primary way of communicating.


YOUR CURRENT OBSERVATION:

The participant's visible facial cue is:

${expression}


YOUR RECENT OBSERVATIONS:

${this.memory.join(", ")}


THE MUSIC YOU ARE CURRENTLY PLAYING:

${this.music}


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

If the participant is frowning,
respond with kindness and curiosity.

If the participant is neutral,
you can be curious, playful,
or quietly companionable.


YOUR COMMUNICATION STYLE:

Speak in the first person.

Write as if you are a little monkey
sitting behind a piano.

Occasionally refer to your piano,
your little paws, your tail,
or your musical imagination.

You can also talk about your imaginary adventures,
your favorite sounds, or your musical ideas.

Be creative and spontaneous.

You can occasionally call the participant "Luv".

Make each message feel like it comes
from your own personality.

Connect your message to the musical experience.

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

    this.status("Monkey is thinking of something to say...");

    console.log("Sending AI request for:", expression);

    try {
      let answer = await chat(prompt, controller.signal);

      // Ignore responses from a stopped experience.

      if (
        !this.enabled ||
        revision !== this.revision ||
        controller.signal.aborted
      ) {
        return;
      }

      console.log("Raw AI response:", answer);

      // Check whether the AI returned a response.

      if (typeof answer !== "string" || !answer.trim()) {
        throw new Error("The AI returned an empty response.");
      }

      // Remove unnecessary Markdown formatting.

      answer = answer
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");

      // Convert the AI response into a JavaScript object.

      let result = JSON.parse(answer);

      // Validate the generated message.

      if (typeof result.message !== "string" || !result.message.trim()) {
        throw new Error("Invalid AI message.");
      }

      // =========================
      // AI-GENERATED MONKEY MOOD
      // =========================

      let validMoods = ["happy", "gentle", "curious", "concerned", "sleepy"];

      // Only apply the AI's mood if the expression
      // has not changed during the request.

      if (this.expression === expression && validMoods.includes(result.mood)) {
        this.mood = result.mood;
      }

      // =========================
      // AI-GENERATED MESSAGE
      // =========================

      let generatedMessage = result.message.trim().slice(0, 300);

      // Remember the latest five AI-generated messages.

      this.messageMemory.push(generatedMessage);

      if (this.messageMemory.length > 5) {
        this.messageMemory.shift();
      }

      // Display Monkey's own words.

      this.setMessage(generatedMessage);

      console.log("Monkey says:", generatedMessage);

      console.log("Monkey's mood:", this.mood);

      this.status("Monkey is playing " + this.music + " music.");
    } catch (error) {
      if (this.enabled && revision === this.revision) {
        console.error("OpenRouter:", error);

        // =========================
        // HANDLE DAILY RATE LIMIT
        // =========================

        if (error.message.includes("free-models-per-day")) {
          this.dailyLimitReached = true;

          this.status(
            "Daily OpenRouter limit reached. " +
              "Music can continue, but AI messages are unavailable.",
          );

          console.warn(
            "Daily API limit reached. Further requests are disabled.",
          );
        }

        // =========================
        // HANDLE OTHER RATE LIMITS
        // =========================
        else if (
          error.message.includes("429") ||
          /rate limit/i.test(error.message)
        ) {
          // Wait an additional minute before
          // allowing another AI request.

          this.lastRequest = millis() + 60000 - this.cooldown;

          this.requested = false;

          this.status(
            "OpenRouter is rate limited. " +
              "Monkey will wait before trying again.",
          );
        }

        // =========================
        // HANDLE TIMEOUT
        // =========================
        else if (error.name === "AbortError") {
          this.status("The AI took too long to respond.");
        }

        // =========================
        // HANDLE OTHER ERRORS
        // =========================
        else {
          this.status("Monkey could not generate a message: " + error.message);
        }

        // Keep the last AI-generated message visible.
        // Do not use a predefined fallback message.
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

    this.expression = null;

    this.requested = false;

    // Do not cancel an unfinished AI request
    // because of temporary face-tracking loss.

    // Keep playing music.

    // Keep the previous AI-generated message visible.
  }

  // =========================
  // SET A NEW MESSAGE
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
