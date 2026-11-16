import type { Metadata } from "next";
import Link from "next/link";
import { FAQ, MAILTO, SITE } from "@/ui/landing/content";
import { JsonLd } from "@/ui/landing/JsonLd";
import { faqGraph } from "@/ui/landing/structuredData";
import { Footer, Header } from "@/ui/landing/Sections";
import { credits } from "@/ui/landing/credits";
import "@/ui/landing/landing.css";

/** /faq (docs/12 §3.2): plain HTML, English and Hindi, no script needed to read it. */
export const metadata: Metadata = {
  title: "SpeakYield FAQ: prices, crops, phone calls and buyers",
  description: "Answers about SpeakYield: what works today, where the mandi prices come from, which crops and markets, and the phone line being built.",
  alternates: { canonical: "/faq" },
  openGraph: { title: "SpeakYield FAQ", url: "/faq" },
};

export default function FaqPage() {
  return (
    <>
      <a className="lp-skip" href="#main">
        Skip to content
      </a>
      <JsonLd data={faqGraph()} />
      <Header current="faq" />
      <main id="main" className="lp-faq">
        <section className="lp-sec lp-wrap" aria-labelledby="faq-title">
          <h1 id="faq-title">{FAQ.title}</h1>
          <p className="lp-lead">{FAQ.lead}</p>
          <p className="lp-faq__jump">
            <a href="#hindi" lang="hi">
              हिंदी में पढ़िए
            </a>
          </p>
          <dl className="lp-qa">
            {FAQ.items.map((i) => (
              <div key={i.q}>
                <dt>{i.q}</dt>
                <dd>{i.a}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="lp-sec lp-wrap lp-faq__hi" id="hindi" lang="hi" aria-labelledby="faq-title-hi">
          <h2 id="faq-title-hi">{FAQ.titleHi}</h2>
          <dl className="lp-qa">
            {FAQ.items.map((i) => (
              <div key={i.qHi}>
                <dt>{i.qHi}</dt>
                <dd>{i.aHi}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="lp-sec lp-wrap lp-faq__end" aria-label="Next steps">
          <div className="lp-acts">
            <a className="lp-btn lp-btn--neel" href="/app">
              Try what works today
            </a>
            <Link className="lp-btn lp-btn--line" href="/">
              Back to the home page
            </Link>
            <a className="lp-btn lp-btn--line" href={MAILTO.contact}>
              Write to {SITE.team}
            </a>
          </div>
        </section>
      </main>
      <Footer credits={credits()} />
    </>
  );
}
