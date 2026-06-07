import { Router, type IRouter } from "express";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const router: IRouter = Router();

function checkEngineReady(): { ready: boolean; reason?: string } {
  const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
    ? path.resolve(process.cwd(), "../..")
    : process.cwd();

  const vendorScript = path.resolve(
    workspaceRoot,
    "artifacts/api-server/vendor/last30days-skill/skills/last30days/scripts/last30days.py",
  );

  if (!fs.existsSync(vendorScript)) {
    return { ready: false, reason: "Engine script not found at vendor path" };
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
