/** Sends a staff profile to the API and reads the answer (docs/04 Part B). */
export type SendResult = { ok: true } | { ok: false; fields: string[]; code: string | null };

export async function sendProfile(url: string, body: unknown): Promise<SendResult> {
  try {
    const res = await fetch(url, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) return { ok: true };
    const data = (await res.json().catch(() => null)) as { error?: { code?: string; fields?: string[] } } | null;
    return { ok: false, fields: data?.error?.fields ?? [], code: data?.error?.code ?? null };
  } catch {
    return { ok: false, fields: [], code: null };
  }
}
