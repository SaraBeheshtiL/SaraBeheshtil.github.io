class Brain {
  constructor() {
    this.enabled = false;

    this.reaction = "imitate";

    this.lastGesture = "";

    this.thinking = false;

    this.lastRequest = -5000;

    this.memory = [];
  }

  async observe(gesture) {
    if (!this.enabled) return;

    if (this.thinking) return;

    if (gesture === "unclear") return;

    if (gesture === this.lastGesture) return;

    // Wait at least 5 seconds between requests
    if (millis() - this.lastRequest < 5000) {
      return;
    }

    this.thinking = true;
    this.lastGesture = gesture;

    this.memory.push(gesture);

    // Remember only the five most recent gestures
    if (this.memory.length > 5) {
      this.memory.shift();
    }

    let prompt = `
      You are a playful and mischievous monkey.

      A human is standing in front of you.

      Their current gesture is: ${gesture}

      Their recent gestures were:
      ${this.memory.join(", ")}

      You sometimes enjoy copying humans,
      but you also have your own personality.

      If their movements are repetitive,
      you might get bored or mischievous.

      Choose how you want to react.

      Answer with exactly one of these words:

      imitate
      exaggerate
      refuse
      dance

      Do not explain your answer.
    `;

    select("#status").html("Monkey is thinking...");

    try {
      let answer = await chat(prompt);

      answer = answer.trim().toLowerCase();

      let validReactions = ["imitate", "exaggerate", "refuse", "dance"];

      if (validReactions.includes(answer)) {
        this.reaction = answer;
      } else {
        this.reaction = "imitate";
      }

      select("#status").html("Monkey decided to " + this.reaction);
    } catch (error) {
      console.error(error);

      select("#status").html("AI unavailable: " + error.message);

      this.reaction = "imitate";
      this.lastGesture = "";
    } finally {
      this.thinking = false;
      this.lastRequest = millis();
    }
  }
}
