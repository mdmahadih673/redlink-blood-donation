import { Router } from "express";
import usersController from "./users.controller.js";
import { requireAdmin, requireAuth } from "../../middleware/auth.middleware.js";

export const usersRouter = Router();

usersRouter.get("/search", usersController.searchDonors);
usersRouter.get("/search/:id", usersController.getPublicDonor);
usersRouter.get("/", requireAuth, requireAdmin, usersController.allUsers);
usersRouter.get("/me", requireAuth, usersController.getOwnProfile);
usersRouter.patch("/me", requireAuth, usersController.updateOwnProfile);
