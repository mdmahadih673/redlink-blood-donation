import { ObjectId, type Document, type Filter, type WithId } from "mongodb";
import db from "../../config/db.js";
import {
  userSchema,
  type User,
  type UserRole,
  type UserStatus,
} from "../users/users.model.js";
import type {
  AdminRequestTrendPeriod,
  AdminDashboardStats,
  AdminUserResponse,
  AdminUsersQueryParams,
  PaginatedAdminUsers,
} from "./admin.model.js";
import {
  buildAdminRequestTrendPoints,
  getAdminRequestTrendWindow,
} from "./admin.model.js";
import { getPaymentMethodSummary } from "../payments/payments.service.js";
import { getTotalFunding } from "../fundings/fundings.service.js";
import {
  isValidDonationRequestTransition,
  type AdminDonationRequestStatus,
} from "./admin.model.js";
import {
  notifyUserOfDonationRequestStatus,
  notifyVolunteersOfRequest,
} from "./admin-notifications.service.js";

const donationRequestsCollection = db.collection("donation_requests");
const fundingsCollection = db.collection("fundings");
const paymentsCollection = db.collection("payments");

export const loadAdminDashboardStats =
  async (): Promise<AdminDashboardStats> => {
    const [
      totalUsers,
      totalDonors,
      totalVolunteers,
      totalAdmins,
      activeUsers,
      blockedUsers,
      totalDonationRequests,
      pendingDonationRequests,
      completedDonations,
      totalFunding,
      totalSuccessfulPayments,
    ] = await Promise.all([
      userSchema.countDocuments(),
      userSchema.countDocuments({ role: "donor" }),
      userSchema.countDocuments({ role: "volunteer" }),
      userSchema.countDocuments({ role: "admin" }),
      userSchema.countDocuments({ status: "active" }),
      userSchema.countDocuments({ status: "blocked" }),
      donationRequestsCollection.countDocuments(),
      donationRequestsCollection.countDocuments({ status: "pending" }),
      donationRequestsCollection.countDocuments({ status: "done" }),
      getTotalFunding(),
      paymentsCollection.countDocuments({ status: "succeeded" }),
    ]);

    return {
      totalUsers,
      totalDonors,
      totalVolunteers,
      totalAdmins,
      activeUsers,
      blockedUsers,
      totalDonationRequests,
      pendingDonationRequests,
      completedDonations,
      totalFunding,
      totalSuccessfulPayments,
    };
  };

export async function loadAdminRequestTrends(period: AdminRequestTrendPeriod) {
  const window = getAdminRequestTrendWindow(period);
  const totals = await donationRequestsCollection
    .aggregate<{ _id: Date; count: number }>([
      { $match: { createdAt: { $gte: window.start, $lt: window.end } } },
      {
        $group: {
          _id: {
            $dateTrunc: {
              date: "$createdAt",
              unit: window.unit,
              timezone: "UTC",
              ...(period === "weekly" ? { startOfWeek: "monday" } : {}),
            },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ])
    .toArray();

  return {
    period,
    points: buildAdminRequestTrendPoints(
      period,
      totals.map(({ _id, count }) => ({ date: _id, count })),
    ),
  };
}

function escapeListRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toAdminDonationRequest(document: Document) {
  return {
    id: String(document._id),
    requesterId: document.requesterId,
    requesterName: document.requesterName,
    requesterEmail: document.requesterEmail,
    recipientName: document.recipientName,
    recipientDistrict: document.recipientDistrict,
    recipientUpazila: document.recipientUpazila,
    hospitalName: document.hospitalName,
    fullAddress: document.fullAddress,
    bloodGroup: document.bloodGroup,
    donationDate: document.donationDate,
    donationTime: document.donationTime,
    requestMessage: document.requestMessage,
    status: document.status,
    donorId: document.donorId ?? null,
    donorName: document.donorName ?? null,
    donorEmail: document.donorEmail ?? null,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

function toAdminPayment(document: Document) {
  return {
    id: String(document._id),
    userId: document.userId,
    fundingId: document.fundingId ?? null,
    amount: document.amount,
    currency: document.currency,
    provider: document.provider,
    providerSessionId: document.providerSessionId,
    providerPaymentIntentId: document.providerPaymentIntentId ?? null,
    status: document.status,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

export const loadAdminDonationRequests = async (query: {
  search?: string;
  status?: string;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  page: number;
  limit: number;
}) => {
  const filter: Filter<Document> = {};
  if (query.status) filter.status = query.status;
  if (query.bloodGroup) filter.bloodGroup = query.bloodGroup;
  if (query.district)
    filter.recipientDistrict = {
      $regex: `^${escapeListRegex(query.district)}$`,
      $options: "i",
    };
  if (query.upazila)
    filter.recipientUpazila = {
      $regex: `^${escapeListRegex(query.upazila)}$`,
      $options: "i",
    };
  if (query.search) {
    const regex = { $regex: escapeListRegex(query.search), $options: "i" };
    filter.$or = [
      { recipientName: regex },
      { requesterName: regex },
      { requesterEmail: regex },
      { hospitalName: regex },
      { fullAddress: regex },
      { requestMessage: regex },
      { bloodGroup: regex },
      { donationDate: regex },
      { recipientDistrict: regex },
      { recipientUpazila: regex },
    ];
  }
  const collection = donationRequestsCollection;
  const skip = (query.page - 1) * query.limit;
  const [requests, total] = await Promise.all([
    collection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);
  return {
    requests: requests.map(toAdminDonationRequest),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total ? Math.ceil(total / query.limit) : 0,
    },
  };
};

export const loadAdminDonationRequestById = async (id: string) => {
  const request = await donationRequestsCollection.findOne({
    _id: new ObjectId(id),
  });
  return request ? toAdminDonationRequest(request) : null;
};

export const updateAdminDonationRequestStatus = async (
  id: string,
  status: string,
) => {
  const collection = donationRequestsCollection;
  const filter = { _id: new ObjectId(id) };
  const current = await collection.findOne(filter);
  if (!current) return null;
  const currentStatus = String(current.status) as AdminDonationRequestStatus;
  const nextStatus = status as AdminDonationRequestStatus;
  if (!isValidDonationRequestTransition(currentStatus, nextStatus))
    throw new AdminActionError(
      `Cannot change donation request status from ${String(current.status)} to ${status}`,
      400,
    );
  if (
    currentStatus === "pending" &&
    nextStatus === "inprogress" &&
    (!current.donorId || !current.donorName || !current.donorEmail)
  )
    throw new AdminActionError(
      "A donor must be assigned through the donation confirmation flow before the request can be in progress",
      400,
    );
  const updated = await collection.findOneAndUpdate(
    { ...filter, status: current.status },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated)
    throw new AdminActionError(
      "Donation request status changed before this update could be applied",
      409,
    );
  try {
    await notifyUserOfDonationRequestStatus({
      recipientId: String(current.requesterId),
      requestId: id,
      status: nextStatus,
      updatedAt: updated.updatedAt,
    });
    await notifyVolunteersOfRequest({
      requestId: id,
      title: "Donation request updated",
      message: `${current.recipientName}'s request is now ${nextStatus === "inprogress" ? "in progress" : nextStatus}.`,
      href: "/dashboard/all-blood-donation-request",
      eventKey: `volunteer-request-status:${id}:${nextStatus}:${updated.updatedAt.getTime()}`,
      createdAt: updated.updatedAt,
    });
  } catch (error) {
    console.error("Failed to notify users about an Admin request update:", error);
  }
  return toAdminDonationRequest(updated);
};

export const deleteAdminDonationRequest = async (id: string) => {
  const collection = donationRequestsCollection;
  const filter = { _id: new ObjectId(id) };
  const request = await collection.findOne(filter);
  if (!request) return { deletedCount: 0 };
  if (request.status !== "pending")
    throw new AdminActionError(
      "Only pending donation requests can be deleted",
      400,
    );
  return collection.deleteOne({ ...filter, status: "pending" });
};

export const loadAdminPayments = async (query: {
  search?: string;
  status?: string;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}) => {
  const filter: Filter<Document> = {};
  if (query.status) filter.status = query.status;
  if (query.from || query.to)
    filter.createdAt = {
      ...(query.from ? { $gte: query.from } : {}),
      ...(query.to ? { $lte: query.to } : {}),
    };
  if (query.search) {
    const regex = { $regex: escapeListRegex(query.search), $options: "i" };
    const matchedUsers = await userSchema
      .find(
        { $or: [{ name: regex }, { email: regex }] },
        { projection: { id: 1, _id: 1 } },
      )
      .toArray();
    const ids = matchedUsers.flatMap((user) => [
      user.id,
      user._id.toString(),
      user._id,
    ]);
    filter.$or = [
      { providerSessionId: regex },
      { providerPaymentIntentId: regex },
      ...(ids.length ? [{ userId: { $in: ids } }] : []),
    ];
  }
  const collection = paymentsCollection;
  const skip = (query.page - 1) * query.limit;
  const [payments, total] = await Promise.all([
    collection
      .find(filter, {
        projection: {
          paymentMethodDetails: 0,
          billingDetails: 0,
          card: 0,
          clientSecret: 0,
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);
  const paymentUserIds = payments.map((payment) => String(payment.userId));
  const paymentUserObjectIds = paymentUserIds
    .filter(ObjectId.isValid)
    .map((id) => new ObjectId(id));
  const users = paymentUserIds.length
    ? await userSchema
        .find(
          {
            $or: [
              { id: { $in: paymentUserIds } },
              ...(paymentUserObjectIds.length
                ? [{ _id: { $in: paymentUserObjectIds } }]
                : []),
            ],
          },
          { projection: { name: 1, email: 1, id: 1 } },
        )
        .toArray()
    : [];
  const userMap = new Map(
    users.flatMap((user) => [
      [user.id, { name: user.name, email: user.email }] as const,
      [user._id.toString(), { name: user.name, email: user.email }] as const,
    ]),
  );
  return {
    payments: payments.map((payment) => ({
      ...toAdminPayment(payment),
      user: userMap.get(String(payment.userId)) ?? null,
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total ? Math.ceil(total / query.limit) : 0,
    },
  };
};

export const loadAdminPaymentById = async (id: string) => {
  const payment = await paymentsCollection.findOne(
    { _id: new ObjectId(id) },
    {
      projection: {
        paymentMethodDetails: 0,
        billingDetails: 0,
        card: 0,
        clientSecret: 0,
      },
    },
  );
  if (!payment) return null;
  const userId = String(payment.userId);
  const user = await userSchema.findOne(
    {
      $or: [
        { id: userId },
        ...(ObjectId.isValid(userId) ? [{ _id: new ObjectId(userId) }] : []),
      ],
    },
    { projection: { name: 1, email: 1 } },
  );
  const funding = payment.fundingId
    ? await fundingsCollection.findOne({
        _id: payment.fundingId,
        userId: payment.userId,
      })
    : null;
  const paymentMethod = await getPaymentMethodSummary(
    typeof payment.providerPaymentIntentId === "string"
      ? payment.providerPaymentIntentId
      : null,
  );
  return {
    ...toAdminPayment(payment),
    user: user ? { name: user.name, email: user.email } : null,
    paymentMethod,
    funding: funding
      ? {
          id: String(funding._id),
          amount: funding.amount,
          currency: funding.currency,
          fundingDate: funding.fundingDate,
          purpose: typeof funding.purpose === "string" ? funding.purpose : null,
        }
      : null,
  };
};
export class AdminActionError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "AdminActionError";
    this.statusCode = statusCode;
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildUserIdFilter(id: string): Filter<User> {
  return {
    $or: [{ _id: new ObjectId(id) }, { id }],
  } as Filter<User>;
}

function toAdminUserResponse(user: WithId<User>): AdminUserResponse {
  return {
    id: user.id ?? user._id.toString(),
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    role: user.role,
    status: user.status,
    bloodGroup: user.bloodGroup,
    district: user.district,
    upazila: user.upazila,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function isSameUser(targetUser: WithId<User>, currentAdminId: string): boolean {
  return (
    targetUser._id.toString() === currentAdminId ||
    targetUser.id === currentAdminId
  );
}

export const loadAdminUsers = async (
  query: AdminUsersQueryParams,
): Promise<PaginatedAdminUsers> => {
  const filter: Filter<User> = {};

  if (query.search) {
    const escapedSearch = escapeRegex(query.search);
    filter.$or = [
      { name: { $regex: escapedSearch, $options: "i" } },
      { email: { $regex: escapedSearch, $options: "i" } },
    ];
  }

  if (query.role) {
    filter.role = query.role;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.bloodGroup) {
    filter.bloodGroup = query.bloodGroup;
  }

  if (query.district) {
    filter.district = {
      $regex: `^${escapeRegex(query.district)}$`,
      $options: "i",
    } as unknown as string;
  }

  if (query.upazila) {
    filter.upazila = {
      $regex: `^${escapeRegex(query.upazila)}$`,
      $options: "i",
    } as unknown as string;
  }

  const skip = (query.page - 1) * query.limit;

  const [users, total] = await Promise.all([
    userSchema
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .toArray(),
    userSchema.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    users: users.map(toAdminUserResponse),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  };
};

export const loadAdminUserById = async (
  id: string,
): Promise<AdminUserResponse | null> => {
  const user = await userSchema.findOne(buildUserIdFilter(id));
  if (!user) {
    return null;
  }

  return toAdminUserResponse(user);
};

export const updateAdminUserStatus = async (
  id: string,
  status: UserStatus,
  currentAdminId: string,
): Promise<AdminUserResponse | null> => {
  const filter = buildUserIdFilter(id);
  const existingUser = await userSchema.findOne(filter);

  if (!existingUser) {
    return null;
  }

  if (isSameUser(existingUser, currentAdminId)) {
    throw new AdminActionError(
      "Admins cannot block or change their own status",
      400,
    );
  }

  const updatedUser = await userSchema.findOneAndUpdate(
    filter,
    {
      $set: {
        status,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  return updatedUser ? toAdminUserResponse(updatedUser) : null;
};

export const updateAdminUserRole = async (
  id: string,
  role: UserRole,
  currentAdminId: string,
): Promise<AdminUserResponse | null> => {
  const filter = buildUserIdFilter(id);
  const existingUser = await userSchema.findOne(filter);

  if (!existingUser) {
    return null;
  }

  if (isSameUser(existingUser, currentAdminId)) {
    throw new AdminActionError("Admins cannot change their own role", 400);
  }

  const updatedUser = await userSchema.findOneAndUpdate(
    filter,
    {
      $set: {
        role,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  return updatedUser ? toAdminUserResponse(updatedUser) : null;
};
