class Brain {
  constructor() {
    // Define music, mood, and fallback message
    // for each facial expression.

    this.responses = {
      smiling: {
        music: "happy",
        mood: "happy",
        message: "Here's a little tune to share this lovely moment with you.",
      },

      frowning: {
        music: "calming",
        mood: "gentle",
        message: "There's no hurry, Luv. How about some soft music together?",
      },

      surprised: {
        music: "playful",
        mood: "curious",
        message: "Here's a little musical surprise for you.",
      },

      neutral: {
        music: "peaceful",
        mood: "gentle",
        message:
          "We don't have to say anything. A little quiet company is nice, too.",
      },

      sad: {
        music: "sad",
        mood: "concerned",
        message:
          "Hey, Luv. Would you like to sit here with me for a little while? I'll play something gentle.",
      },

      crying: {
        music: "crying",
        mood: "concerned",
        message:
          "You don't have to explain anything, Luv. Here's a soft melody just for you.",
      },

      angry: {
        music: "angry",
        mood: "gentle",
        message: "How about a little music and some space to yourself?",
      },

      tired: {
        music: "tired",
        mood: "sleepy",
        message:
          "Nothing needs to happen right now, Luv. Enjoy this little melody.",
      },
    };

    this.enabled = false;
    this.controller = null;
    this.revision = 0;

    this.reset();
  }

  // Reset the monkey's brain

  reset() {
    this.expression = null;
    this.music = "peaceful";
    this.mood = "gentle";

    this.memory = [];

    this.thinking = false;
    this.requested = false;

    this.lastRequest = -Infinity;

    this.setMessage("Hello Luv.");
  }

  // Start the experience

  start() {
    this.stop();
    this.reset();

    this.enabled = true;
  }

  // Stop the experience

  stop() {
    this.enabled = false;

    this.revision++;

    this.controller?.abort();

    this.controller = null;

    this.thinking = false;
  }

  // Observe the participant's facial expression

  async observe(expression) {
    if (!this.enabled) return;

    // Ignore unrecognized expressions
    if (!Object.hasOwn(this.responses, expression)) {
      return;
    }

    // When a new expression is detected

    if (expression !== this.expression) {
      // Cancel the previous AI request
      this.controller?.abort();
      this.controller = null;
      this.thinking = false;

      this.expression = expression;

      this.revision++;

      this.requested = false;

      // Remember the latest expressions

      this.memory.push(expression);

      if (this.memory.length > 5) {
        this.memory.shift();
      }

      // Retrieve the corresponding response

      let response = this.responses[expression];

      // Change the music immediately

      this.music = response.music;

      // Change the monkey's facial expression

      this.mood = response.mood;

      // Show the predefined message first

      this.setMessage(response.message);

      this.status("The monkey selected " + this.music + " music.");
    }

    // Without an API key, use predefined responses

    if (!document.querySelector("#key").value.trim()) {
      return;
    }

    // Prevent repeated API requests

    if (
      this.thinking ||
      this.requested ||
      millis() - this.lastRequest < 15000
    ) {
      return;
    }

    this.thinking = true;

    this.requested = true;

    this.lastRequest = millis();

    let revision = this.revision;

    let controller = new AbortController();

    this.controller = controller;

    // Cancel the request if it takes too long

    let timeout = setTimeout(() => {
      controller.abort();
    }, 30000);

    // Custom prompt for OpenRouter

    let prompt = `

You are a sweet, gentle, and caring monkey
who plays piano for people.

Your personality is warm, affectionate,
slightly playful, and thoughtful.

You communicate like a caring friend,
not like a chatbot or a therapist.

The person's current visible facial cue is:

${expression}

Their recent facial cues were:

${this.memory.join(", ")}

These facial cues are imperfect visual observations.
You cannot know how the person actually feels.

You are currently playing this type of music:

${this.music}

Respond according to these guidelines:


SMILING:

Share their possible happiness.
Be cheerful, warm, and playful.


SAD:

Offer gentle companionship.
Use soft and thoughtful language.
Do not assume why they might be sad.


CRYING:

Offer warmth and comfort.
Do not assume they are actually crying.
Do not tell them to stop crying.
Do not pressure them to explain anything.


ANGRY:

Be patient, calm, and understanding.
Do not judge the person.
Do not tell them to calm down.


TIRED:

Offer a peaceful moment without pressure.
Keep your words gentle and simple.


FROWNING:

Respond with kindness and understanding.


SURPRISED:

Respond with playful curiosity.


NEUTRAL:

Offer quiet companionship.


GENERAL RULES:

Write one or two short, natural sentences.

Make the response feel personal and thoughtful.

Connect your message to the musical experience.

Avoid generic motivational quotes.

Do not diagnose the person's emotions.

Do not make assumptions about their personal life.

Do not pretend to know exactly what they feel.

Do not repeat the same phrases every time.

You can occasionally use the nickname "Luv".


Choose your own facial reaction from:

happy
gentle
curious
concerned
sleepy


Return ONLY a valid JSON object:

{
  "message": "Your comforting message",
  "mood": "concerned"
}

`;

    this.status("The monkey is thinking of something to say...");

    try {
      // Send the prompt to OpenRouter

      let answer = await chat(prompt, controller.signal);

      // Ignore outdated AI responses

      if (!this.enabled || revision !== this.revision) {
        return;
      }

      // Remove Markdown formatting

      answer = answer
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");

      // Convert the response into a JavaScript object

      let result = JSON.parse(answer);

      // Validate the generated message

      if (typeof result.message !== "string" || !result.message.trim()) {
        throw new Error("Invalid AI message.");
      }

      // All possible monkey moods

      let validMoods = ["happy", "gentle", "curious", "concerned", "sleepy"];

      // Update the monkey's mood

      if (validMoods.includes(result.mood)) {
        this.mood = result.mood;
      }

      // Display the AI-generated message

      this.setMessage(result.message.trim().slice(0, 300));

      this.status(
        "The monkey is playing " + this.music + " music (AI response).",
      );
    } catch (error) {
      if (this.enabled && revision === this.revision) {
        console.error("OpenRouter:", error);

        this.status("AI unavailable. Using a local message.");
      }
    } finally {
      clearTimeout(timeout);

      if (this.controller === controller) {
        this.thinking = false;

        this.controller = null;
      }
    }
  }

  // When the participant leaves the camera

  noFace() {
    if (this.expression === null) return;

    this.revision++;

    this.expression = null;

    this.requested = false;

    this.controller?.abort();

    this.controller = null;

    this.thinking = false;
  }

  // Set a new message

  setMessage(message) {
    this.message = message;

    this.visibleMessage = "";

    this.lastCharacterTime = millis();

    document.querySelector("#message").textContent = "";
  }

  // Reveal the message one character at a time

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

  // Update the status text in HTML

  status(message) {
    document.querySelector("#status").textContent = message;
  }
}
