import { Router } from "express";
import { usersRouter } from "../modules/users/users.route.js";
import { adminRouter } from "../modules/admin/admin.route.js";

const router = Router();

router.use('/Users', usersRouter);
router.use('/admin', adminRouter);

export default router;