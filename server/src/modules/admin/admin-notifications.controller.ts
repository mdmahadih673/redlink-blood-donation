import type { Request, Response } from "express";
import {
  adminNotificationIdSchema,
  adminNotificationsQuerySchema,
  updateAdminNotificationSettingsSchema,
} from "./admin-notifications.model.js";
import {
  getAdminNotificationSettings,
  listAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  saveAdminNotificationSettings,
} from "./admin-notifications.service.js";

function respondWithError(res: Response, error: unknown, action: string) {
  console.error(`Failed to ${action}:`, error);
  res.status(500).json({ success: false, message: `Failed to ${action}` });
}

const list = async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }
  const parsed = adminNotificationsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid query parameters",
    });
    return;
  }
  try {
    res.status(200).json(await listAdminNotifications(req.user.id, parsed.data.limit));
  } catch (error) {
    respondWithError(res, error, "load Admin notifications");
  }
};

const markRead = async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }
  const parsed = adminNotificationIdSchema.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid notification ID",
    });
    return;
  }
  try {
    const found = await markAdminNotificationRead(req.user.id, parsed.data.id);
    if (!found) {
      res.status(404).json({ success: false, message: "Notification not found" });
      return;
    }
    res.status(200).json({ success: true });
  } catch (error) {
    respondWithError(res, error, "mark notification as read");
  }
};

const markAllRead = async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }
  try {
    const updated = await markAllAdminNotificationsRead(req.user.id);
    res.status(200).json({ success: true, updated });
  } catch (error) {
    respondWithError(res, error, "mark Admin notifications as read");
  }
};

const getSettings = async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }
  try {
    res.status(200).json(await getAdminNotificationSettings(req.user.id));
  } catch (error) {
    respondWithError(res, error, "load Admin notification settings");
  }
};

const updateSettings = async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }
  const parsed = updateAdminNotificationSettingsSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid notification settings",
    });
    return;
  }
  try {
    res.status(200).json(await saveAdminNotificationSettings(req.user.id, parsed.data));
  } catch (error) {
    respondWithError(res, error, "save Admin notification settings");
  }
};

export default { list, markRead, markAllRead, getSettings, updateSettings };
