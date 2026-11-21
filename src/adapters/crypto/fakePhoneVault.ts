import { parseIndianMobile, type IndianMobile } from "@/core/domain/phone";
import type { PhoneVault, SealedPhone } from "@/core/ports/phoneVault";

/** Test fake: reversible and obvious, never secret. Passes the same contract test as AesPhoneVault. */
export class FakePhoneVault implements PhoneVault {
  private count = 0;

  seal(phone: IndianMobile): SealedPhone {
    this.count += 1;
    return { ciphertext: `fake.${this.count}.${[...phone].reverse().join("")}`, hash: this.hash(phone) };
  }

  hash(phone: IndianMobile): string {
    return `hash:${phone.slice(3)}`;
  }

  open(ciphertext: string): IndianMobile {
    const [tag, , reversed] = ciphertext.split(".");
    const phone = tag === "fake" && reversed ? parseIndianMobile([...reversed].reverse().join("")) : null;
    if (!phone) throw new Error("not a sealed phone number");
    return phone;
  }
}
