import { redirect } from "next/navigation";
import { connection } from "next/server";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { STAFF_TEXT } from "@/ui/staff/content";
import { StaffShell } from "@/ui/staff/StaffShell";

const T = STAFF_TEXT.join;

/** After signing in or up: to the person's role page, or the choice of role (docs/07 B1). */
export default async function JoinPage() {
  // Per signed-in person, read at request time: never prerendered at build (CI builds with no database).
  await connection();
  const me = await container.staff.myProfile();
  if (me.kind === "signed_out") redirect(config.staff.signInPath);
  if (me.kind === "buyer") redirect("/buyer");
  if (me.kind === "partner") redirect("/delivery");
  return (
    <StaffShell>
      <h1>{T.title}</h1>
      <p className="lead">{T.lead}</p>
      <div className="roles">
        <a className="role" href="/buyer">
          <strong>{T.buyer.title}</strong>
          <span>{T.buyer.body}</span>
        </a>
        <a className="role" href="/delivery">
          <strong>{T.partner.title}</strong>
          <span>{T.partner.body}</span>
        </a>
      </div>
      {me.isAdmin ? (
        <p className="lead" lang="en">
          <a className="lnk" href="/admin">
            Open approvals
          </a>
        </p>
      ) : null}
    </StaffShell>
  );
}
