import type { Metadata } from "next";
import Link from "next/link";
import { FAQ, MAILTO, SITE } from "@/ui/landing/content";
import { JsonLd } from "@/ui/landing/JsonLd";
import { faqGraph } from "@/ui/landing/structuredData";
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
    <div className="site">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <JsonLd data={faqGraph()} />
      <header className="site-head">
        <Link className="mark" href="/">
          SpeakYield <small lang="hi">{SITE.nameHi}</small>
        </Link>
        <a className="btn" href="/#early-access">
          Get early access
        </a>
      </header>
      <main id="main">
        <section aria-labelledby="faq-title">
          <h1 id="faq-title">{FAQ.title}</h1>
          <p className="lead">{FAQ.lead}</p>
          <p className="acts">
            <a className="lnk" href="#hindi" lang="hi">
              हिंदी में पढ़िए
            </a>
          </p>
          <dl className="qa">
            {FAQ.items.map((i) => (
              <div key={i.q}>
                <dt>{i.q}</dt>
                <dd>{i.a}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section id="hindi" lang="hi" aria-labelledby="faq-title-hi">
          <h2 id="faq-title-hi">{FAQ.titleHi}</h2>
          <dl className="qa">
            {FAQ.items.map((i) => (
              <div key={i.qHi}>
                <dt>{i.qHi}</dt>
                <dd>{i.aHi}</dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="acts">
          <a className="btn" href="/app">
            Open the web app
          </a>
          <Link className="lnk" href="/">
            Back to the home page
          </Link>
          <a className="lnk" href={MAILTO.contact}>
            {SITE.email}
          </a>
        </div>
      </main>
      <footer className="site-foot">
        <span>SpeakYield, Samastipur, Bihar</span>
        <span>{SITE.email}</span>
      </footer>
    </div>
  );
}
