import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readEnv, requireEnv, secretsSchema } from "./env";

const example = readFileSync(path.resolve(import.meta.dirname, "../../.env.example"), "utf8");
const assignments = example
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => line.split("=", 2) as [string, string | undefined]);

describe(".env.example and env.ts", () => {
  it("list exactly the same variable names", () => {
    const inExample = assignments.map(([name]) => name).sort();
    const inSchema = Object.keys(secretsSchema.shape).sort();
    expect(inExample).toEqual(inSchema);
  });

  it(".env.example holds no values", () => {
    for (const [name, value] of assignments) expect(value, name).toBe("");
  });

  it("no NEXT_PUBLIC_ variable other than Clerk's publishable key", () => {
    const pub = Object.keys(secretsSchema.shape).filter((n) => n.startsWith("NEXT_PUBLIC_"));
    expect(pub).toEqual(["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY"]);
  });
});

describe("readEnv", () => {
  it("treats blank values as missing", () => {
    expect(readEnv({ DATABASE_URL: "  " }).DATABASE_URL).toBeUndefined();
  });

  it("rejects a malformed value without echoing it", () => {
    const secretLooking = "not-a-url-but-secret-123";
    expect(() => readEnv({ DATABASE_URL: secretLooking })).toThrowError(/DATABASE_URL/);
    try {
      readEnv({ DATABASE_URL: secretLooking });
    } catch (e) {
      expect(String(e)).not.toContain(secretLooking);
    }
  });

  it("requires the phone key to be 32 bytes of base64", () => {
    expect(() => readEnv({ PHONE_ENCRYPTION_KEY: Buffer.alloc(16).toString("base64") })).toThrow(/PHONE_ENCRYPTION_KEY/);
    expect(readEnv({ PHONE_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64") }).PHONE_ENCRYPTION_KEY).toBeDefined();
  });

  it("requireEnv names the missing variable", () => {
    expect(() => requireEnv("DATA_GOV_API_KEY", {})).toThrow(/DATA_GOV_API_KEY is not set/);
  });
});
