import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { userNotificationsController } from "./user-notifications.controller.js";

export const userNotificationsRouter = Router();

userNotificationsRouter.get("/", requireAuth, userNotificationsController.list);
userNotificationsRouter.patch("/read-all", requireAuth, userNotificationsController.markAllRead);
userNotificationsRouter.patch("/:id/read", requireAuth, userNotificationsController.markRead);
