import type { Request, Response } from "express";
import { z } from "zod";
import {
  ContactEmailConfigurationError,
  ContactEmailTestingRecipientError,
  sendContactEmail,
} from "./contact.service.js";

const contactMessageSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    message: z.string().trim().min(5).max(5000),
  })
  .strict();

export const contactController = {
  async send(req: Request, res: Response) {
    const parsed = contactMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "Please check your name, email, and message." });
      return;
    }

    try {
      await sendContactEmail(parsed.data);
      res.status(200).json({ message: "Your message was sent successfully." });
    } catch (error) {
      if (error instanceof ContactEmailConfigurationError) {
        res.status(503).json({
          message: "Contact email is temporarily unavailable. Please try again later.",
        });
        return;
      }
      if (error instanceof ContactEmailTestingRecipientError) {
        res.status(502).json({
          message:
            "Resend’s testing sender only delivers to its account email. Confirm mdmahadih673@gmail.com is that address, or verify a domain in Resend and use its sender address.",
        });
        return;
      }
      res.status(502).json({
        message: "We couldn’t send your message right now. Please try again later.",
      });
    }
  },
};
