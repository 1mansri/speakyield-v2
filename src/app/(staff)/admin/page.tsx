import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { formatIndianMobile } from "@/core/domain/phone";
import { STAFF_TEXT } from "@/ui/staff/content";
import { DecisionButtons } from "@/ui/staff/DecisionButtons";
import { StaffShell } from "@/ui/staff/StaffShell";

const signedUp = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(iso));

/**
 * The team's approvals (docs/07 B1, docs/03 "The admin screen"): buyers and delivery partners
 * waiting for approval, oldest first. Admins only; the use case checks the role, not just this page.
 * English, for the team.
 */
export default async function AdminPage() {
  // Per signed-in person, read at request time: never prerendered at build (CI builds with no database).
  await connection();
  const result = await container.staff.listByStatus("pending");
  if (result.kind === "signed_out") redirect(config.staff.signInPath);
  if (result.kind === "forbidden") {
    return (
      <StaffShell lang="en">
        <h1>Approvals</h1>
        <p className="lead">This page is for the SpeakYield team. Your account does not have the admin role.</p>
      </StaffShell>
    );
  }

  const lists = await container.staff.choices();
  const cropName = new Map(lists.crops.map((c) => [c.id, c.nameEn]));
  const marketName = new Map(lists.markets.map((m) => [m.id, m.nameEn]));
  const villageName = new Map(lists.villages.map((v) => [v.id, v.nameHi]));
  const { buyers, partners } = result.queue;

  return (
    <StaffShell width="wide" lang="en">
      <p>
        <Link className="lnk" href="/admin/calls">
          Agent calls and number checks
        </Link>
      </p>
      <h1>Approvals</h1>
      <p className="lead">Check each person before approving: call the number if anything looks wrong. Nothing they do reaches a farmer until they are approved.</p>
      <div className="queues">
        <section className="queue" aria-labelledby="q-buyers">
          <h2 id="q-buyers">Buyers waiting ({buyers.length})</h2>
          {buyers.length === 0 ? (
            <p>No buyers are waiting.</p>
          ) : (
            <ul className="rows">
              {buyers.map((b) => (
                <li className="row" key={b.id}>
                  <h3>{b.businessName}</h3>
                  <dl>
                    <dt>Town</dt>
                    <dd>{b.town}</dd>
                    <dt>Phone</dt>
                    <dd>{formatIndianMobile(b.phone)}</dd>
                    <dt>Buys</dt>
                    <dd>{b.cropIds.map((id) => cropName.get(id) ?? id).join(", ")}</dd>
                    <dt>Receives at</dt>
                    <dd>{marketName.get(b.receivingMarketId) ?? b.receivingMarketId}</dd>
                    <dt>GSTIN</dt>
                    <dd>{b.gstin ?? "Not given"}</dd>
                    <dt>Signed up</dt>
                    <dd>{signedUp(b.createdAt)}</dd>
                  </dl>
                  <DecisionButtons kind="buyers" id={b.id} name={b.businessName} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="queue" aria-labelledby="q-partners">
          <h2 id="q-partners">Delivery partners waiting ({partners.length})</h2>
          {partners.length === 0 ? (
            <p>No delivery partners are waiting.</p>
          ) : (
            <ul className="rows">
              {partners.map((p) => (
                <li className="row" key={p.id}>
                  <h3>{p.name}</h3>
                  <dl>
                    <dt>Phone</dt>
                    <dd>{formatIndianMobile(p.phone)}</dd>
                    <dt>Vehicle</dt>
                    <dd>{STAFF_TEXT.vehicles[p.vehicle]}</dd>
                    <dt>Carries</dt>
                    <dd>{p.capacityKg} kg</dd>
                    <dt>Villages</dt>
                    <dd lang="hi">{p.serviceVillageIds.map((id) => villageName.get(id) ?? id).join(", ")}</dd>
                    <dt>Signed up</dt>
                    <dd>{signedUp(p.createdAt)}</dd>
                  </dl>
                  <DecisionButtons kind="partners" id={p.id} name={p.name} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </StaffShell>
  );
}
