const API_URL = "https://openrouter.ai/api/v1/chat/completions";

const MODEL = "openrouter/free";

const LEFT_NOTES = ["C3", "D3", "E3", "F3", "G3", "A3", "B3"];

const RIGHT_NOTES = ["C4", "D4", "E4", "F4", "G4", "A4", "B4"];

const MONKEY_MOODS = ["happy", "gentle", "curious", "concerned", "sleepy"];

// Describe the structure of the AI response.

const compositionSchema = {
  type: "object",

  additionalProperties: false,

  properties: {
    message: {
      type: "string",
    },

    title: {
      type: "string",
    },

    mood: {
      type: "string",
      enum: MONKEY_MOODS,
    },

    tempo: {
      type: "integer",
    },

    notes: {
      type: "array",

      items: {
        type: "object",

        additionalProperties: false,

        properties: {
          left: {
            type: "string",
            enum: [...LEFT_NOTES, "rest"],
          },

          right: {
            type: "string",
            enum: [...RIGHT_NOTES, "rest"],
          },

          beats: {
            type: "number",
            enum: [0.5, 1, 1.5, 2],
          },
        },

        required: ["left", "right", "beats"],
      },
    },
  },

  required: ["message", "title", "mood", "tempo", "notes"],
};

async function chat(prompt, signal) {
  const key = document.querySelector("#key").value.trim();

  if (!key) {
    throw new Error("Enter your OpenRouter API key.");
  }

  const response = await fetch(API_URL, {
    method: "POST",

    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      model: MODEL,

      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],

      temperature: 0.8,

      max_tokens: 2500,

      provider: {
        require_parameters: true,
      },

      response_format: {
        type: "json_schema",

        json_schema: {
          name: "monkey_composition",
          strict: true,
          schema: compositionSchema,
        },
      },
    }),

    signal: signal,
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(
      response.status + ": " + (data.error?.message || response.statusText),
    );
  }

  const answer = data.choices?.[0]?.message?.content;

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("The AI returned no composition.");
  }

  console.log("AI model:", data.model);
  console.log("AI composition:", answer);

  return answer.trim();
}
