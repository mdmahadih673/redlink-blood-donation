import type { Request, Response } from "express";
import {
  createDonationRequestSchema,
  confirmDonationSchema,
  donationRequestIdSchema,
  donationRequestsQuerySchema,
  publicDonationRequestsQuerySchema,
  updateDonationRequestSchema,
  updateDonationRequestStatusSchema,
} from "./donation-requests.model.js";
import {
  confirmDonation,
  createDonationRequest,
  deleteDonationRequest,
  DonationRequestActionError,
  loadDonationRequestById,
  loadDonationRequests,
  loadMyDonations,
  loadPublicDonationRequests,
  updateDonationRequest,
  updateDonationRequestStatus,
} from "./donation-requests.service.js";

const listPublic = async (req: Request, res: Response) => {
  const parsed = publicDonationRequestsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: parsed.error.issues[0]?.message ?? "Invalid query parameters" });
    return;
  }
  try {
    res.status(200).json(await loadPublicDonationRequests(parsed.data));
  } catch (error) {
    respondWithError(res, error, "load public donation requests");
  }
};

function respondWithError(res: Response, error: unknown, action: string) {
  if (error instanceof DonationRequestActionError) {
    res
      .status(error.statusCode)
      .json({ success: false, message: error.message });
    return;
  }
  console.error(`Failed to ${action}:`, error);
  res.status(500).json({ success: false, message: `Failed to ${action}` });
}

const create = async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) {
    res
      .status(401)
      .json({ success: false, message: "Authentication required" });
    return;
  }
  if (user.role !== "donor" && user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Only donors and admins can create donation requests",
    });
    return;
  }
  const parsed = createDonationRequestSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid donation request",
      errors: parsed.error.issues,
    });
    return;
  }
  try {
    res.status(201).json(await createDonationRequest(user, parsed.data));
  } catch (error) {
    respondWithError(res, error, "create donation request");
  }
};

const list = async (req: Request, res: Response) => {
  if (!req.user) {
    res
      .status(401)
      .json({ success: false, message: "Authentication required" });
    return;
  }
  if (!["donor", "volunteer", "admin"].includes(req.user.role)) {
    res.status(403).json({
      success: false,
      message: "Forbidden: Donation request access required",
    });
    return;
  }
  const parsed = donationRequestsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid query parameters",
      errors: parsed.error.issues,
    });
    return;
  }
  try {
    res.status(200).json(await loadDonationRequests(parsed.data, req.user));
  } catch (error) {
    respondWithError(res, error, "load donation requests");
  }
};

const listMyDonations = async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }
  if (req.user.role !== "donor") {
    res.status(403).json({ success: false, message: "Only donors can view their donations" });
    return;
  }
  const parsed = donationRequestsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid query parameters",
      errors: parsed.error.issues,
    });
    return;
  }
  try {
    res.status(200).json(await loadMyDonations(parsed.data, req.user));
  } catch (error) {
    respondWithError(res, error, "load my donations");
  }
};

const getById = async (req: Request, res: Response) => {
  const params = donationRequestIdSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({
      success: false,
      message: params.error.issues[0]?.message ?? "Invalid donation request ID",
      errors: params.error.issues,
    });
    return;
  }
  if (!req.user) {
    res
      .status(401)
      .json({ success: false, message: "Authentication required" });
    return;
  }
  if (!["donor", "volunteer", "admin"].includes(req.user.role)) {
    res.status(403).json({
      success: false,
      message: "Forbidden: Donation request access required",
    });
    return;
  }
  try {
    const request = await loadDonationRequestById(params.data.id, req.user);
    if (!request) {
      res
        .status(404)
        .json({ success: false, message: "Donation request not found" });
      return;
    }
    res.status(200).json(request);
  } catch (error) {
    respondWithError(res, error, "load donation request");
  }
};

const update = async (req: Request, res: Response) => {
  const params = donationRequestIdSchema.safeParse(req.params);
  const body = updateDonationRequestSchema.safeParse(req.body ?? {});
  if (!params.success) {
    res.status(400).json({
      success: false,
      message: params.error.issues[0]?.message ?? "Invalid donation request ID",
      errors: params.error.issues,
    });
    return;
  }
  if (!body.success) {
    res.status(400).json({
      success: false,
      message: body.error.issues[0]?.message ?? "Invalid donation request data",
      errors: body.error.issues,
    });
    return;
  }
  if (!req.user) {
    res
      .status(401)
      .json({ success: false, message: "Authentication required" });
    return;
  }
  if (req.user.role !== "donor" && req.user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Only donors and admins can update donation requests",
    });
    return;
  }
  try {
    const request = await updateDonationRequest(
      params.data.id,
      req.user,
      body.data,
    );
    if (!request) {
      res
        .status(404)
        .json({ success: false, message: "Donation request not found" });
      return;
    }
    res.status(200).json(request);
  } catch (error) {
    respondWithError(res, error, "update donation request");
  }
};

const remove = async (req: Request, res: Response) => {
  const params = donationRequestIdSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({
      success: false,
      message: params.error.issues[0]?.message ?? "Invalid donation request ID",
      errors: params.error.issues,
    });
    return;
  }
  if (!req.user) {
    res
      .status(401)
      .json({ success: false, message: "Authentication required" });
    return;
  }
  if (req.user.role !== "donor" && req.user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Only donors and admins can delete donation requests",
    });
    return;
  }
  try {
    const deleted = await deleteDonationRequest(params.data.id, req.user);
    if (!deleted) {
      res
        .status(404)
        .json({ success: false, message: "Donation request not found" });
      return;
    }
    res
      .status(200)
      .json({ success: true, message: "Donation request deleted" });
  } catch (error) {
    respondWithError(res, error, "delete donation request");
  }
};

const updateStatus = async (req: Request, res: Response) => {
  const params = donationRequestIdSchema.safeParse(req.params);
  const body = updateDonationRequestStatusSchema.safeParse(req.body ?? {});
  if (!params.success) {
    res.status(400).json({
      success: false,
      message: params.error.issues[0]?.message ?? "Invalid donation request ID",
      errors: params.error.issues,
    });
    return;
  }
  if (!body.success) {
    res.status(400).json({
      success: false,
      message: body.error.issues[0]?.message ?? "Invalid status",
      errors: body.error.issues,
    });
    return;
  }
  if (!req.user) {
    res
      .status(401)
      .json({ success: false, message: "Authentication required" });
    return;
  }
  try {
    const request = await updateDonationRequestStatus(
      params.data.id,
      body.data.status,
      req.user,
    );
    if (!request) {
      res
        .status(404)
        .json({ success: false, message: "Donation request not found" });
      return;
    }
    res.status(200).json(request);
  } catch (error) {
    respondWithError(res, error, "update donation request status");
  }
};

const donate = async (req: Request, res: Response) => {
  const params = donationRequestIdSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({
      success: false,
      message: params.error.issues[0]?.message ?? "Invalid donation request ID",
      errors: params.error.issues,
    });
    return;
  }
  if (!req.user) {
    res
      .status(401)
      .json({ success: false, message: "Authentication required" });
    return;
  }
  if (req.user.role !== "donor") {
    res
      .status(403)
      .json({ success: false, message: "Only donors can confirm a donation" });
    return;
  }
  const body = confirmDonationSchema.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({
      success: false,
      message: body.error.issues[0]?.message ?? "A valid phone number is required",
      errors: body.error.issues,
    });
    return;
  }
  try {
    const request = await confirmDonation(params.data.id, req.user, body.data.donorPhone);
    if (!request) {
      res
        .status(404)
        .json({ success: false, message: "Donation request not found" });
      return;
    }
    res.status(200).json({ id: request.id, status: request.status });
  } catch (error) {
    respondWithError(res, error, "confirm donation");
  }
};

export default { listPublic, create, list, listMyDonations, getById, update, remove, updateStatus, donate };
