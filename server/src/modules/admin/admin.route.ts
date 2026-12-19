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

adminRouter.get("/recent-users", requireAuth, requireAdmin, adminController.getRecentUsers);
adminRouter.get("/recent-requests", requireAuth, requireAdmin, adminController.getRecentRequests);
adminRouter.get("/donation-requests", requireAuth, requireAdmin, adminController.getDonationRequests);
adminRouter.get("/donation-requests/:id", requireAuth, requireAdmin, adminController.getDonationRequestById);
adminRouter.patch("/donation-requests/:id/status", requireAuth, requireAdmin, adminController.updateDonationRequestStatus);
adminRouter.delete("/donation-requests/:id", requireAuth, requireAdmin, adminController.removeDonationRequest);
adminRouter.get("/fundings", requireAuth, requireAdmin, adminController.getFundings);
adminRouter.get("/payments", requireAuth, requireAdmin, adminController.getPayments);
adminRouter.get("/payments/:id", requireAuth, requireAdmin, adminController.getPaymentById);
adminRouter.patch(
  "/users/:id/role",
  requireAuth,
  requireAdmin,
  adminController.updateUserRole
);
