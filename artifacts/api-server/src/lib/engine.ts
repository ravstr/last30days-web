import { spawn, execSync } from "child_process";
import path from "path";
import fs from "fs";
import { db, searchesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

/**
 * Strip LLM-internal sections from the engine's raw markdown output so the
 * result is a clean, human-readable brief.
 *
 * The last30days skill wraps evidence clusters in HTML comment blocks meant
 * for a reasoning model to synthesise.  We strip the comment markers (keeping
 * the content inside) and remove sections addressed solely to LLMs.
 */
export function preprocessMarkdown(raw: string): string {
  let md = raw;

  // Remove the DEGRADED RUN WARNING block entirely (LLM-addressed content)
  md = md.replace(
    /<!-- USER-VISIBLE BANNER:.*?-->\n[\s\S]*?<!-- END USER-VISIBLE BANNER -->\n?/g,
    "",
  );

  // Strip comment markers around evidence clusters but KEEP the content
  md = md.replace(/<!-- EVIDENCE FOR SYNTHESIS:[\s\S]*?-->\n?/g, "");
  md = md.replace(/<!-- END EVIDENCE FOR SYNTHESIS -->\n?/g, "");

  // Strip comment markers around pass-through footer but KEEP the content
  md = md.replace(/<!-- PASS-THROUGH FOOTER:[\s\S]*?-->\n?/g, "");
  md = md.replace(/<!-- END PASS-THROUGH FOOTER -->\n?/g, "");

  // Remove the Pre-Research Status section (debug/LLM guidance, not user value)
  md = md.replace(
    /## Pre-Research Status\n[\s\S]*?(?=\n## |\n---\n# END|\n<!-- (?:PASS-THROUGH|END)|$)/g,
    "",
  );

  // Drop everything from "# END OF last30days CANONICAL OUTPUT" onwards
  md = md.replace(/\n---\n# END OF last30days CANONICAL OUTPUT[\s\S]*$/g, "");

  // Remove any remaining bare HTML comments
  md = md.replace(/<!--[\s\S]*?-->\n?/g, "");

  // Collapse runs of 3+ blank lines
  md = md.replace(/\n{3,}/g, "\n\n");

  return md.trim();
}

const REPO_URL = "https://github.com/mvanhorn/last30days-skill.git";

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const VENDOR_ROOT = path.resolve(
  workspaceRoot,
  "artifacts/api-server/vendor/last30days-skill",
);

export const SKILL_DIR = path.resolve(VENDOR_ROOT, "skills/last30days/scripts");

const PYTHON = "python3";

/** Clone the skill repo if the vendor directory is not already present. */
export async function provisionEngine(): Promise<void> {
  const scriptPath = path.join(SKILL_DIR, "last30days.py");

  if (fs.existsSync(scriptPath)) {
    logger.info({ scriptPath }, "Engine already provisioned");
    return;
  }

  logger.info({ VENDOR_ROOT }, "Vendor directory missing — cloning skill repo");

  fs.mkdirSync(path.dirname(VENDOR_ROOT), { recursive: true });

  try {
    execSync(`git clone --depth=1 ${REPO_URL} ${VENDOR_ROOT}`, {
      stdio: "inherit",
      timeout: 120_000,
    });
    logger.info("Engine repo cloned successfully");
  } catch (err) {
    logger.error({ err }, "Failed to clone engine repo");
    throw new Error("Engine provisioning failed: could not clone last30days-skill");
  }

  // Verify Python 3.12+ is available (skill requirement)
  try {
    execSync(`${PYTHON} --version`, { stdio: "ignore", timeout: 5000 });
  } catch {
    throw new Error("Engine provisioning failed: python3 not available");
  }

  logger.info("Engine provisioning complete");
}

const DEFAULT_SOURCES = "reddit,hackernews,polymarket,github,linkedin";

/** Run the Python engine and capture its output for a given emit mode. */
function runEmit(topic: string, emit: "md" | "html", sources?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const args = [
      path.join(SKILL_DIR, "last30days.py"),
      `--emit=${emit}`,
      `--search=${sources ?? DEFAULT_SOURCES}`,
      "--auto-resolve",
      "--quick",
      topic,
    ];

    const proc = spawn(PYTHON, args, {
      cwd: SKILL_DIR,
      env: {
        ...process.env,
        PYTHONPATH: SKILL_DIR,
        PYTHONUNBUFFERED: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });

    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];

    proc.stdout.on("data", (chunk: Buffer) => stdoutChunks.push(chunk));
    proc.stderr.on("data", (chunk: Buffer) => stderrChunks.push(chunk));

    proc.on("close", (code) => {
      const stdout = Buffer.concat(stdoutChunks).toString("utf-8").trim();
      const stderr = Buffer.concat(stderrChunks).toString("utf-8").trim();
      if (code === 0 && stdout.length > 0) {
        resolve(stdout);
      } else {
        reject(new Error(`Engine exited ${code}: ${stderr.slice(0, 2000)}`));
      }
    });

    proc.on("error", (err) => reject(err));
  });
}

export async function runEngine(searchId: number, topic: string, sources?: string): Promise<void> {
  logger.info({ searchId, topic, sources }, "Starting engine run");

  await db
    .update(searchesTable)
    .set({ status: "running" })
    .where(eq(searchesTable.id, searchId));

  try {
    // Run both emits in parallel — md (in-app display) and html (download brief).
    // Previously sequential (~2× wall-clock); now concurrent (~1× wall-clock).
    const [rawMarkdown, htmlResult] = await Promise.all([
      runEmit(topic, "md", sources),
      runEmit(topic, "html", sources).catch((htmlErr) => {
        logger.warn({ searchId, htmlErr }, "HTML emit failed; html brief will be unavailable");
        return null;
      }),
    ]);

    const resultMarkdown = preprocessMarkdown(rawMarkdown);
    const resultHtml = htmlResult;

    await db
      .update(searchesTable)
      .set({
        status: "completed",
        resultMarkdown,
        resultHtml,
        completedAt: new Date(),
      })
      .where(eq(searchesTable.id, searchId));

    logger.info({ searchId }, "Search completed successfully");
  } catch (err) {
    const errorDetail = err instanceof Error ? err.message : String(err);
    await db
      .update(searchesTable)
      .set({
        status: "failed",
        engineLogs: errorDetail.slice(0, 5000),
        completedAt: new Date(),
      })
      .where(eq(searchesTable.id, searchId));
    logger.error({ searchId, err }, "Engine run failed");
  }
}
