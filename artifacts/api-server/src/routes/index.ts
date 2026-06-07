import { Router, type IRouter } from "express";
import healthRouter from "./health";
import searchesRouter from "./searches";

const router: IRouter = Router();

router.use(healthRouter);
router.use(searchesRouter);

export default router;
