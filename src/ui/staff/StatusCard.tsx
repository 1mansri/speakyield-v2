import { Fragment } from "react";
import type { StaffStatus } from "@/core/domain/staff";
import { STAFF_TEXT } from "./content";

/** Where a profile stands, as a sentence, with what was saved (docs/07 B1). */
export function StatusCard({ status, role, details, editHref }: { status: StaffStatus; role: "buyer" | "partner"; details: [string, string][]; editHref: string }) {
  const s = STAFF_TEXT.status;
  const text = status === "pending" ? s.pending : status === "blocked" ? s.blocked : role === "buyer" ? s.approvedBuyer : s.approvedPartner;
  return (
    <section className="card" aria-labelledby="status-title">
      <h2 id="status-title">{text.title}</h2>
      <p>{text.body}</p>
      <dl>
        {details.map(([term, value]) => (
          <Fragment key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>
      {status !== "blocked" ? (
        <p>
          <a className="lnk" href={editHref}>
            {STAFF_TEXT.edit}
          </a>
        </p>
      ) : null}
    </section>
  );
}
