import { Router } from "express";
import usersController from "./users.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";

export const usersRouter = Router();

usersRouter.get("/", usersController.allUsers);
usersRouter.get("/me", requireAuth, usersController.getOwnProfile);
usersRouter.patch("/me", requireAuth, usersController.updateOwnProfile);
