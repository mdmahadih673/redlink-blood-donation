import { ObjectId } from "mongodb";
import type Stripe from "stripe";
import { fundings } from "../fundings/fundings.model.js";
import { payments, type PaymentDocument } from "./payments.model.js";
import { FundingError } from "../fundings/fundings.service.js";
import { ensureIndexes, duplicateKey } from "./payments.service.js";
import { getStripe } from "./stripe.js";
import { notifyAdminsOfPaymentActivity } from "../admin/admin-notifications.service.js";
import { getStripeConfig } from "../../config/env.js";

async function findPayment(metadata: Stripe.Metadata | null) {
  if (metadata?.redlinkFunding !== "v1") return null;
  const { paymentId, userId } = metadata;
  if (!ObjectId.isValid(paymentId) || !ObjectId.isValid(userId)) {
    throw new FundingError(400, "Invalid funding metadata.");
  }
  await ensureIndexes();
  const payment = await payments.findOne({ _id: new ObjectId(paymentId), userId: new ObjectId(userId) });
  if (!payment || payment.provider !== "stripe") {
    throw new FundingError(400, "Stripe payment does not match the funding request.");
  }
  return payment;
}

async function confirmPayment(payment: PaymentDocument, intentId: string, date: Date) {
  if (payment.status === "refunded") return;
  try {
    await fundings.updateOne(
      { stripePaymentId: intentId },
      { $setOnInsert: {
        userId: payment.userId, userName: payment.userName, amount: payment.amount,
        currency: payment.currency, stripePaymentId: intentId, fundingDate: date, createdAt: date,
        ...(payment.purpose ? { purpose: payment.purpose } : {}),
      } },
      { upsert: true },
    );
  } catch (error) {
    if (!duplicateKey(error)) throw error;
  }
  const funding = await fundings.findOne({ stripePaymentId: intentId });
  if (!funding || !funding.userId.equals(payment.userId) || funding.amount !== payment.amount || funding.currency !== payment.currency) {
    throw new FundingError(409, "Funding record does not match the payment.");
  }
  const result = await payments.updateOne(
    { _id: payment._id, status: { $ne: "refunded" } },
    { $set: { status: "succeeded", fundingId: funding._id, providerPaymentIntentId: intentId, updatedAt: new Date() } },
  );
  if (result.modifiedCount > 0) {
    await notifyAdminsOfPaymentActivity({
      paymentId: payment._id.toString(),
      userName: payment.userName,
      amount: payment.amount,
      currency: payment.currency,
      status: "succeeded",
      createdAt: date,
    });
  }
}

// Called only with a signed webhook session or a session retrieved from Stripe.
export async function applyCheckoutSession(session: Stripe.Checkout.Session, date: Date, failed = false) {
  const payment = await findPayment(session.metadata);
  if (!payment) return;
  const intentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (session.mode !== "payment" || payment.providerSessionId !== session.id ||
    payment.amount !== session.amount_total || payment.currency !== session.currency ||
    (payment.purpose && session.metadata?.purpose !== payment.purpose) ||
    (payment.providerPaymentIntentId && payment.providerPaymentIntentId !== intentId)) {
    throw new FundingError(400, "Stripe checkout does not match the funding request.");
  }
  if (failed) {
    const result = await payments.updateOne(
      { _id: payment._id, status: { $nin: ["succeeded", "refunded"] } },
      { $set: { status: "failed", updatedAt: new Date() } },
    );
    if (result.modifiedCount > 0) {
      await notifyAdminsOfPaymentActivity({
        paymentId: payment._id.toString(),
        userName: payment.userName,
        amount: payment.amount,
        currency: payment.currency,
        status: "failed",
        createdAt: date,
      });
    }
  } else if (session.payment_status === "paid" && session.status === "complete" && intentId) {
    await confirmPayment(payment, intentId, date);
  } else {
    await payments.updateOne(
      { _id: payment._id, status: "pending" },
      { $set: { status: "processing", updatedAt: new Date() } },
    );
  }
}

export async function processFundingWebhook(raw: Buffer, signature: string) {
  const stripe = getStripe();
  const secret = getStripeConfig().webhookSecret;
  if (!secret) throw new FundingError(503, "Stripe webhook is not configured.");
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, signature, secret);
  } catch {
    throw new FundingError(400, "Invalid Stripe webhook signature.");
  }
  if (["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed"].includes(event.type)) {
    await applyCheckoutSession(event.data.object as Stripe.Checkout.Session, new Date(event.created * 1000), event.type === "checkout.session.async_payment_failed");
    return;
  }
  if (!["payment_intent.succeeded", "payment_intent.payment_failed", "payment_intent.canceled", "payment_intent.processing"].includes(event.type)) return;
  const intent = event.data.object as Stripe.PaymentIntent;
  const payment = await findPayment(intent.metadata);
  if (!payment) return;
  if (payment.amount !== intent.amount || payment.currency !== intent.currency ||
    (payment.purpose && intent.metadata?.purpose !== payment.purpose) ||
    (payment.providerPaymentIntentId && payment.providerPaymentIntentId !== intent.id)) {
    throw new FundingError(400, "Stripe payment does not match the funding request.");
  }
  if (event.type === "payment_intent.succeeded") {
    if (intent.status !== "succeeded" || intent.amount_received !== payment.amount) {
      throw new FundingError(400, "Stripe payment amount is not confirmed.");
    }
    await confirmPayment(payment, intent.id, new Date(event.created * 1000));
    return;
  }
  const status = event.type === "payment_intent.payment_failed" ? "failed" : event.type === "payment_intent.canceled" ? "canceled" : "processing";
  const result = await payments.updateOne(
    { _id: payment._id, status: { $nin: status === "processing" ? ["succeeded", "refunded", "failed", "canceled"] : ["succeeded", "refunded"] } },
    { $set: { status, providerPaymentIntentId: intent.id, updatedAt: new Date() } },
  );
  if (result.modifiedCount > 0 && (status === "failed" || status === "canceled")) {
    await notifyAdminsOfPaymentActivity({
      paymentId: payment._id.toString(),
      userName: payment.userName,
      amount: payment.amount,
      currency: payment.currency,
      status,
      createdAt: new Date(event.created * 1000),
    });
  }
}
