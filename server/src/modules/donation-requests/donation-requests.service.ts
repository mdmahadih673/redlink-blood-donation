import { ObjectId, type Filter, type WithId } from "mongodb";
import db from "../../config/db.js";
import type { User } from "../users/users.model.js";
import {
  notifyAdminsOfDonationRequest,
  notifyDonorOfDonationConfirmation,
  notifyUserOfDonationRequestStatus,
  notifyVolunteersOfRequest,
} from "../admin/admin-notifications.service.js";
import {
  isValidDonationRequestTransition,
  type CreateDonationRequestInput,
  type DonationRequestDocument,
  type DonationRequestResponse,
  type DonationRequestStatus,
  type DonationRequestsQuery,
  type PublicDonationRequest,
  type UpdateDonationRequestInput,
} from "./donation-requests.model.js";

const donationRequestsCollection =
  db.collection<DonationRequestDocument>("donation_requests");

export class DonationRequestActionError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "DonationRequestActionError";
    this.statusCode = statusCode;
  }
}

function requesterIdValue(userId: string): ObjectId | string {
  return ObjectId.isValid(userId) ? new ObjectId(userId) : userId;
}

function userIdFilter(userId: string): Filter<DonationRequestDocument> {
  const ids: (ObjectId | string)[] = [userId];
  if (ObjectId.isValid(userId)) ids.push(new ObjectId(userId));
  return { requesterId: { $in: ids } };
}

function ownsRequest(
  request: DonationRequestDocument,
  userId: string,
): boolean {
  return String(request.requesterId) === userId;
}

function isAssignedDonor(
  request: DonationRequestDocument,
  userId: string,
): boolean {
  return request.donorId !== null && String(request.donorId) === userId;
}

function toResponse(
  request: WithId<DonationRequestDocument>,
  includeDonorPhone = true,
): DonationRequestResponse {
  return {
    id: request._id.toString(),
    requesterId: String(request.requesterId),
    requesterName: request.requesterName,
    requesterEmail: request.requesterEmail,
    recipientName: request.recipientName,
    recipientDistrict: request.recipientDistrict,
    recipientUpazila: request.recipientUpazila,
    hospitalName: request.hospitalName,
    fullAddress: request.fullAddress,
    bloodGroup: request.bloodGroup,
    donationDate: request.donationDate,
    donationTime: request.donationTime,
    requestMessage: request.requestMessage,
    status: request.status,
    donorId: request.donorId ? String(request.donorId) : null,
    donorName: request.donorName,
    donorEmail: request.donorEmail,
    donorPhone: includeDonorPhone ? request.donorPhone ?? null : null,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
  };
}

function toPublicResponse(request: WithId<DonationRequestDocument>): PublicDonationRequest {
  return {
    id: request._id.toString(),
    recipientName: request.recipientName,
    recipientDistrict: request.recipientDistrict,
    recipientUpazila: request.recipientUpazila,
    bloodGroup: request.bloodGroup,
    donationDate: request.donationDate,
    donationTime: request.donationTime,
    status: request.status,
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function createDonationRequest(
  user: User,
  input: CreateDonationRequestInput,
): Promise<DonationRequestResponse> {
  if (user.role !== "donor" && user.role !== "admin") {
    throw new DonationRequestActionError("Forbidden: Cannot create donation requests", 403);
  }
  const now = new Date();
  const document: DonationRequestDocument = {
    ...input,
    requesterId: requesterIdValue(user.id),
    requesterName: user.name,
    requesterEmail: user.email,
    status: "pending",
    donorId: null,
    donorName: null,
    donorEmail: null,
    donorPhone: null,
    createdAt: now,
    updatedAt: now,
  };
  const result = await donationRequestsCollection.insertOne(document);
  try {
    await notifyAdminsOfDonationRequest({
      requestId: result.insertedId.toString(),
      recipientName: document.recipientName,
      bloodGroup: document.bloodGroup,
      createdAt: now,
    });
  } catch (error) {
    console.error("Failed to notify Admins about a new donation request:", error);
  }
  try {
    await notifyVolunteersOfRequest({
      requestId: result.insertedId.toString(),
      title: "New donation request",
      message: `${document.recipientName} needs ${document.bloodGroup} blood.`,
      href: "/dashboard/all-blood-donation-request",
      eventKey: `volunteer-request-created:${result.insertedId.toString()}`,
      createdAt: now,
    });
  } catch (error) {
    console.error("Failed to notify Volunteers about a new donation request:", error);
  }
  return toResponse({ ...document, _id: result.insertedId });
}

export async function loadDonationRequests(
  query: DonationRequestsQuery,
  currentUser: User,
) {
  const filter: Filter<DonationRequestDocument> = {};
  const clauses: Filter<DonationRequestDocument>[] = [];
  if (currentUser.role === "donor") clauses.push(userIdFilter(currentUser.id));
  if (query.status) filter.status = query.status;
  if (query.bloodGroup) filter.bloodGroup = query.bloodGroup;
  if (query.search) {
    const regex = { $regex: escapeRegex(query.search), $options: "i" };
    clauses.push({
      $or: [
        { recipientName: regex },
        { requesterName: regex },
        { requesterEmail: regex },
        { recipientDistrict: regex },
        { recipientUpazila: regex },
        { hospitalName: regex },
        { fullAddress: regex },
        { bloodGroup: regex },
        { requestMessage: regex },
      ],
    });
  }
  if (clauses.length) filter.$and = clauses;
  const skip = (query.page - 1) * query.limit;
  const [requests, total] = await Promise.all([
    donationRequestsCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .toArray(),
    donationRequestsCollection.countDocuments(filter),
  ]);
  return {
    requests: requests.map((request) => toResponse(request, currentUser.role !== "volunteer")),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total ? Math.ceil(total / query.limit) : 0,
    },
  };
}

export async function loadMyDonations(query: DonationRequestsQuery, currentUser: User) {
  const ids: (ObjectId | string)[] = [currentUser.id];
  if (ObjectId.isValid(currentUser.id)) ids.push(new ObjectId(currentUser.id));
  const filter: Filter<DonationRequestDocument> = {
    donorId: { $in: ids },
    ...(query.status ? { status: query.status } : {}),
    ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
  };
  if (query.search) {
    const regex = { $regex: escapeRegex(query.search), $options: "i" };
    filter.$or = [
      { recipientName: regex },
      { recipientDistrict: regex },
      { recipientUpazila: regex },
      { hospitalName: regex },
      { bloodGroup: regex },
    ];
  }
  const [requests, total] = await Promise.all([
    donationRequestsCollection.find(filter)
      .sort({ updatedAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .toArray(),
    donationRequestsCollection.countDocuments(filter),
  ]);
  return {
    requests: requests.map((request) => ({
      id: request._id.toString(),
      recipientName: request.recipientName,
      recipientDistrict: request.recipientDistrict,
      recipientUpazila: request.recipientUpazila,
      hospitalName: request.hospitalName,
      fullAddress: request.fullAddress,
      bloodGroup: request.bloodGroup,
      donationDate: request.donationDate,
      donationTime: request.donationTime,
      status: request.status,
      updatedAt: request.updatedAt,
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total ? Math.ceil(total / query.limit) : 0,
    },
  };
}

export async function loadPublicDonationRequests(query: Omit<DonationRequestsQuery, "status">) {
  const filter: Filter<DonationRequestDocument> = { status: "pending" };
  if (query.bloodGroup) filter.bloodGroup = query.bloodGroup;
  if (query.search) {
    const regex = { $regex: escapeRegex(query.search), $options: "i" };
    filter.$or = [
      { recipientName: regex }, { recipientDistrict: regex },
      { recipientUpazila: regex }, { bloodGroup: regex },
    ];
  }
  const [requests, total] = await Promise.all([
    donationRequestsCollection.find(filter).sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit).limit(query.limit).toArray(),
    donationRequestsCollection.countDocuments(filter),
  ]);
  return {
    requests: requests.map(toPublicResponse),
    pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
  };
}

export async function loadDonationRequestById(
  id: string,
  currentUser: User,
): Promise<DonationRequestResponse | (PublicDonationRequest & { hospitalName: string }) | null> {
  const request = await donationRequestsCollection.findOne({
    _id: new ObjectId(id),
  });
  if (!request) return null;
  if (currentUser.role === "donor" && !ownsRequest(request, currentUser.id)) {
    if (request.status === "pending") {
      return { ...toPublicResponse(request), hospitalName: request.hospitalName };
    }
    throw new DonationRequestActionError(
      "You can only access your own donation requests",
      403,
    );
  }
  return toResponse(request, currentUser.role !== "volunteer");
}

export async function updateDonationRequest(
  id: string,
  currentUser: User,
  updates: UpdateDonationRequestInput,
): Promise<DonationRequestResponse | null> {
  const filter: Filter<DonationRequestDocument> = { _id: new ObjectId(id) };
  const current = await donationRequestsCollection.findOne(filter);
  if (!current) return null;
  if (currentUser.role !== "admin" &&
      (currentUser.role !== "donor" || !ownsRequest(current, currentUser.id))) {
    throw new DonationRequestActionError(
      "You can only update your own donation requests",
      403,
    );
  }
  if (current.status !== "pending") {
    throw new DonationRequestActionError(
      "Only pending donation requests can be edited",
    );
  }
  const updated = await donationRequestsCollection.findOneAndUpdate(
    { ...filter, status: "pending" },
    { $set: { ...updates, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated)
    throw new DonationRequestActionError(
      "Donation request changed before this update could be applied",
      409,
    );
  return toResponse(updated);
}

export async function deleteDonationRequest(
  id: string,
  currentUser: User,
): Promise<boolean> {
  const filter: Filter<DonationRequestDocument> = { _id: new ObjectId(id) };
  const current = await donationRequestsCollection.findOne(filter);
  if (!current) return false;
  if (currentUser.role !== "admin" &&
      (currentUser.role !== "donor" || !ownsRequest(current, currentUser.id))) {
    throw new DonationRequestActionError(
      "You can only delete your own donation requests",
      403,
    );
  }
  if (current.status !== "pending") {
    throw new DonationRequestActionError(
      "Only pending donation requests can be deleted",
    );
  }
  const result = await donationRequestsCollection.deleteOne({
    ...filter,
    status: "pending",
  });
  return result.deletedCount > 0;
}

export async function confirmDonation(
  id: string,
  donor: User,
  donorPhone: string,
): Promise<DonationRequestResponse | null> {
  const filter = { _id: new ObjectId(id) };
  const current = await donationRequestsCollection.findOne(filter);
  if (!current) return null;
  if (ownsRequest(current, donor.id)) {
    throw new DonationRequestActionError(
      "You cannot donate to your own request",
    );
  }
  const updated = await donationRequestsCollection.findOneAndUpdate(
    { ...filter, status: "pending", donorId: null },
    {
      $set: {
        status: "inprogress",
        donorId: requesterIdValue(donor.id),
        donorName: donor.name,
        donorEmail: donor.email,
        donorPhone,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
  if (!updated)
    throw new DonationRequestActionError(
      "This request is no longer pending",
      400,
    );
  try {
    await notifyDonorOfDonationConfirmation({
      recipientId: String(current.requesterId),
      requestId: id,
      donorName: donor.name,
      recipientName: current.recipientName,
      createdAt: updated.updatedAt,
    });
    await notifyVolunteersOfRequest({
      requestId: id,
      title: "Donation request in progress",
      message: `${current.recipientName}'s request has a confirmed donor.`,
      href: "/dashboard/all-blood-donation-request",
      eventKey: `volunteer-request-status:${id}:inprogress:${updated.updatedAt.getTime()}`,
      createdAt: updated.updatedAt,
      excludeUserId: donor.id,
    });
  } catch (error) {
    console.error("Failed to notify users about a donation confirmation:", error);
  }
  return toResponse(updated);
}

export async function updateDonationRequestStatus(
  id: string,
  status: DonationRequestStatus,
  currentUser: User,
): Promise<DonationRequestResponse | null> {
  if (currentUser.role !== "admin" && currentUser.role !== "donor" && currentUser.role !== "volunteer") {
    throw new DonationRequestActionError(
      "Forbidden: Cannot update donation status",
      403,
    );
  }
  const filter = { _id: new ObjectId(id) };
  const current = await donationRequestsCollection.findOne(filter);
  if (!current) return null;
  if (currentUser.role === "volunteer" &&
      (current.status !== "inprogress" || (status !== "done" && status !== "canceled"))) {
    throw new DonationRequestActionError(
      "Volunteers can only mark in-progress requests done or canceled",
      403,
    );
  }
  if (current.status === "pending" && status === "inprogress") {
    throw new DonationRequestActionError(
      "Use the donation confirmation action to assign a donor",
    );
  }
  if (!isValidDonationRequestTransition(current.status, status)) {
    throw new DonationRequestActionError(
      `Cannot change donation request status from ${current.status} to ${status}`,
    );
  }
  if (
    currentUser.role === "donor" &&
    !ownsRequest(current, currentUser.id) &&
    !isAssignedDonor(current, currentUser.id)
  ) {
    throw new DonationRequestActionError(
      "Only the requester, assigned donor, or an admin can update this request",
      403,
    );
  }
  const updated = await donationRequestsCollection.findOneAndUpdate(
    { ...filter, status: current.status },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated)
    throw new DonationRequestActionError(
      "Donation request status changed before this update could be applied",
      409,
    );
  try {
    if (String(current.requesterId) !== currentUser.id) {
      await notifyUserOfDonationRequestStatus({
        recipientId: String(current.requesterId),
        requestId: id,
        status,
        updatedAt: updated.updatedAt,
      });
    }
    await notifyVolunteersOfRequest({
      requestId: id,
      title: "Donation request updated",
      message: `${current.recipientName}'s request is now ${status === "inprogress" ? "in progress" : status}.`,
      href: "/dashboard/all-blood-donation-request",
      eventKey: `volunteer-request-status:${id}:${status}:${updated.updatedAt.getTime()}`,
      createdAt: updated.updatedAt,
      excludeUserId: currentUser.id,
    });
  } catch (error) {
    console.error("Failed to notify users about a donation request update:", error);
  }
  return toResponse(updated, currentUser.role !== "volunteer");
}
