import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import serversRouter from "./servers";
import adminRouter from "./admin";
import packagesRouter from "./packages";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/servers", serversRouter);
router.use("/admin", adminRouter);
router.use("/packages", packagesRouter);
router.use("/stats", statsRouter);

export default router;
