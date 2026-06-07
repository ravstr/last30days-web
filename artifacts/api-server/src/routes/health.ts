import { Router, type IRouter } from "express";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { SKILL_DIR } from "../lib/engine";

const router: IRouter = Router();

function checkEngineReady(): { ready: boolean; reason?: string } {
  const scriptPath = path.join(SKILL_DIR, "last30days.py");

  if (!fs.existsSync(scriptPath)) {
    return { ready: false, reason: "Engine script not found at vendor path; startup provisioning may still be in progress" };
  }

  try {
    execSync("python3 --version", { stdio: "ignore", timeout: 3000 });
  } catch {
    return { ready: false, reason: "Python 3 runtime not available" };
  }

  return { ready: true };
}

router.get("/healthz", (_req, res) => {
  const engine = checkEngineReady();
  res.json({
    status: engine.ready ? "ok" : "degraded",
    engineReady: engine.ready,
    ...(engine.reason ? { engineReason: engine.reason } : {}),
  });
});

export default router;
