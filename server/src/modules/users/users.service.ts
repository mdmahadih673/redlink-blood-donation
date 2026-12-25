import { ObjectId, type Filter } from "mongodb";
import {
  addCalendarMonths,
  User,
  userSchema,
  type DonorSearchQuery,
  type UsersQuery,
  type UpdateOwnProfile,
} from "./users.model.js";

function exactLocation(value: string) {
  return {
    $regex: `^${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
    $options: "i",
  };
}

function toPublicDonor({ id, _id, name, image, bloodGroup, district, upazila, donationAvailability }: User & { _id: ObjectId }) {
  return {
    id: id ?? _id.toString(),
    name,
    image: image ?? null,
    bloodGroup,
    district,
    upazila,
    donationAvailability: donationAvailability ?? true,
  };
}

export async function searchPublicDonors(query: DonorSearchQuery) {
  const filter: Filter<User> = {
    role: "donor",
    status: "active",
    ...(query.search ? { name: { $regex: query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {}),
    ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
    ...(query.district ? { district: exactLocation(query.district) } : {}),
    ...(query.upazila ? { upazila: exactLocation(query.upazila) } : {}),
    ...(query.donationAvailability === undefined
      ? {}
      : query.donationAvailability
        ? {
            $or: [
              { donationAvailability: true },
              { donationAvailability: { $exists: false } },
            ],
          }
        : { donationAvailability: false }),
  };
  const [donors, total] = await Promise.all([
    userSchema
      .find(filter, {
        projection: {
          id: 1,
          _id: 1,
          name: 1,
          image: 1,
          bloodGroup: 1,
          district: 1,
          upazila: 1,
          donationAvailability: 1,
        },
      })
      .sort({ _id: 1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .toArray(),
    userSchema.countDocuments(filter),
  ]);
  return {
      donors: donors.map(toPublicDonor),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function loadUsers(query: UsersQuery) {
  const filter: Filter<User> = query.status ? { status: query.status } : {};
  const [users, total] = await Promise.all([
    userSchema
      .find(filter, {
        projection: { _id: 0, name: 1, email: 1, image: 1, role: 1, status: 1 },
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .toArray(),
    userSchema.countDocuments(filter),
  ]);
  return {
    users: users.map(({ name, email, image, role, status }) => ({
      name,
      email,
      image: image ?? null,
      role,
      status,
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

function userIdFilter(userId: string): Filter<User> {
  const filters: Filter<User>[] = [{ id: userId }];
  if (ObjectId.isValid(userId)) {
    filters.unshift({ _id: new ObjectId(userId) } as Filter<User>);
  }
  return { $or: filters };
}

export async function loadPublicDonorById(id: string) {
  const donor = await userSchema.findOne(
    { ...userIdFilter(id), role: "donor", status: "active" },
    {
      projection: {
        id: 1,
        _id: 1,
        name: 1,
        image: 1,
        bloodGroup: 1,
        district: 1,
        upazila: 1,
        donationAvailability: 1,
      },
    },
  );
  return donor ? toPublicDonor(donor) : null;
}

export async function updateOwnUserProfile(
  userId: string,
  updates: UpdateOwnProfile,
): Promise<User | null> {
  const current = await userSchema.findOne(userIdFilter(userId));
  if (!current) return null;
  const lastDonationDate =
    updates.lastDonationDate === undefined
      ? (current.lastDonationDate ?? null)
      : updates.lastDonationDate;
  const availability =
    updates.donationAvailability ?? current.donationAvailability ?? true;
  if (
    availability &&
    lastDonationDate &&
    new Date() < addCalendarMonths(lastDonationDate, 3)
  ) {
    throw new Error(
      `Donation availability can be enabled on or after ${addCalendarMonths(lastDonationDate, 3).toISOString()}`,
    );
  }
  await userSchema.updateOne(userIdFilter(userId), {
    $set: { ...updates, updatedAt: new Date() },
  });
  const user = await userSchema.findOne(userIdFilter(userId));
  return user
    ? {
        ...user,
        id: user.id ?? user._id.toString(),
        lastDonationDate: user.lastDonationDate ?? null,
        medicalHistory: user.medicalHistory ?? null,
        donationAvailability: user.donationAvailability ?? true,
        temporaryDeferralUntil: user.temporaryDeferralUntil ?? null,
        emergencyContact: user.emergencyContact ?? null,
      }
    : null;
}
