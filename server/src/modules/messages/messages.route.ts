import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { messagesController } from "./messages.controller.js";

export const messagesRouter = Router();

messagesRouter.use(requireAuth);
messagesRouter.get("/conversations", messagesController.listConversations);
messagesRouter.post("/conversations", messagesController.start);
messagesRouter.get("/conversations/:id/messages", messagesController.list);
messagesRouter.post("/conversations/:id/messages", messagesController.send);
messagesRouter.post("/conversations/:id/report", messagesController.report);
messagesRouter.post("/conversations/:id/block", messagesController.block);
messagesRouter.delete("/conversations/:id/block", messagesController.unblock);
