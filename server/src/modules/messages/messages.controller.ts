import type { Request, Response } from "express";
import {
  conversationIdSchema,
  createConversationSchema,
  messagesQuerySchema,
  reportMessageSchema,
  sendMessageSchema,
} from "./messages.model.js";
import {
  blockConversationUser,
  listConversations,
  listMessages,
  MessageError,
  reportConversation,
  sendMessage,
  startConversation,
  unblockConversationUser,
} from "./messages.service.js";

function sendError(res: Response, error: unknown, action: string) {
  if (error instanceof MessageError) {
    res.status(error.statusCode).json({ success: false, message: error.message });
    return;
  }
  console.error(`Failed to ${action}:`, error);
  res.status(500).json({ success: false, message: `Failed to ${action}.` });
}

export const messagesController = {
  async listConversations(req: Request, res: Response) {
    try { res.json({ conversations: await listConversations(req.user!.id) }); }
    catch (error) { sendError(res, error, "load conversations"); }
  },
  async start(req: Request, res: Response) {
    const parsed = createConversationSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ success: false, message: parsed.error.issues[0]?.message ?? "Invalid conversation request." }); return; }
    try { res.status(201).json(await startConversation(req.user!.id, parsed.data.recipientId)); }
    catch (error) { sendError(res, error, "start conversation"); }
  },
  async list(req: Request, res: Response) {
    const id = conversationIdSchema.safeParse(req.params);
    const query = messagesQuerySchema.safeParse(req.query);
    if (!id.success || !query.success) { res.status(400).json({ success: false, message: "Invalid conversation or pagination parameters." }); return; }
    try { res.json(await listMessages(req.user!.id, id.data.id, query.data.page, query.data.limit)); }
    catch (error) { sendError(res, error, "load messages"); }
  },
  async send(req: Request, res: Response) {
    const id = conversationIdSchema.safeParse(req.params);
    const body = sendMessageSchema.safeParse(req.body);
    if (!id.success || !body.success) { res.status(400).json({ success: false, message: body.success ? "Invalid conversation ID." : body.error.issues[0]?.message ?? "Invalid message." }); return; }
    try { res.status(201).json(await sendMessage(req.user!.id, id.data.id, body.data.text)); }
    catch (error) { sendError(res, error, "send message"); }
  },
  async report(req: Request, res: Response) {
    const id = conversationIdSchema.safeParse(req.params);
    const body = reportMessageSchema.safeParse(req.body);
    if (!id.success || !body.success) { res.status(400).json({ success: false, message: body.success ? "Invalid conversation ID." : body.error.issues[0]?.message ?? "Invalid report." }); return; }
    try { res.status(201).json(await reportConversation(req.user!.id, id.data.id, body.data.reason)); }
    catch (error) { sendError(res, error, "report conversation"); }
  },
  async block(req: Request, res: Response) {
    const id = conversationIdSchema.safeParse(req.params);
    if (!id.success) { res.status(400).json({ success: false, message: "Invalid conversation ID." }); return; }
    try { res.json(await blockConversationUser(req.user!.id, id.data.id)); }
    catch (error) { sendError(res, error, "block conversation participant"); }
  },
  async unblock(req: Request, res: Response) {
    const id = conversationIdSchema.safeParse(req.params);
    if (!id.success) { res.status(400).json({ success: false, message: "Invalid conversation ID." }); return; }
    try { res.json(await unblockConversationUser(req.user!.id, id.data.id)); }
    catch (error) { sendError(res, error, "unblock conversation participant"); }
  },
};
