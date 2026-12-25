import { Request, Response } from "express";
import {
  adminUsersQuerySchema,
  adminDonationRequestsQuerySchema,
  adminPaymentsQuerySchema,
  adminRequestTrendQuerySchema,
  objectIdParamSchema,
  updateDonationRequestStatusSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from "./admin.model.js";
import {
  AdminActionError,
  loadAdminDashboardStats,
  loadAdminRequestTrends,
  loadAdminUserById,
  loadAdminUsers,
  updateAdminUserRole,
  updateAdminUserStatus,
  loadAdminDonationRequests,
  loadAdminPayments,
  loadAdminDonationRequestById,
  loadAdminPaymentById,
  updateAdminDonationRequestStatus as updateDonationRequestStatusService,
  deleteAdminDonationRequest,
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

const getRequestTrends = async (req: Request, res: Response) => {
  const parsed = adminRequestTrendQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid request trend period." });
    return;
  }

  try {
    res.status(200).json(await loadAdminRequestTrends(parsed.data.period));
  } catch (error) {
    console.error("Failed to load admin donation request trends:", error);
    res.status(500).json({
      message: "Failed to load donation request trends.",
    });
  }
};

const getAllUsers = async (req: Request, res: Response) => {
  try {
    const parsedQuery = adminUsersQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      res.status(400).json({
        message:
          parsedQuery.error.issues[0]?.message ?? "Invalid query parameters",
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
        message:
          parsedBody.error.issues[0]?.message ?? "Invalid status payload",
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
      currentAdminId,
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
      currentAdminId,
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

const getAdminById =
  (loader: (id: string) => Promise<unknown>, label: string) =>
  async (req: Request, res: Response) => {
    const parsed = objectIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message ?? "Invalid ID",
        errors: parsed.error.issues,
      });
      return;
    }
    try {
      const result = await loader(parsed.data.id);
      if (!result) {
        res.status(404).json({ message: `${label} not found` });
        return;
      }
      res.status(200).json(result);
    } catch (error) {
      console.error(`Failed to load ${label}:`, error);
      res.status(500).json({ message: `Failed to load ${label}` });
    }
  };

const getDonationRequests = async (req: Request, res: Response) => {
  const parsed = adminDonationRequestsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message ?? "Invalid query parameters",
      errors: parsed.error.issues,
    });
    return;
  }
  try {
    res.status(200).json(await loadAdminDonationRequests(parsed.data));
  } catch (error) {
    console.error("Failed to load admin donation requests:", error);
    res.status(500).json({ message: "Failed to load admin donation requests" });
  }
};

const getPayments = async (req: Request, res: Response) => {
  const parsed = adminPaymentsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message ?? "Invalid query parameters",
      errors: parsed.error.issues,
    });
    return;
  }
  try {
    res.status(200).json(await loadAdminPayments(parsed.data));
  } catch (error) {
    console.error("Failed to load admin payments:", error);
    res.status(500).json({ message: "Failed to load admin payments" });
  }
};

const updateDonationRequestStatus = async (req: Request, res: Response) => {
  const params = objectIdParamSchema.safeParse(req.params);
  const body = updateDonationRequestStatusSchema.safeParse(req.body ?? {});
  if (!params.success) {
    res.status(400).json({
      message: params.error.issues[0]?.message ?? "Invalid donation request ID",
      errors: params.error.issues,
    });
    return;
  }
  if (!body.success) {
    res.status(400).json({
      message: body.error.issues[0]?.message ?? "Invalid status payload",
      errors: body.error.issues,
    });
    return;
  }
  try {
    const result = await updateDonationRequestStatusService(
      params.data.id,
      body.data.status,
    );
    if (!result) {
      res.status(404).json({ message: "Donation request not found" });
      return;
    }
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof AdminActionError) {
      res.status(error.statusCode).json({ message: error.message });
      return;
    }
    console.error("Failed to update donation request status:", error);
    res
      .status(500)
      .json({ message: "Failed to update donation request status" });
  }
};

const removeDonationRequest = async (req: Request, res: Response) => {
  const params = objectIdParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({
      message: params.error.issues[0]?.message ?? "Invalid donation request ID",
      errors: params.error.issues,
    });
    return;
  }
  try {
    const result = await deleteAdminDonationRequest(params.data.id);
    if (!result.deletedCount) {
      res.status(404).json({ message: "Donation request not found" });
      return;
    }
    res
      .status(200)
      .json({ success: true, message: "Donation request deleted" });
  } catch (error) {
    if (error instanceof AdminActionError) {
      res.status(error.statusCode).json({ message: error.message });
      return;
    }
    console.error("Failed to delete donation request:", error);
    res.status(500).json({ message: "Failed to delete donation request" });
  }
};

export default {
  getDashboardStats,
  getRequestTrends,
  getAllUsers,
  getUserById,
  updateUserStatus,
  updateUserRole,
  getDonationRequests,
  getDonationRequestById: getAdminById(
    loadAdminDonationRequestById,
    "Donation request",
  ),
  updateDonationRequestStatus,
  removeDonationRequest,
  getPayments,
  getPaymentById: getAdminById(loadAdminPaymentById, "Payment"),
};
