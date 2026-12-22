import { ObjectId, type Filter } from "mongodb";
import { userSchema, type User } from "../users/users.model.js";
import { notifyDonorOrVolunteerOfMessage } from "../admin/admin-notifications.service.js";
import {
  conversations,
  messageReports,
  messages,
  userBlocks,
  type ConversationDocument,
  type MessageDocument,
} from "./messages.model.js";

export class MessageError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
  }
}

let indexesReady: Promise<void> | null = null;
function ensureIndexes() {
  indexesReady ??= Promise.all([
    conversations.createIndex({ participantKey: 1 }, { unique: true }),
    messages.createIndex({ conversationId: 1, createdAt: -1 }),
    userBlocks.createIndex({ blockerId: 1, blockedId: 1 }, { unique: true }),
    messageReports.createIndex({ conversationId: 1, createdAt: -1 }),
  ]).then(() => undefined);
  return indexesReady;
}

function idFilter(id: string): Filter<User> {
  const filters: Filter<User>[] = [{ id }];
  if (ObjectId.isValid(id)) filters.push({ _id: new ObjectId(id) } as Filter<User>);
  return { $or: filters };
}

function conversationFilter(id: ObjectId, userId: ObjectId) {
  return { _id: id, participantIds: userId };
}

async function findConversation(id: string, userId: string) {
  const conversation = await conversations.findOne(
    conversationFilter(new ObjectId(id), new ObjectId(userId)),
  );
  if (!conversation) throw new MessageError(404, "Conversation not found.");
  return conversation;
}

async function blockedBetween(firstId: ObjectId, secondId: ObjectId) {
  return Boolean(await userBlocks.findOne({
    $or: [
      { blockerId: firstId, blockedId: secondId },
      { blockerId: secondId, blockedId: firstId },
    ],
  }));
}

async function blockState(userId: ObjectId, otherUserId: ObjectId) {
  const [blockedByMe, blockedByOther] = await Promise.all([
    userBlocks.findOne({ blockerId: userId, blockedId: otherUserId }),
    userBlocks.findOne({ blockerId: otherUserId, blockedId: userId }),
  ]);
  return { blockedByMe: Boolean(blockedByMe), blockedByOther: Boolean(blockedByOther) };
}

function otherId(conversation: ConversationDocument, userId: ObjectId) {
  return conversation.participantIds.find((id) => !id.equals(userId))!;
}

async function publicUser(userId: ObjectId) {
  const user = await userSchema.findOne(
    { $or: [{ _id: userId }, { id: userId.toString() }] } as Filter<User>,
    { projection: { _id: 1, id: 1, name: 1, image: 1 } },
  );
  return user ? { id: user.id ?? user._id.toString(), name: user.name, image: user.image ?? null } : null;
}

export async function startConversation(senderId: string, recipientId: string) {
  await ensureIndexes();
  const senderObjectId = new ObjectId(senderId);
  const recipientObjectId = new ObjectId(recipientId);
  const recipient = await userSchema.findOne(idFilter(recipientId));
  if (!recipient || recipient.role !== "donor" || recipient.status !== "active") {
    throw new MessageError(404, "Active donor not found.");
  }
  if (recipient._id.equals(senderObjectId) || senderId === recipientId) {
    throw new MessageError(400, "You cannot message yourself.");
  }
  if (await blockedBetween(senderObjectId, recipientObjectId)) {
    throw new MessageError(403, "Messaging is unavailable for this conversation.");
  }
  const participantIds = [senderObjectId, recipientObjectId].sort((a, b) => a.toString().localeCompare(b.toString()));
  const participantKey = participantIds.map((id) => id.toString()).join(":");
  const now = new Date();
  let conversation: ConversationDocument | null;
  try {
    conversation = await conversations.findOneAndUpdate(
      { participantKey },
      { $setOnInsert: { _id: new ObjectId(), participantIds, participantKey, createdAt: now, updatedAt: now } },
      { upsert: true, returnDocument: "after" },
    );
  } catch (error) {
    if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) throw error;
    conversation = await conversations.findOne({ participantKey });
  }
  if (!conversation) throw new MessageError(500, "Could not open conversation.");
  return { id: conversation._id.toString(), otherUser: await publicUser(recipientObjectId), updatedAt: conversation.updatedAt, ...await blockState(senderObjectId, recipientObjectId) };
}

export async function listConversations(userId: string) {
  await ensureIndexes();
  const ownerId = new ObjectId(userId);
  const items = await conversations.find({ participantIds: ownerId }).sort({ updatedAt: -1 }).limit(100).toArray();
  return Promise.all(items.map(async (conversation) => ({
    id: conversation._id.toString(),
    otherUser: await publicUser(otherId(conversation, ownerId)),
    updatedAt: conversation.updatedAt,
    ...await blockState(ownerId, otherId(conversation, ownerId)),
  })));
}

export async function listMessages(userId: string, conversationId: string, page: number, limit: number) {
  await findConversation(conversationId, userId);
  const conversationObjectId = new ObjectId(conversationId);
  const [items, total] = await Promise.all([
    messages.find({ conversationId: conversationObjectId }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
    messages.countDocuments({ conversationId: conversationObjectId }),
  ]);
  return {
    messages: items.reverse().map((message) => ({
      id: message._id.toString(),
      senderId: message.senderId.toString(),
      text: message.text,
      createdAt: message.createdAt,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function sendMessage(userId: string, conversationId: string, text: string) {
  await ensureIndexes();
  const conversation = await findConversation(conversationId, userId);
  const senderId = new ObjectId(userId);
  const recipientId = otherId(conversation, senderId);
  if (await blockedBetween(senderId, recipientId)) throw new MessageError(403, "Messaging is unavailable for this conversation.");
  const minuteAgo = new Date(Date.now() - 60_000);
  const recentCount = await messages.countDocuments({ conversationId: conversation._id, senderId, createdAt: { $gte: minuteAgo } });
  if (recentCount >= 10) throw new MessageError(429, "Please wait before sending another message.");
  const message: MessageDocument = { _id: new ObjectId(), conversationId: conversation._id, senderId, text, createdAt: new Date() };
  await messages.insertOne(message);
  await conversations.updateOne({ _id: conversation._id }, { $set: { updatedAt: message.createdAt } });
  try {
    await notifyDonorOrVolunteerOfMessage({
      recipientId,
      messageId: message._id.toString(),
      conversationId: conversation._id.toString(),
      createdAt: message.createdAt,
    });
  } catch (error) {
    console.error("Failed to notify the message recipient:", error);
  }
  return { id: message._id.toString(), senderId: userId, text: message.text, createdAt: message.createdAt };
}

export async function reportConversation(userId: string, conversationId: string, reason: string) {
  const conversation = await findConversation(conversationId, userId);
  const reporterId = new ObjectId(userId);
  const reportedId = otherId(conversation, reporterId);
  await messageReports.insertOne({ _id: new ObjectId(), conversationId: conversation._id, reporterId, reportedId, reason, createdAt: new Date() });
  return { reported: true };
}

export async function blockConversationUser(userId: string, conversationId: string) {
  await ensureIndexes();
  const conversation = await findConversation(conversationId, userId);
  const blockerId = new ObjectId(userId);
  const blockedId = otherId(conversation, blockerId);
  await userBlocks.updateOne({ blockerId, blockedId }, { $setOnInsert: { _id: new ObjectId(), blockerId, blockedId, createdAt: new Date() } }, { upsert: true });
  return { blocked: true };
}

export async function unblockConversationUser(userId: string, conversationId: string) {
  const conversation = await findConversation(conversationId, userId);
  const blockerId = new ObjectId(userId);
  const blockedId = otherId(conversation, blockerId);
  await userBlocks.deleteOne({ blockerId, blockedId });
  return { blocked: false };
}
