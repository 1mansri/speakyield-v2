import type { MetadataRoute } from "next";
import { config } from "@/composition/config";

/**
 * docs/12 §2 and §3.6: index / and /faq; keep the farmer app, the buyer and admin screens and the
 * API out. The named AI crawlers get the same rule explicitly, so allowing them is a decision
 * written down, not a default.
 */
const PRIVATE = ["/app", "/buyer", "/admin", "/api/", "/sign-in", "/sign-up"];
const AI_CRAWLERS = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: ["/", "/faq", "/llms.txt"], disallow: PRIVATE },
    ],
    sitemap: `${config.site.primaryUrl}/sitemap.xml`,
    host: config.site.primaryUrl,
  };
}
