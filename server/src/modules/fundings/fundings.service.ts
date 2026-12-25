import { ObjectId } from "mongodb";
import { fundings } from "./fundings.model.js";
import { payments } from "../payments/payments.model.js";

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

export async function getTotalFunding() {
  const result = await fundings
    .aggregate<{ total: number }>([
      { $match: { currency: { $regex: "^usd$", $options: "i" } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ])
    .toArray();
  return result[0]?.total ?? 0;
}

export async function getFundingLeaderboard(limit = 5) {
  const leaders = await fundings
    .aggregate<{
      userName: string;
      totalAmount: number;
      donationCount: number;
    }>([
      { $match: { currency: { $regex: "^usd$", $options: "i" } } },
      {
        $group: {
          _id: "$userId",
          userName: { $last: "$userName" },
          totalAmount: { $sum: "$amount" },
          donationCount: { $sum: 1 },
        },
      },
      { $sort: { totalAmount: -1, userName: 1 } },
      { $limit: limit },
      { $project: { _id: 0, userName: 1, totalAmount: 1, donationCount: 1 } },
    ])
    .toArray();

  return leaders.map((leader, index) => ({ rank: index + 1, ...leader }));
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

export async function getMyFundingDetails(userId: string, fundingId: string) {
  const ownerId = userObjectId(userId);
  const funding = await fundings.findOne({
    _id: new ObjectId(fundingId),
    userId: ownerId,
  });
  if (!funding) return null;

  const payment = await payments.findOne({
    userId: ownerId,
    $or: [{ fundingId: funding._id }, { providerPaymentIntentId: funding.stripePaymentId }],
  });

  return {
    id: funding._id.toString(),
    amount: funding.amount,
    currency: funding.currency,
    date: funding.fundingDate,
    paymentStatus: payment?.status ?? "succeeded",
    paymentProvider: payment?.provider ?? "stripe",
    transactionReference: funding.stripePaymentId,
    purpose: funding.purpose ?? null,
  };
}
