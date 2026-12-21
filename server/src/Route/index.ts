import { Router } from "express";
import { usersRouter } from "../modules/users/users.route.js";
import { adminRouter } from "../modules/admin/admin.route.js";
import { donationRequestsRouter } from "../modules/donation-requests/donation-requests.route.js";
import { fundingsRouter } from "../modules/fundings/fundings.route.js";
import { messagesRouter } from "../modules/messages/messages.route.js";

const router = Router();

router.use("/users", usersRouter);
router.use("/admin", adminRouter);
router.use("/donation-requests", donationRequestsRouter);
router.use("/fundings", fundingsRouter);
router.use("/messages", messagesRouter);

export default router;
