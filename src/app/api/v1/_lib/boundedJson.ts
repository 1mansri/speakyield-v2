import { readBoundedBody } from "./boundedBody";

/** A JSON POST body read with a byte limit (docs/06): undefined when it is not JSON or too large. */
export async function boundedJson(request: Request, maxBytes: number): Promise<unknown> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) return undefined;
  const read = await readBoundedBody(request.body, maxBytes);
  if (!read.ok) return undefined;
  try {
    return JSON.parse(new TextDecoder().decode(read.bytes)) as unknown;
  } catch {
    return undefined;
  }
}
