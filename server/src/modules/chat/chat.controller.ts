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
      const stream = await generateChatResponse(
        parsed.data.message,
        parsed.data.history,
      );
      res.status(200);
      res.set({
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      });
      res.flushHeaders();

      let disconnected = false;
      res.on("close", () => {
        disconnected = !res.writableEnded;
      });

      for await (const event of stream) {
        if (disconnected) break;
        if (event.event_type === "step.delta" && event.delta.type === "text") {
          res.write(`event: text\ndata: ${JSON.stringify({ text: event.delta.text })}\n\n`);
        }
      }

      if (!disconnected && !res.writableEnded) {
        res.write("event: done\ndata: {}\n\n");
        res.end();
      }
    } catch {
      if (res.destroyed || res.writableEnded) return;

      if (res.headersSent) {
        res.write('event: error\ndata: {"message":"Streaming response failed."}\n\n');
        res.end();
        return;
      }

      res.status(502).json({
        success: false,
        message: "Failed to start chat response streaming.",
      });
    }
  },
};
