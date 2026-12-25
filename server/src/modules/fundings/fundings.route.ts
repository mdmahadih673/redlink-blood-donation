import { Router } from "express";
import { requireAuth, requireVolunteer } from "../../middleware/auth.middleware.js";
import { fundingController } from "./fundings.controller.js";

export const fundingsRouter = Router();
fundingsRouter.get("/stats/total", requireAuth, requireVolunteer, fundingController.totalStats);
fundingsRouter.get("/leaderboard", requireAuth, fundingController.leaderboard);
fundingsRouter.get("/", requireAuth, fundingController.list);
fundingsRouter.get("/mine/:id", requireAuth, fundingController.myDetails);
fundingsRouter.post(
  "/create-checkout-session",
  requireAuth,
  fundingController.create,
);
fundingsRouter.get(
  "/checkout/:sessionId",
  requireAuth,
  fundingController.status,
);
