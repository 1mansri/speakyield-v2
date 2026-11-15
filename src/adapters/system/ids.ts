import { randomBytes, randomUUID } from "node:crypto";
import type { IdGenerator } from "@/core/ports/idGenerator";

export const cryptoIds: IdGenerator = {
  secureId: () => randomBytes(16).toString("base64url"),
  uuid: () => randomUUID(),
};
