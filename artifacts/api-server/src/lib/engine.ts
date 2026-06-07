import { spawn } from "child_process";
import path from "path";
import { db, searchesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";
import { buildHtmlBrief } from "./brief";

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const SKILL_DIR = path.resolve(
  workspaceRoot,
  "artifacts/api-server/vendor/last30days-skill/skills/last30days/scripts",
);

const PYTHON = "python3";

export async function runEngine(searchId: number, topic: string): Promise<void> {
  logger.info({ searchId, topic }, "Starting engine run");

  await db
    .update(searchesTable)
    .set({ status: "running" })
    .where(eq(searchesTable.id, searchId));

  const args = [
    path.join(SKILL_DIR, "last30days.py"),
    "--emit=md",
    "--search=reddit,hackernews,polymarket,github",
    "--quick",
    topic,
  ];

  return new Promise((resolve) => {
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

    proc.stdout.on("data", (chunk: Buffer) => {
      stdoutChunks.push(chunk);
    });

    proc.stderr.on("data", (chunk: Buffer) => {
      stderrChunks.push(chunk);
    });

    proc.on("close", async (code) => {
      const stdout = Buffer.concat(stdoutChunks).toString("utf-8").trim();
      const stderr = Buffer.concat(stderrChunks).toString("utf-8").trim();

      logger.info({ searchId, code, stdoutLen: stdout.length }, "Engine process exited");

      if (code === 0 && stdout.length > 0) {
        const resultHtml = buildHtmlBrief(topic, stdout);
        await db
          .update(searchesTable)
          .set({
            status: "completed",
            resultMarkdown: stdout,
            resultHtml,
            engineLogs: stderr.slice(0, 10000),
            completedAt: new Date(),
          })
          .where(eq(searchesTable.id, searchId));
        logger.info({ searchId }, "Search completed successfully");
      } else {
        const errorDetail = stderr.slice(0, 5000) || `Exit code: ${code}`;
        await db
          .update(searchesTable)
          .set({
            status: "failed",
            engineLogs: errorDetail,
            completedAt: new Date(),
          })
          .where(eq(searchesTable.id, searchId));
        logger.error({ searchId, code, stderr: errorDetail }, "Engine run failed");
      }

      resolve();
    });

    proc.on("error", async (err) => {
      logger.error({ searchId, err }, "Failed to spawn engine process");
      await db
        .update(searchesTable)
        .set({
          status: "failed",
          engineLogs: err.message,
          completedAt: new Date(),
        })
        .where(eq(searchesTable.id, searchId));
      resolve();
    });
  });
}
