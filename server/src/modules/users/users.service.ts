import { ObjectId, type Filter } from "mongodb";
import {
  addCalendarMonths,
  User,
  userSchema,
  type UpdateOwnProfile,
} from "./users.model.js";

export const loadUsers = async (): Promise<User[]> => {
  const users = await userSchema
    .find(
      {},
      {
        projection: {
          medicalHistory: 0,
          emergencyContact: 0,
          lastDonationDate: 0,
          temporaryDeferralUntil: 0,
        },
      },
    )
    .toArray();
  return users.map((user) => ({
    ...user,
    id: user.id ?? user._id.toString(),
    donationAvailability: user.donationAvailability ?? true,
  }));
};

function userIdFilter(userId: string): Filter<User> {
  const filters: Filter<User>[] = [{ id: userId }];
  if (ObjectId.isValid(userId)) {
    filters.unshift({ _id: new ObjectId(userId) } as Filter<User>);
  }
  return { $or: filters };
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
