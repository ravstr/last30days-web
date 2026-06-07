import { Router, type IRouter } from "express";
import healthRouter from "./health";
import searchesRouter from "./searches";

const router: IRouter = Router();

// Root health ping — needed so the deployment platform's /api healthcheck returns 200
router.get("/", (_req, res) => {
  res.json({ ok: true });
});

router.use(healthRouter);
router.use(searchesRouter);

export default router;
