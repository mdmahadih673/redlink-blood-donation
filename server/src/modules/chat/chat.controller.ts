import type { Request, Response } from "express";
import { chatMessageSchema } from "./chat.model.js";
import { generateChatResponse } from "./chat.service.js";

export const chatController = {
  async reply(req: Request, res: Response) {
    const parsed = chatMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid chat request.",
      });
      return;
    }

    try {
      const reply = await generateChatResponse(parsed.data.message);
      if (!reply) {
        res.status(502).json({
          success: false,
          message: "The chat service returned an empty response.",
        });
        return;
      }

      res.status(200).json({ reply });
    } catch (error) {
      console.error("Failed to generate chat response:", error);
      res.status(502).json({
        success: false,
        message: "Failed to generate a chat response.",
      });
    }
  },
};
