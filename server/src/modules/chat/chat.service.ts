import { getGeminiConfig } from "../../config/env.js";
import { geminiClient } from "./gemini.js";

export async function generateChatResponse(
  message: string,
): Promise<string | null | undefined> {
  try {
    const { primaryModel } = getGeminiConfig();
    if (!primaryModel) {
      throw new Error("GEMINI_MODEL_PRIMARY is not configured.");
    }

    const interaction = await geminiClient.interactions.create({
      model: primaryModel,
      input: message,
    });

    return interaction.output_text;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Gemini text generation failed: ${message}`);
  }
}
