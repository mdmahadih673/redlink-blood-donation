import type { ObjectId } from "mongodb";
import { z } from "zod";
import db from "../../config/db.js";

export interface ConversationDocument {
  _id: ObjectId;
  participantIds: ObjectId[];
  participantKey: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageDocument {
  _id: ObjectId;
  conversationId: ObjectId;
  senderId: ObjectId;
  text: string;
  createdAt: Date;
}

export interface UserBlockDocument {
  _id: ObjectId;
  blockerId: ObjectId;
  blockedId: ObjectId;
  createdAt: Date;
}

export interface MessageReportDocument {
  _id: ObjectId;
  conversationId: ObjectId;
  reporterId: ObjectId;
  reportedId: ObjectId;
  reason: string;
  createdAt: Date;
}

export const conversations = db.collection<ConversationDocument>("conversations");
export const messages = db.collection<MessageDocument>("messages");
export const userBlocks = db.collection<UserBlockDocument>("user_blocks");
export const messageReports = db.collection<MessageReportDocument>("message_reports");

export const conversationIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid conversation ID."),
});

export const createConversationSchema = z.object({
  recipientId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid donor ID."),
}).strict();

export const messagesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

export const sendMessageSchema = z.object({
  text: z.string().trim().min(1).max(2000),
}).strict();

export const reportMessageSchema = z.object({
  reason: z.string().trim().min(5).max(1000),
}).strict();
