import { ObjectId, type Document, type Filter, type WithId } from "mongodb";
import db from "../../config/db.js";
import {
  userSchema,
  type User,
  type UserRole,
  type UserStatus,
} from "../users/users.model.js";
import type {
  AdminDashboardStats,
  AdminUserResponse,
  AdminUsersQueryParams,
  PaginatedAdminUsers,
} from "./admin.model.js";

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
      fundingAgg,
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
      fundingsCollection
        .aggregate<{ total: number }>([
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
        .toArray(),
      paymentsCollection.countDocuments({ status: "succeeded" }),
    ]);

    const totalFunding = fundingAgg[0]?.total ?? 0;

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

function escapeListRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function loadAdminCollectionPage(
  collectionName: string,
  query: { search?: string; status?: string; page: number; limit: number },
) {
  const collection = db.collection<Document>(collectionName);
  const filter: Filter<Document> = {};
  if (query.status) filter.status = query.status;
  if (query.search) {
    const regex = { $regex: escapeListRegex(query.search), $options: "i" };
    filter.$or = [
      { name: regex },
      { email: regex },
      { title: regex },
      { district: regex },
      { upazila: regex },
      { donorName: regex },
      { recipientName: regex },
      { description: regex },
      { transactionId: regex },
      { stripeSessionId: regex },
    ];
  }
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    collection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);
  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
  return {
    items: items.map(
      ({
        medicalHistory: _medicalHistory,
        emergencyContact: _emergencyContact,
        password: _password,
        ...item
      }) => ({ ...item, id: String(item.id ?? item._id) }),
    ),
    pagination: { page: query.page, limit: query.limit, total, totalPages },
  };
}

export const loadAdminRecentUsers = async () =>
  loadAdminCollectionPage("users", { page: 1, limit: 8 });

export const loadAdminRecentRequests = async () =>
  loadAdminCollectionPage("donation_requests", { page: 1, limit: 8 });

export const loadAdminDonationRequests = async (query: {
  search?: string;
  status?: string;
  page: number;
  limit: number;
}) => loadAdminCollectionPage("donation_requests", query);

export const loadAdminFundings = async (query: {
  search?: string;
  status?: string;
  page: number;
  limit: number;
}) => loadAdminCollectionPage("fundings", query);
export const loadAdminPayments = async (query: {
  search?: string;
  status?: string;
  page: number;
  limit: number;
}) => loadAdminCollectionPage("payments", query);
export const loadAdminDonationRequestById = async (id: string) =>
  db.collection("donation_requests").findOne({ _id: new ObjectId(id) });
export const loadAdminPaymentById = async (id: string) =>
  db
    .collection("payments")
    .findOne(
      { _id: new ObjectId(id) },
      { projection: { paymentMethodDetails: 0, billingDetails: 0, card: 0 } },
    );
export const setAdminDonationRequestStatus = async (
  id: string,
  status: string,
) =>
  db
    .collection("donation_requests")
    .findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { status, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
export const deleteAdminDonationRequest = async (id: string) =>
  db.collection("donation_requests").deleteOne({ _id: new ObjectId(id) });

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
