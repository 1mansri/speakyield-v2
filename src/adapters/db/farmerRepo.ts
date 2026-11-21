import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { StaffStatus } from "@/core/domain/staff";
import type { Caller, CallerDirectory } from "@/core/ports/callerDirectory";
import type { Farmer, FarmerRepo, FarmerWrite } from "@/core/ports/farmerRepo";
import { rowsOf } from "./rows";
import { farmers } from "./schema";
import type { Db } from "./types";

type Row = typeof farmers.$inferSelect;

const toFarmer = (r: Row): Farmer => ({
  id: r.id,
  villageId: r.villageId,
  cropIds: r.cropIds,
  nameSpoken: r.nameSpoken,
  createdVia: r.createdVia === "call" ? "call" : "web",
  verifiedVia: r.verifiedVia === "agent_call" ? "agent_call" : "caller_id",
  createdAt: r.createdAt.toISOString(),
});

/** Farmers by their number's keyed hash (D48 c); one statement per method. */
export class DrizzleFarmerRepo implements FarmerRepo {
  constructor(private readonly db: Db) {}

  async byPhoneHash(phoneHash: string): Promise<Farmer | null> {
    const [row] = await this.db.select().from(farmers).where(eq(farmers.phoneHash, phoneHash));
    return row ? toFarmer(row) : null;
  }

  async upsert(f: FarmerWrite): Promise<Farmer> {
    const [row] = await this.db
      .insert(farmers)
      .values({
        id: f.id,
        phone: f.phone.ciphertext,
        phoneHash: f.phone.hash,
        villageId: f.villageId,
        cropIds: f.cropIds,
        nameSpoken: f.nameSpoken,
        phoneVerified: true,
        createdVia: f.createdVia,
        verifiedVia: f.verifiedVia,
        createdAt: new Date(f.createdAt),
      })
      .onConflictDoUpdate({
        target: farmers.phoneHash,
        set: {
          villageId: sql`excluded.village_id`,
          cropIds: sql`excluded.crop_ids`,
          nameSpoken: sql`coalesce(excluded.name_spoken, ${farmers.nameSpoken})`,
          phoneVerified: true,
          verifiedVia: sql`excluded.verified_via`,
        },
      })
      .returning();
    return toFarmer(row!);
  }
}

const callerRow = z.object({
  kind: z.enum(["farmer", "buyer", "partner"]),
  id: z.string(),
  user_id: z.string().nullable(),
  name: z.string().nullable(),
  status: z.enum(["pending", "approved", "blocked"]).nullable(),
  available: z.boolean().nullable(),
  crop_ids: z.array(z.number()).nullable(),
  village_id: z.number().nullable(),
  created_via: z.string().nullable(),
  verified_via: z.string().nullable(),
  created_at: z.union([z.string(), z.date()]),
});

/** Who holds a number, across the three tables, in one statement (D49 d). */
export class DrizzleCallerDirectory implements CallerDirectory {
  constructor(private readonly db: Db) {}

  async byPhoneHash(phoneHash: string): Promise<Caller> {
    const result = await this.db.execute(sql`
      select 'farmer' as kind, id::text, null::text as user_id, name_spoken as name, null::text as status, null::boolean as available,
             crop_ids::int[] as crop_ids, village_id::int as village_id, created_via, verified_via, created_at
        from farmers where phone_hash = ${phoneHash}
      union all
      select 'buyer', id::text, clerk_user_id, name, status::text, available, crops::int[], null, null, null, created_at
        from buyers where phone_hash = ${phoneHash}
      union all
      select 'partner', id::text, clerk_user_id, name, status::text, null, null, null, null, null, created_at
        from delivery_partners where phone_hash = ${phoneHash}
      limit 1
    `);
    const [raw] = rowsOf(result);
    if (!raw) return { kind: "unknown" };
    const r = callerRow.parse(raw);
    const status = (r.status ?? "pending") as StaffStatus;
    if (r.kind === "buyer") {
      return { kind: "buyer", buyer: { id: r.id, userId: r.user_id ?? "", businessName: r.name ?? "", status, available: r.available ?? false, cropIds: r.crop_ids ?? [] } };
    }
    if (r.kind === "partner") return { kind: "partner", partner: { id: r.id, name: r.name ?? "", status } };
    return {
      kind: "farmer",
      farmer: {
        id: r.id,
        villageId: r.village_id ?? 0,
        cropIds: r.crop_ids ?? [],
        nameSpoken: r.name,
        createdVia: r.created_via === "call" ? "call" : "web",
        verifiedVia: r.verified_via === "agent_call" ? "agent_call" : "caller_id",
        createdAt: new Date(r.created_at).toISOString(),
      },
    };
  }
}
