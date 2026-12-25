import "dotenv/config";
import pino from "pino";

// Writes one JSON object per line to stdout, which Docker (and so Dozzle) collects.
export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  // Dozzle reads the level by name, but Pino writes a number by default
  formatters: { level: (label) => ({ level: label }) },
  timestamp: pino.stdTimeFunctions.isoTime,
  base: undefined,
});
