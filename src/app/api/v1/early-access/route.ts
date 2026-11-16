import { createHash } from "node:crypto";
import { container } from "@/composition/container";
import { boundedJson } from "../_lib/boundedJson";
import { json } from "../_lib/http";
import { earlyAccessBody } from "../_schemas/earlyAccess";

/** The form is small; anything bigger than this is not a person filling it in. */
const MAX_BYTES = 8 * 1024;

/** A one-way key for the sender's address, for the hourly limit; the address itself is not kept. */
function senderKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = forwarded || request.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`early-access:${address}`).digest("hex");
}

/**
 * POST /api/v1/early-access: parse → requestEarlyAccess → { status }. The request is saved, and a
 * background job emails it to the team (D44). Answers 200 { status: "received" },
 * 422 { status: "invalid", fields }, 429 { status: "too_many" }, 400 for a malformed body and
 * 503 { status: "unavailable" } when it could not be saved.
 */
export async function POST(request: Request) {
  const body = earlyAccessBody.safeParse(await boundedJson(request, MAX_BYTES));
  if (!body.success) return json({ status: "bad_request" }, { status: 400 });

  const { website, ...input } = body.data;
  const result = await container.earlyAccess({ ...input, trap: website ?? "", senderKey: senderKey(request) });
  switch (result.kind) {
    case "received":
      return json({ status: "received" });
    case "invalid":
      return json({ status: "invalid", fields: result.fields }, { status: 422 });
    case "too_many":
      return json({ status: "too_many" }, { status: 429 });
    case "unavailable":
      container.logger.warn("early access: could not be saved");
      return json({ status: "unavailable" }, { status: 503 });
  }
}
