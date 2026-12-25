import crypto from "crypto";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { pinoHttp } from "pino-http";
import { logger } from "./logger";

// Logs one line per finished request: 5xx as error, 4xx as warn, the rest as info
export const requestLogger = pinoHttp({
  logger,
  genReqId: () => crypto.randomUUID(),
  autoLogging: { ignore: (req) => req.url === "/api/health" },
  customLogLevel: (_req, res, err) => {
    if (res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    return err ? "error" : "info";
  },
  customSuccessMessage: (req, res) => `${req.method} ${pathOf(req)} ${res.statusCode}`,
  customErrorMessage: (req, res) => `${req.method} ${pathOf(req)} ${res.statusCode}`,
  // Leave out headers and query strings: they hold session cookies and OAuth codes
  serializers: {
    req: (req) => ({ id: req.id, method: req.method, url: withoutQuery(req.url) }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
});

function withoutQuery(url: string | undefined): string {
  return (url ?? "").split("?")[0];
}

// Express shortens req.url inside mounted handlers, so prefer originalUrl
function pathOf(req: { url?: string; originalUrl?: string }): string {
  return withoutQuery(req.originalUrl ?? req.url);
}

// Express 4 ignores rejected promises from async handlers, which would crash the
// process. This passes them to the error handler instead.
export function asyncHandler(
  handler: RequestHandler<Record<string, string>>
): RequestHandler<Record<string, string>> {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}

// Must be registered after all routes
export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  // requestLogger includes this error in the request's log line
  res.err = err instanceof Error ? err : new Error(String(err));
  // express.json() attaches the raw request body to parse errors; keep it out of the logs
  if (err?.type === "entity.parse.failed") delete err.body;
  if (res.headersSent) return next(err);

  // Errors from middleware such as express.json() carry their own 4xx status
  const status = err?.status >= 400 && err?.status < 500 ? err.status : 500;
  res.status(status).json({ error: status === 500 ? "Internal server error" : "Invalid request" });
};
