import type { Metadata } from "next";
import { container } from "@/composition/container";
import { CallHead } from "@/ui/farmer/call/CallHead";
import { Said } from "@/ui/farmer/call/Said";
import { RegisterFlow, type RegisterChoices } from "@/ui/farmer/register/RegisterFlow";

// Villages and crops come from the database on every request; the page is not indexed (docs/12 §1–3).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SpeakYield: नाम दर्ज कीजिए",
  robots: { index: false, follow: false },
};

/** /app/register: a farmer registers by keypad and taps; the agent's call confirms the number (D48 c). */
export default async function RegisterPage() {
  let choices: RegisterChoices | null = null;
  try {
    const lists = await container.farmerWeb.choices();
    choices = { villages: lists.villages.map((v) => ({ id: v.id, nameHi: v.nameHi })), crops: lists.crops.map((c) => ({ id: c.id, slug: c.slug, nameHi: c.nameHi })) };
  } catch (error) {
    container.logger.error("registration choices unavailable", { error: error instanceof Error ? error.name : "unknown" });
  }

  if (!choices || choices.villages.length === 0 || choices.crops.length === 0) {
    return (
      <div className="farmer" lang="hi">
        <main className="fa-frame">
          <div className="fa-screen fa-call fa-empty">
            <CallHead status="थोड़ी देर बाद" />
            <div className="fa-feed">
              <Said who="agent" testId="message">
                अभी नाम दर्ज नहीं हो पा रहा। थोड़ी देर में फिर खोलिए।
              </Said>
            </div>
            <div className="fa-actions">
              <a className="fa-btn fa-btn-main" href="/app">
                भाव सुनें
              </a>
            </div>
          </div>
        </main>
      </div>
    );
  }
  return <RegisterFlow choices={choices} />;
}
