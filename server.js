import path from "node:path";
import url from "node:url";
import { logger } from "@navikt/pino-logger";
import { createRequestHandler } from "@react-router/express";
import compression from "compression";
import express from "express";

process.env.NODE_ENV = process.env.NODE_ENV ?? "production";

const buildPath = path.resolve(process.argv[2] ?? "./build/server/index.js");
const build = await import(url.pathToFileURL(buildPath).href);
const port = Number(process.env.PORT ?? 3000);

const app = express();

app.disable("x-powered-by");

app.use(compression());
// Hashede assets serveres fra CDN (se base i vite.config.ts), kun public/ (f.eks. favicon) serveres her
app.use(express.static("public", { maxAge: "1h" }));
app.use(accessLog);
app.all("/{*splat}", createRequestHandler({ build, mode: process.env.NODE_ENV }));

const server = app.listen(port, () => logger.info(`Server startet på port ${port}`));

["SIGTERM", "SIGINT"].forEach((signal) => {
  process.once(signal, () => server.close());
});

const erHelsesjekk = (requestPath) => /\/api\/internal\/(isalive|isready)$/.test(requestPath);

function accessLog(req, res, next) {
  if (erHelsesjekk(req.path)) return next();
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info(
        { method: req.method, path: req.path, status: res.statusCode, durationMs: Math.round(durationMs) },
        "Request",
    );
  });
  next();
}
