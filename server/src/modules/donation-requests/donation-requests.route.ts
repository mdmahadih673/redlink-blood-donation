import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import donationRequestsController from "./donation-requests.controller.js";

export const donationRequestsRouter = Router();

donationRequestsRouter.get("/public", donationRequestsController.listPublic);
donationRequestsRouter.use(requireAuth);
donationRequestsRouter.get("/", donationRequestsController.list);
donationRequestsRouter.get("/my-donations", donationRequestsController.listMyDonations);
donationRequestsRouter.post("/", donationRequestsController.create);
donationRequestsRouter.get("/:id", donationRequestsController.getById);
donationRequestsRouter.patch("/:id", donationRequestsController.update);
donationRequestsRouter.patch(
  "/:id/status",
  donationRequestsController.updateStatus,
);
donationRequestsRouter.post("/:id/donate", donationRequestsController.donate);
donationRequestsRouter.delete("/:id", donationRequestsController.remove);
