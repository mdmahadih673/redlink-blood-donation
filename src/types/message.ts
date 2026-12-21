export interface ConversationSummary {
  id: string;
  otherUser: { id: string; name: string; image: string | null } | null;
  updatedAt: string;
  blockedByMe: boolean;
  blockedByOther: boolean;
}

export interface ConversationMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
}

export interface ConversationMessagesResponse {
  messages: ConversationMessage[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
