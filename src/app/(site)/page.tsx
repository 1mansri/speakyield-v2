import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SITE } from "@/ui/landing/content";
import { JsonLd } from "@/ui/landing/JsonLd";
import { Landing, type PageLang } from "@/ui/landing/Landing";
import { homeGraph } from "@/ui/landing/structuredData";
import "@/ui/landing/landing.css";

// The live price is read on every request and streams in after the page.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SpeakYield (बोलकर बेचें): a Hindi voice agent for Bihar's farmers",
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: { title: "SpeakYield (बोलकर बेचें): a Hindi voice agent for Bihar's farmers", description: SITE.description, url: "/" },
};

/** `?lang=en` or the visitor's last choice (cookie); Hindi otherwise (D44). */
async function pageLang(searchParams: Promise<Record<string, string | string[] | undefined>>): Promise<PageLang> {
  const asked = (await searchParams).lang;
  if (asked === "en" || asked === "hi") return asked;
  return (await cookies()).get("sy_lang")?.value === "en" ? "en" : "hi";
}

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const lang = await pageLang(searchParams);
  return (
    <>
      <JsonLd data={homeGraph()} />
      <Landing lang={lang} />
    </>
  );
}
