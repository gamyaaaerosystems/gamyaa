import { BRAND, EXTERNAL, parent } from "@/lib/site";

/**
 * Gamyaa Space Engineering: homepage Division 02. Its engineering and research verticals
 * live on GAMYAA's own space platforms (aerospace.gamyaa.in, cubetwin.gamyaa.in); this site
 * links to them and has no page of its own for the division, only the homepage section.
 */
export const SPACE_ENGINEERING = {
  n: "02",
  /** Homepage section anchor; also the target of the navigation and footer links. */
  anchor: "space-engineering",
  title: BRAND.spaceEngineering,
  tagline: "Engineering the Next Frontier.",
  description:
    "Advancing space research, satellite engineering, physics-driven digital twins, aerospace intelligence and cybersecurity for next-generation space systems.",
  keywords: ["Space Engineering", "Satellite Systems", "Digital Twin", "Space Research", "Aerospace AI", "Cybersecurity"],
  verticals: [
    {
      key: "space_research",
      title: "Space Research",
      body: "Explore space science, satellite systems, human spaceflight, rocket engineering and next-generation space technologies.",
      cta: "Explore Space Research",
      href: EXTERNAL.gamyaaSpace,
      /** Completes the link text for screen readers. */
      srContext: "the Gamyaa space research platform",
    },
    {
      key: "satellite_digital_twin",
      title: "Satellite Engineering & Digital Twin",
      body: "Physics, mathematics and data-driven digital twins for satellite systems, subsystem engineering, simulation and mission research.",
      cta: "Explore CubeTwin",
      href: EXTERNAL.cubeTwin,
      srContext: "the CubeTwin satellite engineering and digital twin laboratory",
    },
    {
      key: "aerospace_ai_cybersecurity",
      title: "Aerospace AI & Cybersecurity",
      body: "Explore artificial intelligence, cybersecurity, digital twins and intelligent engineering technologies for secure and resilient aerospace systems.",
      cta: "Explore Aerospace",
      href: EXTERNAL.aerospaceCybersecurity,
      srContext: "the Gamyaa aerospace AI and cybersecurity platform",
    },
  ],
} as const;

export const SPACE_ENGINEERING_HREF = parent(`/#${SPACE_ENGINEERING.anchor}`);
