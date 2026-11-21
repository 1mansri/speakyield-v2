import { sql } from "drizzle-orm";
import { z } from "zod";
import type { ProfileChoiceLists, ProfileChoicesRepo } from "@/core/ports/profileChoicesRepo";
import { rowsOf } from "./rows";
import type { Db } from "./types";

const listsSchema = z.object({
  crops: z.array(z.object({ id: z.number().int(), slug: z.string(), nameHi: z.string(), nameEn: z.string(), unitDisplay: z.enum(["kg", "quintal"]) })),
  markets: z.array(z.object({ id: z.number().int(), nameHi: z.string(), nameEn: z.string(), district: z.string() })),
  villages: z.array(z.object({ id: z.number().int(), slug: z.string(), nameHi: z.string(), district: z.string() })),
});

/** One statement: the three reference lists a staff profile form offers, each in id order. */
export class DrizzleProfileChoicesRepo implements ProfileChoicesRepo {
  constructor(private readonly db: Db) {}

  async lists(): Promise<ProfileChoiceLists> {
    const result = await this.db.execute(sql`
      select
        (select coalesce(json_agg(json_build_object('id', id, 'slug', slug, 'nameHi', name_hi, 'nameEn', name_en, 'unitDisplay', unit_display) order by id), '[]'::json) from crops) as crops,
        (select coalesce(json_agg(json_build_object('id', id, 'nameHi', name_hi, 'nameEn', name_en, 'district', district) order by id), '[]'::json) from markets) as markets,
        (select coalesce(json_agg(json_build_object('id', id, 'slug', slug, 'nameHi', name_hi, 'district', district) order by id), '[]'::json) from villages) as villages
    `);
    return listsSchema.parse(rowsOf(result)[0]);
  }
}
