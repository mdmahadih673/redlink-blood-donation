import type { Request, Response } from "express";
import { createFundingSchema, fundingIdSchema, fundingPageSchema } from "./fundings.model.js";
import { createFundingCheckout, reconcileFundingCheckout } from "../payments/checkout_sessions.js";
import { getPaymentCheckoutStatus } from "../payments/payments.service.js";
import { processFundingWebhook } from "../payments/webhooks.js";
import { FundingError, getFundingLeaderboard, getMyFundingDetails, getTotalFunding, listFundings } from "./fundings.service.js";

function sendError(res: Response, error: unknown) {
  if (error instanceof FundingError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }
  console.error(
    "Funding operation failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  res
    .status(500)
    .json({ message: "Funding operation failed. Please try again." });
}

export const fundingController = {
  async totalStats(_req: Request, res: Response) {
    try {
      res.json({ totalFunding: await getTotalFunding() });
    } catch (error) {
      sendError(res, error);
    }
  },
  async leaderboard(_req: Request, res: Response) {
    try {
      res.json({ leaders: await getFundingLeaderboard() });
    } catch (error) {
      sendError(res, error);
    }
  },
  async list(req: Request, res: Response) {
    const parsed = fundingPageSchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ message: "Invalid pagination parameters." });
      return;
    }
    try {
      if (parsed.data.mine === "true" && !req.user) {
        res.status(401).json({ message: "Authentication required." });
        return;
      }
      res.json(await listFundings(parsed.data.page, parsed.data.limit,
        parsed.data.mine === "true" ? req.user?.id : undefined));
    } catch (error) {
      sendError(res, error);
    }
  },
  async create(req: Request, res: Response) {
    if (!req.user) {
      res.status(401).json({ message: "Authentication required." });
      return;
    }
    const parsed = createFundingSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json({ message: "Invalid funding amount, currency or request ID." });
      return;
    }
    try {
      res.status(200).json(await createFundingCheckout(req.user, parsed.data));
    } catch (error) {
      sendError(res, error);
    }
  },
  async status(req: Request, res: Response) {
    if (!req.user) {
      res.status(401).json({ message: "Authentication required." });
      return;
    }
    const sessionId = String(req.params.sessionId);
    if (!/^cs_[a-zA-Z0-9_]{10,250}$/.test(sessionId)) {
      res.status(400).json({ message: "Invalid checkout session." });
      return;
    }
    try {
      await reconcileFundingCheckout(req.user.id, sessionId);
      res.json(await getPaymentCheckoutStatus(req.user.id, sessionId));
    } catch (error) {
      sendError(res, error);
    }
  },
  async myDetails(req: Request, res: Response) {
    if (!req.user) {
      res.status(401).json({ message: "Authentication required." });
      return;
    }
    const parsed = fundingIdSchema.safeParse({ id: req.params.id });
    if (!parsed.success) {
      res.status(400).json({ message: "Invalid funding ID." });
      return;
    }
    try {
      const details = await getMyFundingDetails(req.user.id, parsed.data.id);
      if (!details) {
        res.status(404).json({ message: "Donation not found." });
        return;
      }
      res.json(details);
    } catch (error) {
      sendError(res, error);
    }
  },
  async webhook(req: Request, res: Response) {
    const signature = req.headers["stripe-signature"];
    if (typeof signature !== "string" || !Buffer.isBuffer(req.body)) {
      res
        .status(400)
        .json({ message: "A signed raw Stripe payload is required." });
      return;
    }
    try {
      await processFundingWebhook(req.body, signature);
      res.json({ received: true });
    } catch (error) {
      sendError(res, error);
    }
  },
};
