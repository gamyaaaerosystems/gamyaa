import type { MetadataRoute } from "next";
import { LEARN_PAGES } from "@/content/aeaip";
import { SOLUTIONS } from "@/content/solutions";
import { absoluteUrl, aero, parent, PRIMARY_ORIGIN } from "@/lib/site";
import digitalTwinBanner from "./aerosystems/digital-twin/digital-twin-design.webp";

// Omit lastmod until a verified per-page content revision date is maintained.
type Entry = [href: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]];

/** Main images per page (image sitemap), so the visuals can appear in image search. */
const IMAGES: Record<string, string[]> = {
  [aero("/digital-twin")]: [`${PRIMARY_ORIGIN}${digitalTwinBanner.src}`],
};

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: Entry[] = [
    [parent("/"), 1, "monthly"],
    [aero("/"), 1, "weekly"],
    // AEAIP™ flagship and its knowledge pages
    [aero("/aeaip"), 0.95, "weekly"],
    ...LEARN_PAGES.map((p): Entry => [p.href, p.slug === "glossary" ? 0.6 : 0.8, "monthly"]),
    [aero("/aeaip/demo"), 0.8, "monthly"],
    [aero("/aeaip/strategy"), 0.7, "monthly"],
    [aero("/keynote"), 0.6, "monthly"],
    // Platforms and products
    [aero("/products"), 0.8, "monthly"],
    [aero("/daqip"), 0.9, "weekly"],
    [aero("/aircert-ai"), 0.9, "weekly"],
    [aero("/solutions"), 0.7, "monthly"],
    ...SOLUTIONS.map(
      (s): Entry => [
        aero(`/solutions/${s.slug}`),
        s.slug === "first-article-inspection" ? 0.9 : 0.7,
        "monthly",
      ],
    ),
    [aero("/services"), 0.6, "monthly"],
    [aero("/research"), 0.6, "monthly"],
    [aero("/digital-twin"), 0.8, "monthly"],
    [aero("/about"), 0.6, "monthly"],
    [aero("/careers"), 0.5, "monthly"],
    [aero("/internships"), 0.5, "monthly"],
    [aero("/contact"), 0.6, "yearly"],
    [parent("/ventures"), 0.7, "monthly"],
    [parent("/contact"), 0.4, "yearly"],
    [parent("/privacy"), 0.2, "yearly"],
    [parent("/terms"), 0.2, "yearly"],
  ];
  return entries.map(([href, priority, changeFrequency]) => ({
    url: absoluteUrl(href),
    changeFrequency,
    priority,
    images: IMAGES[href],
  }));
}
