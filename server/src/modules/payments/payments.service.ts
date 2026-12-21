import { MongoServerError } from "mongodb";
import { payments } from "./payments.model.js";
import { fundings } from "../fundings/fundings.model.js";
import { FundingError, userObjectId } from "../fundings/fundings.service.js";
import { getStripe } from "./stripe.js";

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

export async function getPaymentMethodSummary(paymentIntentId: string | null | undefined) {
  if (!paymentIntentId) return null;
  try {
    const intent = await getStripe().paymentIntents.retrieve(paymentIntentId, {
      expand: ["payment_method"],
    });
    const method = intent.payment_method;
    if (!method || typeof method === "string") return null;
    if (method.type === "card" && method.card) {
      const brand = method.card.brand[0].toUpperCase() + method.card.brand.slice(1);
      return `${brand} ending in ${method.card.last4}`;
    }
    if (method.type === "us_bank_account" && method.us_bank_account) {
      const bank = method.us_bank_account.bank_name || "US bank account";
      return `${bank} ending in ${method.us_bank_account.last4}`;
    }
    return method.type.replaceAll("_", " ");
  } catch {
    return null;
  }
}

export async function getPaymentCheckoutStatus(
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
