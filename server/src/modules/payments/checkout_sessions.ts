import { ObjectId } from "mongodb";
import type { User } from "../users/users.model.js";
import { payments, type PaymentDocument } from "./payments.model.js";
import { FundingError, userObjectId } from "../fundings/fundings.service.js";
import { ensureIndexes, duplicateKey } from "./payments.service.js";
import { getStripe } from "./stripe.js";
import { applyCheckoutSession } from "./webhooks.js";

function checkoutOrigin() {
  const origin = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
    .split(",")[0]
    .trim();
  const url = new URL(origin);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new FundingError(503, "Funding return URL is not configured.");
  }
  return url.origin;
}

// Recover missed webhooks only after checking Stripe for the owner's payment.
export async function reconcileFundingCheckout(userId: string, sessionId: string) {
  const payment = await payments.findOne({ userId: userObjectId(userId), providerSessionId: sessionId });
  if (!payment || !["pending", "processing"].includes(payment.status)) return;

  const session = await getStripe().checkout.sessions.retrieve(sessionId, { expand: ["payment_intent"] });
  const intent = session.payment_intent;
  if (session.status === "complete" && session.payment_status === "paid" && intent && typeof intent !== "string" &&
    intent.status === "succeeded" && intent.amount_received === payment.amount &&
    session.metadata?.paymentId === payment._id.toString() && session.metadata?.userId === payment.userId.toString() &&
    intent.metadata?.paymentId === payment._id.toString() && intent.metadata?.userId === payment.userId.toString() &&
    (!payment.purpose || (session.metadata?.purpose === payment.purpose && intent.metadata?.purpose === payment.purpose))) {
    await applyCheckoutSession(session, new Date());
  }
}

export async function createFundingCheckout(
  user: User,
  input: { amount: number; currency: "usd"; requestId: string; purpose: string },
) {
  const stripe = getStripe();
  const origin = checkoutOrigin();
  const userId = userObjectId(user.id);
  await ensureIndexes();
  const candidateId = new ObjectId();
  let payment: PaymentDocument | null;
  try {
    payment = await payments.findOneAndUpdate(
      { userId, requestId: input.requestId },
      {
        $setOnInsert: {
          _id: candidateId,
          userId,
          userName: user.name,
          requestId: input.requestId,
          providerSessionId: `pending_${candidateId}`,
          amount: input.amount,
          currency: input.currency,
          purpose: input.purpose,
          provider: "stripe",
          status: "pending",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { upsert: true, returnDocument: "after" },
    );
  } catch (error) {
    if (!duplicateKey(error)) throw error;
    payment = await payments.findOne({ userId, requestId: input.requestId });
  }
  if (!payment) throw new FundingError(500, "Could not initialize payment.");
  if (payment.amount !== input.amount || payment.currency !== input.currency || payment.purpose !== input.purpose) {
    throw new FundingError(
      409,
      "This payment request already has different details.",
    );
  }
  const metadata = {
    redlinkFunding: "v1",
    paymentId: payment._id.toString(),
    userId: userId.toString(),
    ...(payment.purpose ? { purpose: payment.purpose } : {}),
  };
  if (payment.status === "succeeded" || payment.status === "refunded") {
    throw new FundingError(
      409,
      "This contribution has already been confirmed.",
    );
  }
  // Stripe retains idempotency keys for a limited time. Never recreate an old
  // request after that window if its original session could not be recovered.
  const hasSession = payment.providerSessionId?.startsWith("cs_");
  if (
    !hasSession &&
    Date.now() - payment.createdAt.getTime() > 23 * 60 * 60 * 1000
  ) {
    throw new FundingError(409, "Please start a new contribution.");
  }
  const session = hasSession
    ? await stripe.checkout.sessions.retrieve(payment.providerSessionId!)
    : await stripe.checkout.sessions.create(
        {
          mode: "payment",
          line_items: [
            {
              price_data: {
                currency: payment.currency,
                unit_amount: payment.amount,
                product_data: { name: "RedLink funding contribution" },
              },
              quantity: 1,
            },
          ],
          metadata,
          payment_intent_data: { metadata },
          success_url: `${origin}/funding/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${origin}/funding?canceled=1`,
        },
        { idempotencyKey: `redlink-funding-${payment._id}` },
      );
  if (!session.url || session.status !== "open") {
    throw new FundingError(
      409,
      "Checkout expired. Please start a new contribution.",
    );
  }
  const intentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;
  await payments.updateOne(
    { _id: payment._id },
    {
      $set: {
        providerSessionId: session.id,
        ...(intentId ? { providerPaymentIntentId: intentId } : {}),
        updatedAt: new Date(),
      },
    },
  );
  return { url: session.url };
}
