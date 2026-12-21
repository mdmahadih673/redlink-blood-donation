import Stripe from "stripe";
import { FundingError } from "../fundings/fundings.service.js";

let stripe: Stripe | undefined;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new FundingError(503, "Stripe is not configured.");
  return (stripe ??= new Stripe(key));
}
