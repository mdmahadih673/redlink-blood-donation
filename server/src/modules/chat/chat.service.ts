import { getGeminiConfig } from "../../config/env.js";
import { geminiClient } from "./gemini.js";
import type { ChatHistory } from "./chat.model.js";

export async function generateChatResponse(
  message: string,
  history: ChatHistory = [],
) {
  try {
    const { primaryModel } = getGeminiConfig();
    if (!primaryModel) {
      throw new Error("GEMINI_MODEL_PRIMARY is not configured.");
    }

    return await geminiClient.interactions.create({
      model: primaryModel,
      input: [
        ...history.map((turn) => ({
          type: turn.role === "user" ? "user_input" as const : "model_output" as const,
          content: [{ type: "text" as const, text: turn.content }],
        })),
        { type: "user_input", content: [{ type: "text", text: message }] },
      ],
      stream: true,
      store: false,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Gemini text generation failed: ${message}`);
  }
}
