/** What the farmer wants, in one of a few shapes (docs/05 §3). Crops are slugs from the database. */
export type Intent =
  | { kind: "ASK_PRICE"; crop?: string }
  | { kind: "WHERE_TO_SELL"; crop?: string; quantityKg?: number }
  | { kind: "SELL"; crop?: string; quantityKg?: number }
  | { kind: "YES" }
  | { kind: "NO" }
  | { kind: "REPEAT" }
  | { kind: "HELP" }
  | { kind: "UNKNOWN" };

export type IntentKind = Intent["kind"];
