import { Router, type IRouter } from "express";
import healthRouter from "./health";
import businessesRouter from "./businesses";
import socialAccountsRouter from "./socialAccounts";
import postsRouter from "./posts";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/businesses", businessesRouter);
router.use("/social-accounts", socialAccountsRouter);
router.use("/posts", postsRouter);
router.use("/dashboard", dashboardRouter);

export default router;
