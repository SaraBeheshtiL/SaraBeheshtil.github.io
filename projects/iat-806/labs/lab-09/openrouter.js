const API_URL = "https://openrouter.ai/api/v1/chat/completions";

const MODEL = "google/gemma-4-31b-it:free";

// Available musical notes.

const LEFT_NOTES = ["C3", "D3", "E3", "F3", "G3", "A3", "B3"];

const RIGHT_NOTES = ["C4", "D4", "E4", "F4", "G4", "A4", "B4"];

const MONKEY_MOODS = ["happy", "gentle", "curious", "concerned", "sleepy"];

// ==============================
// COMPOSITION STRUCTURE
// ==============================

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

// ==============================
// COMMUNICATE WITH OPENROUTER
// ==============================

async function chat(prompt, signal) {
  const key = document.querySelector("#key").value.trim();

  if (!key) {
    throw new Error("Please enter your OpenRouter API key.");
  }

  console.log("Requesting composition from:", MODEL);

  // Send the request.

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
          role: "system",

          content:
            "You are MonkeyTune, a creative pianist. " +
            "Generate an original musical composition " +
            "and message as valid JSON. " +
            "Follow the requested schema exactly.",
        },

        {
          role: "user",
          content: prompt,
        },
      ],

      temperature: 0.7,

      max_tokens: 6000,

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

  // Read the response.

  const data = await response.json();

  // ==============================
  // DEBUGGING INFORMATION
  // ==============================

  const choice = data.choices?.[0];

  console.log("OpenRouter response details:", {
    status: response.status,
    model: data.model,
    provider: data.provider,
    finishReason: choice?.finish_reason,
    usage: data.usage,
    error: data.error || choice?.error,
    content: choice?.message?.content,
  });

  // ==============================
  // CHECK API ERRORS
  // ==============================

  if (!response.ok || data.error) {
    throw new Error(
      response.status + ": " + (data.error?.message || response.statusText),
    );
  }

  if (!choice) {
    throw new Error("OpenRouter returned no response choices.");
  }

  if (choice.error) {
    throw new Error(choice.error.message || "Model provider error.");
  }

  // Check why the model stopped generating.

  if (choice.finish_reason === "length") {
    throw new Error(
      "The model reached its token limit before " +
        "finishing the composition.",
    );
  }

  if (choice.finish_reason === "content_filter") {
    throw new Error("The model response was filtered.");
  }

  if (choice.finish_reason === "error") {
    throw new Error("The model provider could not finish the response.");
  }

  // ==============================
  // RETRIEVE THE COMPOSITION
  // ==============================

  const answer = choice.message?.content;

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error(
      "Empty composition from " +
        (data.model || MODEL) +
        ". Finish reason: " +
        (choice.finish_reason || "unknown"),
    );
  }

  console.log("AI composition:", answer);

  return answer.trim();
}
