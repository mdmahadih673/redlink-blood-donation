import { ObjectId } from "mongodb";
import { fundings } from "./fundings.model.js";

export class FundingError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

export function userObjectId(id: string): ObjectId {
  if (!ObjectId.isValid(id))
    throw new FundingError(401, "Invalid authenticated user.");
  return new ObjectId(id);
}

export async function listFundings(page: number, limit: number, userId?: string) {
  const filter = userId ? { userId: userObjectId(userId) } : {};
  const [records, total] = await Promise.all([
    fundings
      .find(filter)
      .sort({ fundingDate: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    fundings.countDocuments(filter),
  ]);
  return {
    fundings: records.map(
      ({ _id, userName, amount, currency, fundingDate }) => ({
        id: _id,
        userName,
        amount,
        currency,
        fundingDate,
      }),
    ),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
