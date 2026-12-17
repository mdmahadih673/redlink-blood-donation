import { Router } from "express";
import { requireAdmin, requireAuth } from "../../middleware/auth.middleware.js";
import adminController from "./admin.controller.js";

export const adminRouter = Router();

adminRouter.get(
  "/dashboard",
  requireAuth,
  requireAdmin,
  adminController.getDashboardStats
);

adminRouter.get("/users", requireAuth, requireAdmin, adminController.getAllUsers);
adminRouter.get("/users/:id", requireAuth, requireAdmin, adminController.getUserById);
adminRouter.patch(
  "/users/:id/status",
  requireAuth,
  requireAdmin,
  adminController.updateUserStatus
);
adminRouter.patch(
  "/users/:id/role",
  requireAuth,
  requireAdmin,
  adminController.updateUserRole
);
