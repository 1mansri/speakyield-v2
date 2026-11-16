import type { MetadataRoute } from "next";
import { config } from "@/composition/config";

/** Only the indexable pages (docs/12 §2). No lastModified: we do not publish a date we do not track. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${config.site.primaryUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${config.site.primaryUrl}/faq`, changeFrequency: "monthly", priority: 0.7 },
  ];
}
