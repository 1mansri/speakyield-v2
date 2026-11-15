/**
 * Money in hand after transport and fees (docs/04, deck sheet 08):
 *
 *   gross     = modal price per quintal × quantity in quintals
 *   transport = base + max(0, road_km − free_km) × quantity_qtl × rate_per_qtl_km   (0 for a village trader)
 *   fees      = gross × fee_bps / 10000
 *   wastage   = gross × wastage_bps / 10000   (0 unless field-measured)
 *   net       = gross − transport − fees − wastage
 *
 * All money is integer paise; quantity is integer kg. Each part is rounded to the paisa once.
 */

export type MarketKind = "mandi" | "haat" | "fpo" | "village_trader";

export interface TransportRate {
  basePaise: number;
  paisePerQtlKm: number;
  freeKm: number;
}

export interface NetInput {
  modalPaisePerQtl: number;
  quantityKg: number;
  roadKm: number;
  kind: MarketKind;
  feeBps: number;
  transport: TransportRate;
  /** Expected loss in transit; keep 0 until a value is field-measured. */
  wastageBps?: number;
}

export interface NetBreakdown {
  grossPaise: number;
  transportPaise: number;
  feesPaise: number;
  wastagePaise: number;
  netPaise: number;
}

const KG_PER_QUINTAL = 100;

export function netInHand(input: NetInput): NetBreakdown {
  const { modalPaisePerQtl, quantityKg, roadKm, kind, feeBps, transport } = input;
  const wastageBps = input.wastageBps ?? 0;
  if (quantityKg <= 0 || modalPaisePerQtl <= 0) throw new RangeError("quantity and price must be positive");

  const grossPaise = Math.round((modalPaisePerQtl * quantityKg) / KG_PER_QUINTAL);
  const chargeableKm = Math.max(0, roadKm - transport.freeKm);
  const transportPaise =
    kind === "village_trader"
      ? 0
      : Math.round(transport.basePaise + (chargeableKm * quantityKg * transport.paisePerQtlKm) / KG_PER_QUINTAL);
  const feesPaise = Math.round((grossPaise * feeBps) / 10_000);
  const wastagePaise = Math.round((grossPaise * wastageBps) / 10_000);

  return {
    grossPaise,
    transportPaise,
    feesPaise,
    wastagePaise,
    netPaise: grossPaise - transportPaise - feesPaise - wastagePaise,
  };
}
