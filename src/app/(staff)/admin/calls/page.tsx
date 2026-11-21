import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { StaffShell } from "@/ui/staff/StaffShell";

export const metadata: Metadata = { title: "Agent calls · SpeakYield", robots: { index: false, follow: false } };

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(iso));

const CHECK_LABEL = { ok: "Numbers match", mismatch: "Number not in a tool reply", not_checked: "Not checked" } as const;

/**
 * The phone agent's calls (D49 c, docs/07 B3 task 5): newest first, each with its tool replies,
 * the transcript and the number check. Any mismatch on a price or an amount pauses the trial until
 * the instructions are fixed. Also the buyers' "not me" reports for offers set by call. Admins
 * only; the use case checks the role. English, for the team.
 */
export default async function AgentCallsPage({ searchParams }: PageProps<"/admin/calls">) {
  // Per signed-in person, read at request time: never prerendered at build (CI builds with no database).
  await connection();
  const raw = (await searchParams).before;
  const before = z.iso.datetime().safeParse(typeof raw === "string" ? raw : undefined);
  const result = await container.agent.listCalls(before.success ? before.data : null);
  if (result.kind === "signed_out") redirect(config.staff.signInPath);
  if (result.kind === "forbidden") {
    return (
      <StaffShell lang="en">
        <h1>Agent calls</h1>
        <p className="lead">This page is for the SpeakYield team. Your account does not have the admin role.</p>
      </StaffShell>
    );
  }
  const { calls, disowned } = result;
  const mismatched = calls.filter((c) => c.numberCheck === "mismatch").length;
  const last = calls.at(-1);

  return (
    <StaffShell width="wide" lang="en">
      <p>
        <Link className="lnk" href="/admin">
          Approvals
        </Link>
      </p>
      <h1>Agent calls</h1>
      <p className="lead">
        Every call to and from the Sarvam agent, with the tool replies it was given. The check compares every number the agent said with the numbers in those replies.
        {mismatched > 0 ? ` ${mismatched} of these calls had a number that was in no tool reply: fix the instructions before the next call.` : ""}
      </p>

      {disowned.length > 0 && (
        <section className="queue" aria-labelledby="q-disowned">
          <h2 id="q-disowned">Offers a buyer said were not them ({disowned.length})</h2>
          <ul className="rows">
            {disowned.map((o) => (
              <li className="row" key={o.id}>
                <h3>{o.buyerName}</h3>
                <dl>
                  <dt>Price</dt>
                  <dd>₹{o.pricePaisePerQtl / 100} a quintal</dd>
                  <dt>Set on call</dt>
                  <dd>
                    <code className="callid">{o.setCallInteractionId}</code>
                  </dd>
                  <dt>Set at</dt>
                  <dd>{when(o.createdAt)}</dd>
                  <dt>Reported</dt>
                  <dd>{when(o.disownedAt)}</dd>
                </dl>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="queue" aria-labelledby="q-calls">
        <h2 id="q-calls">Calls ({calls.length})</h2>
        {calls.length === 0 ? (
          <p>No calls yet. A call appears here when Sarvam&apos;s post-call webhook arrives.</p>
        ) : (
          <ul className="rows calls">
            {calls.map((c) => (
              <li className="row" key={c.id} data-check={c.numberCheck}>
                <h3>
                  {when(c.startedAt)} · {c.direction} · {c.role} · {c.durationS} s
                </h3>
                <p className="check" data-check={c.numberCheck}>
                  {CHECK_LABEL[c.numberCheck]}
                </p>
                {c.mismatches.length > 0 && (
                  <ul className="mismatches">
                    {c.mismatches.map((m, i) => (
                      <li key={i}>
                        <b>{m.value}</b> in “<span lang="hi">{m.line}</span>”
                      </li>
                    ))}
                  </ul>
                )}
                <dl>
                  <dt>Call id</dt>
                  <dd>
                    <code className="callid">{c.interactionId}</code>
                  </dd>
                </dl>
                <details>
                  <summary>Tool replies ({c.tools.length})</summary>
                  <ol className="tools">
                    {c.tools.map((t, i) => (
                      <li key={i}>
                        <b>{t.tool}</b> · {t.ms} ms · {t.reply.ok ? "ok" : `refused (${String(t.reply.data.reason ?? "")})`}
                        <p lang="hi">{t.reply.say}</p>
                        <code className="callid">{JSON.stringify(t.request)}</code>
                      </li>
                    ))}
                  </ol>
                </details>
                <details>
                  <summary>Transcript ({c.transcript.length} turns)</summary>
                  <ol className="transcript" lang="hi">
                    {c.transcript.map((t, i) => (
                      <li key={i} data-role={t.role}>
                        <b>{t.role === "agent" ? "Agent" : "Caller"}:</b> {t.text}
                      </li>
                    ))}
                  </ol>
                </details>
              </li>
            ))}
          </ul>
        )}
        {last && calls.length >= config.agent.callsListLimit && (
          <p>
            <Link className="lnk" href={`/admin/calls?before=${encodeURIComponent(last.startedAt)}`}>
              Older calls
            </Link>
          </p>
        )}
      </section>
    </StaffShell>
  );
}
