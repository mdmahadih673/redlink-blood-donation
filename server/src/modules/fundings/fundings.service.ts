import { ObjectId, MongoServerError } from "mongodb";
import { fundings, payments } from "./fundings.model.js";

export class FundingError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

let indexes: Promise<unknown> | undefined;
export function ensureIndexes() {
  if (!indexes) {
    indexes = Promise.all([
      payments.createIndex(
        { userId: 1, requestId: 1 },
        {
          name: "redlink_payment_request_unique",
          unique: true,
          partialFilterExpression: { requestId: { $type: "string" } },
        },
      ),
      ensureStripeIndex(payments, "providerSessionId", false),
      ensureStripeIndex(payments, "providerPaymentIntentId", true),
      ensureStripeIndex(fundings, "stripePaymentId", true),
    ]).catch((error: unknown) => {
      indexes = undefined;
      throw error;
    });
  }
  return indexes;
}

async function ensureStripeIndex(
  collection: typeof payments | typeof fundings,
  field: string,
  optional: boolean,
) {
  const existing = await collection
    .listIndexes()
    .toArray()
    .catch((error: unknown) => {
      if (error instanceof MongoServerError && error.code === 26) return [];
      throw error;
    });
  const compatible = existing.some((index) => {
    const keys = Object.keys(index.key);
    if (
      keys.length !== 1 ||
      keys[0] !== field ||
      index.key[field] !== 1 ||
      !index.unique
    )
      return false;
    const partial = index.partialFilterExpression;
    if (partial)
      return (
        JSON.stringify(partial) ===
        JSON.stringify({ [field]: { $type: "string" } })
      );
    return !optional || index.sparse === true;
  });
  if (compatible) return;
  await collection.createIndex(
    { [field]: 1 },
    {
      name: `redlink_${field}_unique`,
      unique: true,
      ...(optional
        ? { partialFilterExpression: { [field]: { $type: "string" } } }
        : {}),
    },
  );
}

export function duplicateKey(error: unknown) {
  return error instanceof MongoServerError && error.code === 11000;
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

export async function getFundingCheckoutStatus(
  userId: string,
  sessionId: string,
) {
  const payment = await payments.findOne({
    userId: userObjectId(userId),
    providerSessionId: sessionId,
  });
  if (!payment) throw new FundingError(404, "Payment not found.");
  const funding = payment.fundingId
    ? await fundings.findOne({ _id: payment.fundingId, userId: payment.userId })
    : null;
  return {
    status: payment.status,
    amount: payment.amount,
    currency: payment.currency,
    reference: payment.providerPaymentIntentId || payment.providerSessionId || null,
    paymentDate: funding?.fundingDate || payment.createdAt,
  };
}
