import type { Logger } from "@/core/ports/logger";

/** One JSON line per event, which Vercel and Docker logs both keep. */
function line(level: string, message: string, fields?: Record<string, unknown>) {
  return JSON.stringify({ level, message, ...fields, at: new Date().toISOString() });
}

export const consoleLogger: Logger = {
  info: (m, f) => console.log(line("info", m, f)),
  warn: (m, f) => console.warn(line("warn", m, f)),
  error: (m, f) => console.error(line("error", m, f)),
};

export const silentLogger: Logger = { info: () => {}, warn: () => {}, error: () => {} };
