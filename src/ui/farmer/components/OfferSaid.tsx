import type { OfferLine } from "@/core/replies/turnResponse";
import { Said } from "../call/Said";

/**
 * A buyer's live offer, as the buyer's card on the call (D47, D48 e): the buyer's name and
 * "ख़रीदार का भाव" as its label, the price per the crop's unit in large digits, what is left after
 * the buyer's listed deductions, and when it was set and until when it stands (rule 4).
 */
export function OfferSaid({ offer }: { offer: OfferLine }) {
  return (
    <Said who="buyer" label={`${offer.buyerName} · ${offer.sourceLabelHi}`} className="fa-offer" testId="offer">
      <span className="fa-offer-price">
        <span lang="en">₹{offer.priceText}</span> {offer.unitHi}
      </span>
      {offer.deductions.length > 0 && (
        <span className="fa-offer-net">
          कटौती के बाद ₹{offer.netText} {offer.unitHi}
        </span>
      )}
      <span className="fa-offer-when">
        {offer.setAtLabelHi} से, {offer.validUntilLabelHi}
      </span>
    </Said>
  );
}
