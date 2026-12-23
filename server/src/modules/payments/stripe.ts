import Stripe from "stripe";
import { FundingError } from "../fundings/fundings.service.js";
import { getStripeConfig } from "../../config/env.js";

let stripe: Stripe | undefined;

export function getStripe(): Stripe {
  const key = getStripeConfig().secretKey;
  if (!key) throw new FundingError(503, "Stripe is not configured.");
  return (stripe ??= new Stripe(key));
}
