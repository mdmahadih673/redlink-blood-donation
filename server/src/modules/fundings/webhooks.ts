import { ObjectId } from "mongodb";
import type Stripe from "stripe";
import { fundings, payments } from "./fundings.model.js";
import { FundingError, ensureIndexes, duplicateKey } from "./fundings.service.js";
import { getStripe } from "./stripe.js";

export async function processFundingWebhook(raw: Buffer, signature: string) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new FundingError(503, "Stripe webhook is not configured.");
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, signature, secret);
  } catch {
    throw new FundingError(400, "Invalid Stripe webhook signature.");
  }
  if (
    ![
      "payment_intent.succeeded",
      "payment_intent.payment_failed",
      "payment_intent.canceled",
      "payment_intent.processing",
    ].includes(event.type)
  )
    return;
  const intent = event.data.object as Stripe.PaymentIntent;
  if (intent.metadata?.redlinkFunding !== "v1") return;
  const { paymentId, userId } = intent.metadata;
  if (!ObjectId.isValid(paymentId) || !ObjectId.isValid(userId)) {
    throw new FundingError(400, "Invalid funding metadata.");
  }
  await ensureIndexes();
  const payment = await payments.findOne({
    _id: new ObjectId(paymentId),
    userId: new ObjectId(userId),
  });
  if (
    !payment ||
    payment.provider !== "stripe" ||
    payment.amount !== intent.amount ||
    payment.currency !== intent.currency ||
    (payment.providerPaymentIntentId &&
      payment.providerPaymentIntentId !== intent.id)
  ) {
    throw new FundingError(
      400,
      "Stripe payment does not match the funding request.",
    );
  }
  if (event.type === "payment_intent.succeeded") {
    if (
      intent.status !== "succeeded" ||
      intent.amount_received !== payment.amount
    ) {
      throw new FundingError(400, "Stripe payment amount is not confirmed.");
    }
    const date = new Date(event.created * 1000);
    try {
      await fundings.updateOne(
        { stripePaymentId: intent.id },
        {
          $setOnInsert: {
            userId: payment.userId,
            userName: payment.userName,
            amount: payment.amount,
            currency: payment.currency,
            stripePaymentId: intent.id,
            fundingDate: date,
            createdAt: date,
          },
        },
        { upsert: true },
      );
    } catch (error) {
      if (!duplicateKey(error)) throw error;
    }
    const funding = await fundings.findOne({ stripePaymentId: intent.id });
    if (
      !funding ||
      !funding.userId.equals(payment.userId) ||
      funding.amount !== payment.amount ||
      funding.currency !== payment.currency
    ) {
      throw new FundingError(409, "Funding record does not match the payment.");
    }
    await payments.updateOne(
      { _id: payment._id },
      {
        $set: {
          status: "succeeded",
          fundingId: funding._id,
          providerPaymentIntentId: intent.id,
          updatedAt: new Date(),
        },
      },
    );
    return;
  }
  const status =
    event.type === "payment_intent.payment_failed"
      ? "failed"
      : event.type === "payment_intent.canceled"
        ? "canceled"
        : "processing";
  // A delayed failure or processing event must never undo a confirmed payment.
  await payments.updateOne(
    { _id: payment._id, status: { $nin: ["succeeded", "refunded"] } },
    {
      $set: {
        status,
        providerPaymentIntentId: intent.id,
        updatedAt: new Date(),
      },
    },
  );
}
