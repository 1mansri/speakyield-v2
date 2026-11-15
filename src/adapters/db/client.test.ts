import { describe, expect, it } from "vitest";
import { directConnectionString } from "./client";

describe("directConnectionString", () => {
  it("drops -pooler from a Neon pooled host and keeps everything else", () => {
    const pooled = "postgresql://u:p@ep-cool-sky-123-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";
    expect(directConnectionString(pooled)).toBe(
      "postgresql://u:p@ep-cool-sky-123.ap-southeast-1.aws.neon.tech/neondb?sslmode=require",
    );
  });

  it("leaves a direct or local address unchanged", () => {
    const local = "postgresql://u:p@localhost:5432/app";
    expect(directConnectionString(local)).toBe(local);
  });
});
