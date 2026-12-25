import type { Request, Response } from "express";
import { chatMessageSchema } from "./chat.model.js";
import { generateChatResponse } from "./chat.service.js";

function writeSseEvent(res: Response, event: string, payload: unknown) {
  if (process.env.NODE_ENV === "development") {
    console.info("[chat sse event]", { event, payload });
  }
  res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
}

function clientErrorMessage(error: unknown) {
  if (!(error instanceof Error)) return "The assistant service failed. Please try again.";
  if (error.name === "AbortError") return "The assistant request was interrupted. Please try again.";
  const providerError = error.message.match(/Gemini request failed \(([^)]+)\):\s*(.+)/);
  if (providerError) {
    const detail = providerError[2].replace(/(key|token|authorization)=?[^\s&]+/gi, "$1=[redacted]").slice(0, 240);
    return `Gemini request failed (${providerError[1]}): ${detail}`;
  }
  if (error.message.includes("Gemini stream ended before")) return "Gemini closed the response stream before completing. Please try again.";
  if (error.message.includes("temporarily unavailable")) return error.message;
  return `The assistant service failed (${error.name}). Please try again.`;
}

export const chatController = {
  async reply(req: Request, res: Response) {
    const requestStartedAt = performance.now();
    const parsed = chatMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid chat request.",
      });
      return;
    }

    const abortController = new AbortController();
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const stream = await generateChatResponse(
        parsed.data.message,
        parsed.data.history,
        abortController.signal,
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
      let timedOut = false;
      let hasVisibleResponse = false;
      timeout = setTimeout(() => {
        timedOut = true;
        abortController.abort();
        if (!res.writableEnded && !res.destroyed) {
          writeSseEvent(res, "error", { message: "The assistant took too long to respond. Please try again." });
          res.end();
        }
      }, 180_000);
      res.on("close", () => {
        disconnected = !res.writableEnded;
        if (disconnected) abortController.abort();
      });

      for await (const event of stream) {
        if (disconnected) break;
        if (event.type === "text") {
          if (event.text.trim()) hasVisibleResponse = true;
          writeSseEvent(res, "text", { text: event.text });
        } else if (event.type === "donor_results") {
          hasVisibleResponse = true;
          writeSseEvent(res, "donor_results", event);
        }
      }

      clearTimeout(timeout);
      timeout = undefined;
      if (!disconnected && !timedOut && !res.writableEnded && !hasVisibleResponse) {
        if (process.env.NODE_ENV === "development") console.error("[chat stream termination]", { reason: "empty_completed_interaction" });
        writeSseEvent(res, "error", { message: "Gemini completed the interaction without assistant text or donor results. Please rephrase your request and try again." });
        res.end();
      } else if (!disconnected && !timedOut && !res.writableEnded) {
        writeSseEvent(res, "done", {});
        res.end();
      }
      if (process.env.NODE_ENV === "development") {
        console.info("[chat timing]", {
          metric: "http_request_total_ms",
          durationMs: Math.round(performance.now() - requestStartedAt),
          disconnected: Number(disconnected),
        });
      }
    } catch (caught) {
      if (timeout) clearTimeout(timeout);
      abortController.abort();
      if (process.env.NODE_ENV === "development") {
        console.info("[chat timing]", {
          metric: "request_failed_total_ms",
          durationMs: Math.round(performance.now() - requestStartedAt),
          errorType: caught instanceof Error ? caught.name : "UnknownError",
        });
        console.error("[chat request error]", {
          error: caught instanceof Error ? caught.message.replace(/(key|token|authorization)=?[^\s&]+/gi, "$1=[redacted]") : "Unknown error",
        });
      }
      if (res.destroyed || res.writableEnded) return;

      if (res.headersSent) {
        writeSseEvent(res, "error", { message: clientErrorMessage(caught) });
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
