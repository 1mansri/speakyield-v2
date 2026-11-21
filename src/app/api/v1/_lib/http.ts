import { NextResponse } from "next/server";

/** One error shape for the app API (docs/04). The client maps every code to a tap-path screen. */
export type ErrorCode =
  | "BAD_REQUEST"
  | "SESSION_REQUIRED"
  | "SERVICE_UNAVAILABLE"
  | "AUDIO_TOO_LONG"
  | "STT_UNAVAILABLE"
  // The staff side (buyers, delivery partners, admins; docs/07 B1):
  | "SIGN_IN_REQUIRED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "PHONE_TAKEN"
  | "OTHER_ROLE"
  // Farmer registration on the website (D48 c, B3):
  | "TOO_MANY"
  | "CALL_FAILED";

const MESSAGES_HI: Record<ErrorCode, string> = {
  BAD_REQUEST: "कुछ गड़बड़ हुई. फ़सल की तस्वीर फिर से दबाइए.",
  SESSION_REQUIRED: "ऐप फिर से शुरू हो रहा है. एक बार फिर दबाइए.",
  SERVICE_UNAVAILABLE: "अभी भाव नहीं मिल पा रहा. थोड़ी देर में फिर दबाइए.",
  AUDIO_TOO_LONG: "बात थोड़ी लंबी हो गई. छोटा करके पूछिए, या फ़सल की फ़ोटो दबाइए.",
  STT_UNAVAILABLE: "अभी बोलकर पूछना नहीं चल रहा. फ़सल की फ़ोटो दबाकर भाव सुनिए.",
  SIGN_IN_REQUIRED: "पहले साइन इन कीजिए.",
  FORBIDDEN: "यह काम आपके खाते से नहीं हो सकता.",
  NOT_FOUND: "यह खाता नहीं मिला.",
  PHONE_TAKEN: "यह नंबर किसी और खाते में दर्ज है.",
  OTHER_ROLE: "यह खाता दूसरी भूमिका में दर्ज है.",
  TOO_MANY: "इस नंबर पर अभी बहुत बार कॉल हो चुकी है. थोड़ी देर बाद फिर कोशिश कीजिए.",
  CALL_FAILED: "अभी कॉल नहीं लग पाई. थोड़ी देर बाद फिर कोशिश कीजिए. भाव आप अभी भी सुन सकते हैं.",
};

const STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  SESSION_REQUIRED: 401,
  SERVICE_UNAVAILABLE: 503,
  AUDIO_TOO_LONG: 400,
  STT_UNAVAILABLE: 503,
  SIGN_IN_REQUIRED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  PHONE_TAKEN: 409,
  OTHER_ROLE: 409,
  TOO_MANY: 429,
  CALL_FAILED: 503,
};

const API_HEADERS = { "X-Robots-Tag": "noindex", "Cache-Control": "no-store" };

export function json<T>(body: T, init: { status?: number } = {}): NextResponse<T> {
  return NextResponse.json(body, { status: init.status ?? 200, headers: API_HEADERS });
}

export function apiError(code: ErrorCode) {
  return json({ error: { code, messageHi: MESSAGES_HI[code] } }, { status: STATUS[code] });
}

/** POST bodies must be JSON (docs/06: JSON content-type checks on POST). */
export async function readJson(request: Request): Promise<unknown> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) return undefined;
  return request.json().catch(() => undefined);
}
