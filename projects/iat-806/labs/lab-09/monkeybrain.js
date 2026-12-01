class Brain {
  constructor() {
    // YOU define which recording goes with each expression.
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
    };
    this.enabled = false;
    this.controller = null;
    this.revision = 0;
    this.reset();
  }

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

  // Called in draw(); the cooldown and requested flag prevent repeated API calls.
  async observe(expression) {
    if (!this.enabled || !Object.hasOwn(this.responses, expression)) return;
    if (expression !== this.expression) {
      this.expression = expression;
      this.revision++;
      this.requested = false;
      this.memory.push(expression);
      if (this.memory.length > 5) this.memory.shift();
      let response = this.responses[expression];
      this.music = response.music;
      this.mood = response.mood;
      this.setMessage(response.message);
      this.status("The monkey selected " + this.music + " music.");
    }
    if (!document.querySelector("#key").value.trim()) return;
    if (this.thinking || this.requested || millis() - this.lastRequest < 15000)
      return;

    this.thinking = true;
    this.requested = true;
    this.lastRequest = millis();
    let revision = this.revision;
    let controller = new AbortController();
    this.controller = controller;
    let timeout = setTimeout(() => controller.abort(), 30000);

    let prompt = `You are a gentle, caring cartoon monkey who plays piano.
Detected facial cue: ${expression}.
Recent facial cues: ${this.memory.join(", ")}.
The recording selected by the artist is ${this.music} music.
A facial expression does not reveal how a person actually feels.
Offer one or two short, warm, natural sentences of companionship.
Do not diagnose, assume their feelings, or sound like a therapist.
Do not promise that music will fix anything.
Choose your own facial reaction: happy, gentle, or curious.
Do not change the selected music.
Return only JSON, for example:
{"message":"How about a little music together, Luv?","mood":"gentle"}`;

    this.status("The monkey is thinking of something to say...");
    try {
      let answer = await chat(prompt, controller.signal);
      if (!this.enabled || revision !== this.revision) return;
      answer = answer
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");
      let result = JSON.parse(answer);
      if (typeof result.message !== "string" || !result.message.trim()) {
        throw new Error("Invalid AI message.");
      }
      if (["happy", "gentle", "curious"].includes(result.mood)) {
        this.mood = result.mood;
      }
      this.setMessage(result.message.trim().slice(0, 300));
      this.status(
        "The monkey is playing " + this.music + " music (AI response).",
      );
    } catch (error) {
      if (this.enabled && revision === this.revision) {
        console.error("OpenRouter:", error);
        this.status("AI unavailable. Using a local message. " + error.message);
      }
    } finally {
      clearTimeout(timeout);
      if (this.controller === controller) {
        this.thinking = false;
        this.controller = null;
      }
    }
  }

  // Do not apply a late AI response when the face is no longer present.
  noFace() {
    if (this.expression === null) return;
    this.revision++;
    this.expression = null;
    this.requested = false;
    this.controller?.abort();
  }

  setMessage(message) {
    this.message = message;
    this.visibleMessage = "";
    this.lastCharacterTime = millis();
    document.querySelector("#message").textContent = "";
  }

  typeMessage() {
    if (millis() - this.lastCharacterTime < 45) return;
    if (this.visibleMessage.length < this.message.length) {
      this.visibleMessage = this.message.slice(
        0,
        this.visibleMessage.length + 1,
      );
      document.querySelector("#message").textContent = this.visibleMessage;
    }
    this.lastCharacterTime = millis();
  }

  status(message) {
    document.querySelector("#status").textContent = message;
  }
}
