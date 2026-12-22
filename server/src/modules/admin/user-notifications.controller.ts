import type { Request, Response } from "express";
import {
  adminNotificationIdSchema,
  adminNotificationsQuerySchema,
} from "./admin-notifications.model.js";
import {
  listRecipientNotifications,
  markAllRecipientNotificationsRead,
  markRecipientNotificationRead,
} from "./admin-notifications.service.js";

function allowedRecipient(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return false;
  }
  if (req.user.role !== "donor" && req.user.role !== "volunteer") {
    res.status(403).json({ success: false, message: "Donor or Volunteer access required" });
    return false;
  }
  return true;
}

function fail(res: Response, error: unknown, action: string) {
  console.error(`Failed to ${action}:`, error);
  res.status(500).json({ success: false, message: `Failed to ${action}` });
}

export const userNotificationsController = {
  async list(req: Request, res: Response) {
    if (!allowedRecipient(req, res)) return;
    const query = adminNotificationsQuerySchema.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ success: false, message: query.error.issues[0]?.message ?? "Invalid query parameters" });
      return;
    }
    try {
      res.json(await listRecipientNotifications(req.user!.id, query.data.limit));
    } catch (error) {
      fail(res, error, "load notifications");
    }
  },
  async markRead(req: Request, res: Response) {
    if (!allowedRecipient(req, res)) return;
    const params = adminNotificationIdSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ success: false, message: params.error.issues[0]?.message ?? "Invalid notification ID" });
      return;
    }
    try {
      const found = await markRecipientNotificationRead(req.user!.id, params.data.id);
      if (!found) {
        res.status(404).json({ success: false, message: "Notification not found" });
        return;
      }
      res.json({ success: true });
    } catch (error) {
      fail(res, error, "mark notification as read");
    }
  },
  async markAllRead(req: Request, res: Response) {
    if (!allowedRecipient(req, res)) return;
    try {
      const updated = await markAllRecipientNotificationsRead(req.user!.id);
      res.json({ success: true, updated });
    } catch (error) {
      fail(res, error, "mark notifications as read");
    }
  },
};
