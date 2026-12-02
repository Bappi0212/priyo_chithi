import type { MetadataRoute } from "next";
import { DEMO_SLUG_LIST } from "@/lib/constants";
import { absoluteUrl } from "@/lib/site";

/** Only the landing page and the public showcase letters: client invitations are private. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    ...DEMO_SLUG_LIST.map((slug) => ({
      url: absoluteUrl(`/${slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
