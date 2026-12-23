import { z } from "zod";

export const chatMessageSchema = z
  .object({
    message: z.string().trim().min(1, "Message is required.").max(2000),
    history: z
      .array(
        z
          .object({
            role: z.enum(["user", "assistant"]),
            content: z.string().trim().min(1).max(2000),
          })
          .strict(),
      )
      .max(10)
      .default([]),
  })
  .strict();

export type ChatHistory = z.infer<typeof chatMessageSchema>["history"];
