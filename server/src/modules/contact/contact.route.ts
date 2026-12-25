import { Router, type NextFunction, type Request, type Response } from "express";
import { contactController } from "./contact.controller.js";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
const requestsByIp = new Map<string, { count: number; resetAt: number }>();

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of requestsByIp) {
    if (entry.resetAt <= now) requestsByIp.delete(ip);
  }
}, WINDOW_MS);
cleanupTimer.unref();

function contactRateLimit(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const now = Date.now();
  const ip = req.ip || "unknown";
  const entry = requestsByIp.get(ip);

  if (!entry || entry.resetAt <= now) {
    requestsByIp.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    next();
    return;
  }
  if (entry.count >= MAX_REQUESTS) {
    res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
    res.status(429).json({
      message: "Too many contact messages. Please try again later.",
    });
    return;
  }

  entry.count += 1;
  next();
}

export const contactRouter = Router();
contactRouter.post("/", contactRateLimit, contactController.send);
