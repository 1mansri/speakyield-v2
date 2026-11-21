import { z } from "zod";

/**
 * The only file that reads process.env (CLAUDE.md rule 2).
 *
 * `secretsSchema` must list exactly the names in `.env.example` (a test enforces it).
 * Values are read lazily, at first use, so `next build` and CI run without secrets, and a
 * missing vendor key degrades the feature that needs it instead of crashing the app (docs/01 DoD 4).
 */

const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optional = <T extends z.ZodType>(schema: T) => z.preprocess(blankToUndefined, schema.optional());
const token = z.string().min(8, "looks too short");

const base64Key32 = z.string().refine((v) => {
  try {
    return Buffer.from(v, "base64").length === 32;
  } catch {
    return false;
  }
}, "must be 32 random bytes, base64 (openssl rand -base64 32)");

export const secretsSchema = z.object({
  DATABASE_URL: optional(z.string().regex(/^postgres(ql)?:\/\//, "must be a postgres:// connection string")),
  SARVAM_API_KEY: optional(token),
  ANTHROPIC_API_KEY: optional(token),
  DATA_GOV_API_KEY: optional(token),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: optional(z.string().startsWith("pk_", "must start with pk_")),
  CLERK_SECRET_KEY: optional(z.string().startsWith("sk_", "must start with sk_")),
  BLOB_READ_WRITE_TOKEN: optional(token),
  PHONE_ENCRYPTION_KEY: optional(base64Key32),
  INNGEST_SIGNING_KEY: optional(token),
  GEMINI_API_KEY: optional(token),
  RESEND_API_KEY: optional(z.string().startsWith("re_", "must start with re_")),
  // The Sarvam phone agent (D49, B3): the Voice Agents key for outbound calls, the bearer token
  // Sarvam sends to our tools, and the signing secret of Sarvam's post-call webhook.
  SARVAM_AGENT_API_KEY: optional(token),
  SARVAM_AGENT_TOOL_TOKEN: optional(z.string().min(32, "must be at least 32 random characters (openssl rand -base64 32)")),
  SARVAM_WEBHOOK_SECRET: optional(z.string().startsWith("whsec_", "must start with whsec_ (Sarvam shows it once, when the webhook is created)")),
  // A per-deployment address, not a secret: where Sarvam sends an outbound call's result. Unset on
  // production (the site's primary address is used); set on a preview that is being tested.
  AGENT_WEBHOOK_BASE_URL: optional(z.string().regex(/^https:\/\/[^/\s]+$/, "must be https://host with no path or trailing slash")),
});

/** Variables the host sets itself; read here but not listed in .env.example (docs/06 rule 5). */
const hostSchema = z.object({
  VERCEL: optional(z.string()),
  NODE_ENV: optional(z.enum(["development", "production", "test"])),
});

const envSchema = secretsSchema.extend(hostSchema.shape);
export type Env = z.infer<typeof envSchema>;
export type SecretName = keyof z.infer<typeof secretsSchema>;

export class EnvError extends Error {}

let cached: Env | undefined;

/** Parses the environment once. Error messages name variables, never their values. */
export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  if (source === process.env && cached) return cached;
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new EnvError(`Invalid environment variables (see .env.example): ${problems}`);
  }
  if (source === process.env) cached = parsed.data;
  return parsed.data;
}

/** Returns a variable that the calling feature cannot work without. */
export function requireEnv(name: SecretName, source?: Record<string, string | undefined>): string {
  const value = readEnv(source)[name];
  if (!value) throw new EnvError(`${name} is not set. Add it to .env.local (see .env.example).`);
  return value;
}

/** The standby copy is detected by the absence of Vercel's own variable (docs/02). */
export function isVercel(): boolean {
  return Boolean(readEnv().VERCEL);
}
