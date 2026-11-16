import { describe, expect, it } from "vitest";
import { directConnectionString, explicitSslMode } from "./client";

describe("directConnectionString", () => {
  it("drops -pooler from a Neon pooled host and keeps everything else", () => {
    const pooled = "postgresql://u:p@ep-cool-sky-123-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=verify-full";
    expect(directConnectionString(pooled)).toBe(
      "postgresql://u:p@ep-cool-sky-123.ap-southeast-1.aws.neon.tech/neondb?sslmode=verify-full",
    );
  });

  it("states verify-full for Neon's sslmode=require", () => {
    const pooled = "postgresql://u:p@ep-cool-sky-123-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";
    expect(directConnectionString(pooled)).toBe(
      "postgresql://u:p@ep-cool-sky-123.ap-southeast-1.aws.neon.tech/neondb?sslmode=verify-full",
    );
  });

  it("leaves a direct or local address unchanged", () => {
    const local = "postgresql://u:p@localhost:5432/app";
    expect(directConnectionString(local)).toBe(local);
  });
});

describe("explicitSslMode", () => {
  it.each(["prefer", "require", "verify-ca"])("rewrites sslmode=%s to verify-full", (mode) => {
    expect(explicitSslMode(`postgresql://u:p@h.neon.tech/db?sslmode=${mode}&channel_binding=require`)).toBe(
      "postgresql://u:p@h.neon.tech/db?sslmode=verify-full&channel_binding=require",
    );
  });

  it.each([
    "postgresql://u:p@localhost:5432/app",
    "postgresql://u:p@localhost:5432/app?sslmode=disable",
    "postgresql://u:p@h.neon.tech/db?sslmode=verify-full",
  ])("leaves %s unchanged", (url) => {
    expect(explicitSslMode(url)).toBe(url);
  });
});
