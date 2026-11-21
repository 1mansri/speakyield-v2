import { redirect } from "next/navigation";
import { connection } from "next/server";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { formatIndianMobile } from "@/core/domain/phone";
import { AvailabilitySwitch } from "@/ui/staff/AvailabilitySwitch";
import { BuyerForm } from "@/ui/staff/BuyerForm";
import { OffersPanel } from "@/ui/staff/OffersPanel";
import { STAFF_TEXT } from "@/ui/staff/content";
import { StaffShell } from "@/ui/staff/StaffShell";
import { StatusCard } from "@/ui/staff/StatusCard";

const T = STAFF_TEXT.buyer;
const D = STAFF_TEXT.details;

/** The buyer's page (docs/07 B1, B2): the profile form until it is saved, then where it stands; once approved, availability and offers. */
export default async function BuyerPage({ searchParams }: PageProps<"/buyer">) {
  // Per signed-in person, read at request time: never prerendered at build (CI builds with no database).
  await connection();
  const me = await container.staff.myProfile();
  if (me.kind === "signed_out") redirect(config.staff.signInPath);
  if (me.kind === "partner") redirect("/delivery");
  const [{ crops, markets, villages }, query] = await Promise.all([container.staff.choices(), searchParams]);
  const profile = me.kind === "buyer" ? me.profile : null;
  const editing = profile !== null && query.edit === "1" && profile.status !== "blocked";

  if (!profile || editing) {
    return (
      <StaffShell>
        <h1>{T.formTitle}</h1>
        <p className="lead">{T.formLead}</p>
        <BuyerForm
          crops={crops}
          markets={markets}
          editing={editing}
          initial={{
            businessName: profile?.businessName ?? "",
            town: profile?.town ?? "",
            phone: profile ? formatIndianMobile(profile.phone) : "",
            cropIds: profile?.cropIds ?? [],
            receivingMarketId: profile?.receivingMarketId ?? null,
            gstin: profile?.gstin ?? "",
          }}
        />
      </StaffShell>
    );
  }

  const cropNames = crops.filter((c) => profile.cropIds.includes(c.id)).map((c) => c.nameHi);
  const market = markets.find((m) => m.id === profile.receivingMarketId);
  const offers = profile.status === "approved" ? await container.staff.myOffers() : null;
  return (
    <StaffShell>
      <h1>{profile.businessName}</h1>
      <StatusCard
        status={profile.status}
        role="buyer"
        editHref="/buyer?edit=1"
        details={[
          [D.town, profile.town],
          [D.phone, formatIndianMobile(profile.phone)],
          [D.crops, cropNames.join(", ")],
          [D.market, market?.nameHi ?? "-"],
          ...(profile.gstin ? ([["GSTIN", profile.gstin]] as [string, string][]) : []),
        ]}
      />
      {offers?.kind === "listed" ? (
        <>
          <AvailabilitySwitch initial={offers.available} />
          <OffersPanel offers={offers.offers} crops={crops.filter((c) => profile.cropIds.includes(c.id))} villages={villages} />
        </>
      ) : null}
    </StaffShell>
  );
}
