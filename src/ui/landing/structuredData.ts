import { config } from "@/composition/config";
import { FAQ, SITE } from "./content";

/**
 * Structured data (docs/12 §3.3) that matches what the page shows: no rating, review or user count.
 * Rendered as JSON-LD by <JsonLd/>.
 */
const url = config.site.primaryUrl;

export function homeGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${url}/#organization`,
        name: SITE.team,
        url,
        email: SITE.email,
        address: { "@type": "PostalAddress", addressLocality: "Samastipur", addressRegion: "Bihar", addressCountry: "IN" },
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        name: SITE.name,
        alternateName: SITE.nameHi,
        url,
        description: SITE.description,
        inLanguage: "en",
        publisher: { "@id": `${url}/#organization` },
      },
      {
        "@type": "WebApplication",
        "@id": `${url}/app#app`,
        name: `${SITE.name} (${SITE.nameHi})`,
        url: `${url}/app`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any, in a web browser",
        inLanguage: "hi",
        description: "Ask today's mandi price for a crop by voice in Hindi or by tapping its photo, with the market, date and source of every price.",
        offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
        publisher: { "@id": `${url}/#organization` },
      },
    ],
  };
}

export function faqGraph() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: "en",
    mainEntity: FAQ.items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
}
