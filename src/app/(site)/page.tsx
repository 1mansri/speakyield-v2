import type { Metadata } from "next";
import { Suspense } from "react";
import { CROP_PHOTO_CREDITS } from "@/ui/content/credits";
import { ArtDefs } from "@/ui/farmer/art/parts";
import { SITE } from "@/ui/landing/content";
import { AskScreenLive, LivePriceNow } from "@/ui/landing/LiveProof";
import { Road } from "@/ui/landing/Road";
import { Buyers, Call, Footer, Header, Hero, Problem, Roadmap, Team, Today, WhyCall } from "@/ui/landing/Sections";
import { LIVE } from "@/ui/landing/content";
import "../(farmer)/app/farmer.css";
import "@/ui/landing/landing.css";

// The live price and the crop tiles are read on every request and stream in after the page.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SpeakYield: a Hindi voice agent for Bihar's farmers",
  description: SITE.description,
};

function credits(): string {
  const people = [...new Set(Object.values(CROP_PHOTO_CREDITS).map((c) => `${c.author} (${c.licence})`))].join(", ");
  return `Crop photographs in the app screens, from Wikimedia Commons: ${people}. All drawings are original, by ${SITE.team}.`;
}

export default function Home() {
  return (
    <>
      <a className="lp-skip" href="#main">
        Skip to content
      </a>
      <ArtDefs />
      <Header />
      <main id="main">
        <Hero />
        <Road />
        <Problem />
        <Call />
        <Today
          screen={
            <Suspense fallback={<div className="lp-phone lp-phone--wait" />}>
              <AskScreenLive />
            </Suspense>
          }
        />
        <section className="lp-sec lp-livesec" id="live" aria-labelledby="live-title">
          <div className="lp-strip" />
          <div className="lp-wrap">
            <h2 id="live-title">{LIVE.title}</h2>
            <Suspense fallback={<div className="lp-live" aria-busy="true"><div className="lp-phone lp-phone--wait" /></div>}>
              <LivePriceNow />
            </Suspense>
          </div>
          <div className="lp-strip" />
        </section>
        <WhyCall />
        <Buyers />
        <Roadmap />
        <Team />
      </main>
      <Footer credits={credits()} />
    </>
  );
}
