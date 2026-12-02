const API_URL = "https://openrouter.ai/api/v1/chat/completions";

const MODEL = "openrouter/free";

// Available musical notes.

const LEFT_NOTES = ["C3", "D3", "E3", "F3", "G3", "A3", "B3"];

const RIGHT_NOTES = ["C4", "D4", "E4", "F4", "G4", "A4", "B4"];

const MONKEY_MOODS = ["happy", "gentle", "curious", "concerned", "sleepy"];

// ==============================
// COMMUNICATE WITH OPENROUTER
// ==============================

async function chat(prompt, signal) {
  const key = document.querySelector("#key").value.trim();

  if (!key) {
    throw new Error("Please enter your OpenRouter API key.");
  }

  console.log("Requesting an AI composition...");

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

          content:
            prompt +
            "\nReturn only the complete JSON object. " +
            "Do not include explanations or Markdown.",
        },
      ],

      temperature: 0.7,

      max_tokens: 6000,
    }),

    signal: signal,
  });

  const data = await response.json();

  const choice = data.choices?.[0];

  // ==============================
  // DEBUGGING
  // ==============================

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
  // HANDLE ERRORS
  // ==============================

  if (!response.ok || data.error) {
    throw new Error(
      response.status + ": " + (data.error?.message || response.statusText),
    );
  }

  if (!choice) {
    throw new Error("No AI response was received.");
  }

  if (choice.error) {
    throw new Error(choice.error.message || "Model provider error.");
  }

  if (choice.finish_reason === "length") {
    throw new Error("The AI reached its token limit.");
  }

  if (choice.finish_reason === "error") {
    throw new Error("The AI provider failed to complete the composition.");
  }

  // ==============================
  // RETRIEVE THE AI COMPOSITION
  // ==============================

  const answer = choice.message?.content;

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error(
      "Empty response from " +
        (data.model || MODEL) +
        ". Finish reason: " +
        (choice.finish_reason || "unknown"),
    );
  }

  // Remove Markdown formatting if present.

  const composition = answer
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  console.log("AI model:", data.model);

  console.log("AI composition:", composition);

  return composition;
}
