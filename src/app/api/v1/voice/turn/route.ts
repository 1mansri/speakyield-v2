import type { NextRequest } from "next/server";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { checkUpload } from "../../_lib/audioUpload";
import { apiError, json } from "../../_lib/http";
import { clientTurnId } from "../../_schemas/tapTurn";

/** STT 6 s + speech 5 s + database, with room to spare; well under the platform's limit. */
export const maxDuration = 30;

/** Multipart overhead allowed on top of the clip itself before the body is even read. */
const ENVELOPE_BYTES = 64 * 1024;

/**
 * POST /api/v1/voice/turn (docs/04): multipart `audio` (WebM/Opus or MP4, ≤ 1 MB, ≤ 15 s),
 * `clientMs`, `clientTurnId` → handleVoiceTurn → TurnResponse. Every failure maps to a code the
 * phone turns into the tap path; none is a dead end.
 */
export async function POST(request: NextRequest) {
  const sessionId = request.cookies.get(config.session.cookieName)?.value;
  if (!sessionId) return apiError("SESSION_REQUIRED");

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > config.voiceTurn.maxBytes + ENVELOPE_BYTES) return apiError("AUDIO_TOO_LONG");
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data")) return apiError("BAD_REQUEST");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return apiError("BAD_REQUEST");
  }
  const audio = form.get("audio");
  const turnId = clientTurnId.safeParse(form.get("clientTurnId"));
  if (!(audio instanceof Blob) || !turnId.success) return apiError("BAD_REQUEST");

  const checked = checkUpload(
    { bytes: new Uint8Array(await audio.arrayBuffer()), mime: audio.type, clientMs: Number(form.get("clientMs")) },
    config.voiceTurn,
  );
  if (!checked.ok) return apiError(checked.code);

  try {
    const result = await container.voiceTurn({ sessionId, clientTurnId: turnId.data, clip: checked.clip });
    if (result.status === "no_session") return apiError("SESSION_REQUIRED");
    if (result.status === "stt_unavailable") {
      container.logger.warn("voice turn without speech-to-text", { reason: result.reason });
      return apiError("STT_UNAVAILABLE");
    }
    return json(result.response);
  } catch (error) {
    container.logger.error("voice turn failed", { error: error instanceof Error ? error.name : "unknown" });
    return apiError("SERVICE_UNAVAILABLE");
  }
}
