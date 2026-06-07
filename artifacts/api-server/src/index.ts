import app from "./app";
import { logger } from "./lib/logger";
import { provisionEngine } from "./lib/engine";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

// Provision engine at startup — clone skill repo if not already present
provisionEngine()
  .then(() => {
    logger.info("Engine ready");
  })
  .catch((err) => {
    logger.warn({ err }, "Engine provisioning failed; searches will be unavailable");
  });

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});
