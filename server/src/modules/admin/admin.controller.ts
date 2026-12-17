import { Request, Response } from "express";
import {
  adminUsersQuerySchema,
  objectIdParamSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from "./admin.model.js";
import {
  AdminActionError,
  loadAdminDashboardStats,
  loadAdminUserById,
  loadAdminUsers,
  updateAdminUserRole,
  updateAdminUserStatus,
} from "./admin.service.js";

const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const stats = await loadAdminDashboardStats();
    res.status(200).json(stats);
  } catch (error) {
    console.error("Failed to load admin dashboard statistics:", error);
    res.status(500).json({
      message: "Failed to load admin dashboard statistics",
    });
  }
};

const getAllUsers = async (req: Request, res: Response) => {
  try {
    const parsedQuery = adminUsersQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      res.status(400).json({
        message: parsedQuery.error.issues[0]?.message ?? "Invalid query parameters",
        errors: parsedQuery.error.issues,
      });
      return;
    }

    const result = await loadAdminUsers(parsedQuery.data);
    res.status(200).json(result);
  } catch (error) {
    console.error("Failed to load admin users:", error);
    res.status(500).json({
      message: "Failed to load admin users",
    });
  }
};

const getUserById = async (req: Request, res: Response) => {
  try {
    const parsedParams = objectIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      res.status(400).json({
        message: parsedParams.error.issues[0]?.message ?? "Invalid user ID",
        errors: parsedParams.error.issues,
      });
      return;
    }

    const user = await loadAdminUserById(parsedParams.data.id);
    if (!user) {
      res.status(404).json({
        message: "User not found",
      });
      return;
    }

    res.status(200).json(user);
  } catch (error) {
    console.error("Failed to load user:", error);
    res.status(500).json({
      message: "Failed to load user",
    });
  }
};

const updateUserStatus = async (req: Request, res: Response) => {
  try {
    const parsedParams = objectIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      res.status(400).json({
        message: parsedParams.error.issues[0]?.message ?? "Invalid user ID",
        errors: parsedParams.error.issues,
      });
      return;
    }

    const parsedBody = updateUserStatusSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      res.status(400).json({
        message: parsedBody.error.issues[0]?.message ?? "Invalid status payload",
        errors: parsedBody.error.issues,
      });
      return;
    }

    const currentAdminId = req.user?.id;
    if (!currentAdminId) {
      res.status(401).json({
        message: "Unauthorized: Authentication required",
      });
      return;
    }

    const updatedUser = await updateAdminUserStatus(
      parsedParams.data.id,
      parsedBody.data.status,
      currentAdminId
    );

    if (!updatedUser) {
      res.status(404).json({
        message: "User not found",
      });
      return;
    }

    res.status(200).json(updatedUser);
  } catch (error) {
    if (error instanceof AdminActionError) {
      res.status(error.statusCode).json({
        message: error.message,
      });
      return;
    }

    console.error("Failed to update user status:", error);
    res.status(500).json({
      message: "Failed to update user status",
    });
  }
};

const updateUserRole = async (req: Request, res: Response) => {
  try {
    const parsedParams = objectIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      res.status(400).json({
        message: parsedParams.error.issues[0]?.message ?? "Invalid user ID",
        errors: parsedParams.error.issues,
      });
      return;
    }

    const parsedBody = updateUserRoleSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      res.status(400).json({
        message: parsedBody.error.issues[0]?.message ?? "Invalid role payload",
        errors: parsedBody.error.issues,
      });
      return;
    }

    const currentAdminId = req.user?.id;
    if (!currentAdminId) {
      res.status(401).json({
        message: "Unauthorized: Authentication required",
      });
      return;
    }

    const updatedUser = await updateAdminUserRole(
      parsedParams.data.id,
      parsedBody.data.role,
      currentAdminId
    );

    if (!updatedUser) {
      res.status(404).json({
        message: "User not found",
      });
      return;
    }

    res.status(200).json(updatedUser);
  } catch (error) {
    if (error instanceof AdminActionError) {
      res.status(error.statusCode).json({
        message: error.message,
      });
      return;
    }

    console.error("Failed to update user role:", error);
    res.status(500).json({
      message: "Failed to update user role",
    });
  }
};

export default {
  getDashboardStats,
  getAllUsers,
  getUserById,
  updateUserStatus,
  updateUserRole,
};
