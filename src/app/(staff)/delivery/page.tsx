import { redirect } from "next/navigation";
import { connection } from "next/server";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { formatIndianMobile } from "@/core/domain/phone";
import { STAFF_TEXT } from "@/ui/staff/content";
import { PartnerForm } from "@/ui/staff/PartnerForm";
import { StaffShell } from "@/ui/staff/StaffShell";
import { StatusCard } from "@/ui/staff/StatusCard";

const T = STAFF_TEXT.partner;
const D = STAFF_TEXT.details;

/** The delivery partner's page (docs/07 B1): the profile form until it is saved, then where it stands. Pickups arrive in B5. */
export default async function DeliveryPage({ searchParams }: PageProps<"/delivery">) {
  // Per signed-in person, read at request time: never prerendered at build (CI builds with no database).
  await connection();
  const me = await container.staff.myProfile();
  if (me.kind === "signed_out") redirect(config.staff.signInPath);
  if (me.kind === "buyer") redirect("/buyer");
  const [{ villages }, query] = await Promise.all([container.staff.choices(), searchParams]);
  const profile = me.kind === "partner" ? me.profile : null;
  const editing = profile !== null && query.edit === "1" && profile.status !== "blocked";

  if (!profile || editing) {
    return (
      <StaffShell>
        <h1>{T.formTitle}</h1>
        <p className="lead">{T.formLead}</p>
        <PartnerForm
          villages={villages}
          editing={editing}
          initial={{
            name: profile?.name ?? "",
            phone: profile ? formatIndianMobile(profile.phone) : "",
            vehicle: profile?.vehicle ?? null,
            capacityKg: profile ? String(profile.capacityKg) : "",
            serviceVillageIds: profile?.serviceVillageIds ?? [],
          }}
        />
      </StaffShell>
    );
  }

  const villageNames = villages.filter((v) => profile.serviceVillageIds.includes(v.id)).map((v) => v.nameHi);
  return (
    <StaffShell>
      <h1>{profile.name}</h1>
      <StatusCard
        status={profile.status}
        role="partner"
        editHref="/delivery?edit=1"
        details={[
          [D.phone, formatIndianMobile(profile.phone)],
          [D.vehicle, STAFF_TEXT.vehicles[profile.vehicle]],
          [D.capacity, `${profile.capacityKg} ${STAFF_TEXT.kg}`],
          [D.villages, villageNames.join(", ")],
        ]}
      />
    </StaffShell>
  );
}
