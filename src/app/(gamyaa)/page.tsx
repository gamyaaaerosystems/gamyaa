import Link from "next/link";
import type { JSX } from "react";
import { LogoMark, LogoWord } from "@/components/brand/logo";
import { ArrowRight, ArrowUpRight } from "@/components/ui/icons";
import { Container, JsonLd, KeywordLine, SmartLink } from "@/components/ui/primitives";
import { RdInitiatives } from "@/components/sections/rd-initiatives";
import { SPACE_ENGINEERING } from "@/content/space-engineering";
import { gaAttrs, type AnalyticsEventName } from "@/lib/analytics";
import { HOME_DESCRIPTION, HOME_TITLE, homepageLd, pageMetadata } from "@/lib/seo";
import { AERO_SUBDOMAIN_ORIGIN, EXTERNAL, parent, PRIMARY_ORIGIN } from "@/lib/site";

const homeMetadata = pageMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  href: parent("/"),
  siteName: "Gamyaa Aero Systems",
});
const logoImage = {
  url: `${PRIMARY_ORIGIN}/brand/gamyaa-logo.png`,
  alt: "Gamyaa Aero Systems official logo",
};

export const metadata = {
  ...homeMetadata,
  // Keep the existing social card and include the official brand asset.
  openGraph: {
    ...homeMetadata.openGraph,
    images: [
      { url: `${PRIMARY_ORIGIN}/opengraph-image`, width: 1200, height: 630, alt: "GAMYAA — Aerospace & Defence Engineering Intelligence. Building the Future." },
      logoImage,
    ],
  },
  twitter: {
    ...homeMetadata.twitter,
    images: [`${PRIMARY_ORIGIN}/opengraph-image`, logoImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large" as const,
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

function AeroGlyph() {
  // Launch → ascent → orbit, above the Earth's limb: the rocket on its trajectory (flown
  // path solid, path still to fly dashed) and the satellite it delivers. The nodes on
  // the path are the Evidence Line motif, in flight.
  return (
    <svg viewBox="0 0 240 120" aria-hidden className="h-auto w-full text-line-strong" fill="none">
      {[[14, 38], [58, 18], [104, 8], [232, 52], [168, 62]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill="currentColor" />
      ))}
      {/* Earth's limb and atmosphere */}
      <path d="M0 112Q120 84 240 112" stroke="currentColor" />
      <path d="M0 104Q120 76 240 104" stroke="currentColor" strokeDasharray="1 4" />
      {/* Launch tower */}
      <path d="M21 112V97M21 101h4M21 105.5h4M18 112h8" stroke="currentColor" />
      {/* Trajectory, split at the rocket (t = 0.35 of one cubic): flown, then still to fly */}
      <path d="M28 106C42.7 83.6 60.8 66.4 80 53.8" stroke="var(--accent)" strokeWidth="1.2" className="anim-draw" style={{ ["--gx-len" as string]: 70 }} />
      <path d="M80 53.8C115.5 30.5 154.4 23.5 181 30" stroke="var(--accent)" strokeWidth="1.2" strokeDasharray="2 3" opacity="0.7" />
      {[[28, 106], [138, 30]].map(([x, y]) => (
        <circle key={`n-${x}`} cx={x} cy={y} r="2.5" fill="var(--surface)" stroke="var(--accent)" />
      ))}
      {/* Rocket, nose along the trajectory's tangent */}
      <g transform="translate(80 53.8) rotate(57)" stroke="var(--accent)" fill="var(--surface)">
        <path d="M-2.4 10.2C-2.4 14 -1 17.5 0 20C1 17.5 2.4 14 2.4 10.2" opacity="0.5" />
        <path d="M-3.5 2.5L-7.5 9V11L-3.5 8.5ZM3.5 2.5L7.5 9V11L3.5 8.5Z" />
        <path d="M0-13C2.6-10.4 3.5-7 3.5-3.5V8.5H-3.5V-3.5C-3.5-7-2.6-10.4 0-13Z" />
        <path d="M-2.4 8.5L-2.9 10.2H2.9L2.4 8.5" />
        <circle cx="0" cy="-3.5" r="1.4" />
      </g>
      {/* Satellite: bus, solar arrays, antenna */}
      <g stroke="var(--accent)">
        <rect x="201" y="25" width="10" height="10" />
        <rect x="181" y="26.5" width="16" height="7" />
        <rect x="215" y="26.5" width="16" height="7" />
        <path d="M197 30h4M211 30h4M186.3 26.5v7M191.7 26.5v7M220.3 26.5v7M225.7 26.5v7M206 25v-5M202 19.5q4 3 8 0" />
      </g>
    </svg>
  );
}

function SpaceGlyph() {
  // A satellite in orbit above the Earth's limb, in the same line art as AeroGlyph: the
  // orbit flown (solid) and still to fly (dashed) with Evidence Line nodes on it, and the
  // downlink carrying the satellite's telemetry to a ground station.
  return (
    <svg viewBox="0 0 240 120" aria-hidden className="h-auto w-full text-line-strong" fill="none">
      {[[14, 26], [40, 12], [92, 8], [200, 12], [226, 72], [66, 74]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill="currentColor" />
      ))}
      {/* Earth's limb and atmosphere */}
      <path d="M0 112Q120 84 240 112" stroke="currentColor" />
      <path d="M0 104Q120 76 240 104" stroke="currentColor" strokeDasharray="1 4" />
      {/* Ground station: dish on a pedestal, facing the satellite */}
      <path d="M145 94Q152.6 95.8 153 88ZM151 93.6V99M147.5 99h7" stroke="currentColor" />
      {/* Downlink */}
      <path d="M114.2 46.5L146.6 87.8" stroke="var(--accent)" strokeDasharray="1.5 3" opacity="0.7" />
      {/* Orbit, split at the satellite (t = 0.5 of one cubic): flown, then still to fly */}
      <path d="M2 74C26 52 68 37 112.5 32" stroke="var(--accent)" strokeWidth="1.2" className="anim-draw" style={{ ["--gx-len" as string]: 122 }} />
      <path d="M112.5 32C157 27 204 32 238 50" stroke="var(--accent)" strokeWidth="1.2" strokeDasharray="2 3" opacity="0.7" />
      {[[49.6, 46.6], [179.2, 32.4]].map(([x, y]) => (
        <circle key={`n-${x}`} cx={x} cy={y} r="2.5" fill="var(--surface)" stroke="var(--accent)" />
      ))}
      {/* Satellite along the orbit's tangent: bus, two-panel solar wings with cells,
          Earth-facing dish and TT&C antenna */}
      <g transform="translate(112.5 32) rotate(-6.4)" stroke="var(--accent)" fill="var(--surface)">
        <path d="M-11 0H-7M7 0H11M-26 0H-24M24 0H26" />
        <rect x="-39" y="-4.5" width="13" height="9" />
        <rect x="-24" y="-4.5" width="13" height="9" />
        <rect x="11" y="-4.5" width="13" height="9" />
        <rect x="26" y="-4.5" width="13" height="9" />
        <path
          d="M-34.7-4.5v9M-30.3-4.5v9M-19.7-4.5v9M-15.3-4.5v9M15.3-4.5v9M19.7-4.5v9M30.3-4.5v9M34.7-4.5v9M-39 0h13M-24 0h13M11 0h13M26 0h13"
          strokeWidth="0.6"
        />
        <rect x="-7" y="-6" width="14" height="12" />
        <path d="M0 6V9.6M-6 13Q0 6.5 6 13ZM0-6V-9.8" />
        <circle cx="0" cy="-11" r="1.2" />
      </g>
    </svg>
  );
}

function VenturesGlyph() {
  return (
    <svg viewBox="0 0 240 120" aria-hidden className="h-auto w-full text-line-strong" fill="none">
      {Array.from({ length: 6 }).map((_, c) =>
        Array.from({ length: 3 }).map((__, r) => (
          <circle key={`${c}-${r}`} cx={30 + c * 36} cy={30 + r * 30} r="2" fill="currentColor" />
        )),
      )}
      <path
        d="M30 90 L66 60 L102 60 L138 30 L174 30 L210 30"
        stroke="var(--accent)"
        strokeWidth="1.2"
        className="anim-draw"
        style={{ ["--gx-len" as string]: 220 }}
      />
      <circle cx="210" cy="30" r="5" stroke="var(--accent)" />
    </svg>
  );
}

function UFlightGlyph() {
  // Health & usage monitoring: sensors on an aircraft (top view) feed one signal; an anomaly
  // in the raw trace is flagged, then condition monitoring → health intelligence → the
  // maintenance decision (filled node), drawn on the Evidence Line.
  return (
    <svg viewBox="0 30 320 100" aria-hidden className="h-auto w-full text-line-strong" fill="none">
      {/* Aircraft: fuselage, wings, tailplanes, engine pods */}
      <g stroke="currentColor">
        <path d="M24 80C24 76.5 27 74.5 32 74.5H104C113 74.5 121 77 126 80C121 83 113 85.5 104 85.5H32C27 85.5 24 83.5 24 80Z" />
        <path d="M64 74.5L50 36H59L86 74.5M64 85.5L50 124H59L86 85.5M32 74.5L26 60H32L42 74.5M32 85.5L26 100H32L42 85.5" />
        <rect x="54" y="49" width="14" height="6" rx="3" />
        <rect x="54" y="105" width="14" height="6" rx="3" />
      </g>
      {/* Sensors feeding one signal */}
      <path d="M63.4 52C96 52 118 66 136 80M63.4 108C96 108 118 94 136 80M114.4 80H136" stroke="currentColor" strokeDasharray="1 2.5" />
      {[[61, 52], [61, 108], [112, 80]].map(([x, y]) => (
        <circle key={`s-${x}-${y}`} cx={x} cy={y} r="2.4" fill="var(--surface)" stroke="var(--accent)" />
      ))}
      {/* Raw usage signal with a flagged anomaly */}
      <path
        d="M136 80h7l3-5 3 8 3-6 3 4 3-2 3-17 3 27 3-12 3 5 3-2h16"
        stroke="var(--accent)"
        strokeWidth="1.2"
        className="anim-draw"
        style={{ ["--gx-len" as string]: 160 }}
      />
      <circle cx="163" cy="76" r="14" stroke="var(--accent)" strokeDasharray="2 3" opacity="0.6" />
      {/* Condition monitoring → health intelligence → maintenance decision */}
      <path d="M195 80C203 73 211 73 218 80S233 87 241 80M247 80H293" stroke="var(--accent)" strokeWidth="1.2" />
      {[192, 244].map((x) => (
        <circle key={`n-${x}`} cx={x} cy="80" r="3" fill="var(--surface)" stroke="var(--accent)" />
      ))}
      <circle cx="297" cy="80" r="8" stroke="var(--accent)" opacity="0.4" />
      <circle cx="297" cy="80" r="3.5" fill="var(--accent)" />
    </svg>
  );
}

/**
 * UFlight™ is shown as Division 03 at the owner's request. It is presented through a
 * strategic partnership / venture relationship: no ownership or subsidiary wording, and
 * it is deliberately absent from the Organization structured data.
 */
const UFLIGHT = {
  n: "03",
  title: "UFlight™",
  subtitle: "Aircraft Health & Usage Monitoring Systems",
  body: "Health and usage intelligence for aircraft and advanced flight systems — connecting condition monitoring, anomaly detection and predictive maintenance.",
  keywords: ["HUMS", "Aircraft Health", "Condition Monitoring", "Predictive Maintenance", "Flight Systems"],
  cta: "Explore UFlight™",
  href: EXTERNAL.uflight,
  secondary: { cta: "Cybersecurity & Digital Twin", href: EXTERNAL.uflightCybersecurity },
};

type LinkDivision = {
  n: string;
  key: "aerosystems" | "ventures";
  title: string;
  subtitle: string;
  body: string;
  keywords: string[];
  cta: string;
  href: string;
  event: AnalyticsEventName;
  Glyph: () => JSX.Element;
};

const AEROSYSTEMS: LinkDivision = {
  n: "01",
  key: "aerosystems",
  title: "Gamyaa Aero Systems",
  subtitle: "Engineering Assurance Intelligence · Defence · Aerospace · Space",
  body: "From engineering requirement to verified evidence and readiness decision: AEAIP™, DAQIP™ and AirCert AI™.",
  keywords: ["AEAIP™", "DAQIP™", "AirCert AI™", "Verification", "Readiness"],
  cta: "Explore Aero Systems",
  // The division's own address (same deployment, same tab), at the owner's request.
  href: AERO_SUBDOMAIN_ORIGIN,
  event: "view_aerosystems",
  Glyph: AeroGlyph,
};

const VENTURES: LinkDivision = {
  n: "04",
  key: "ventures",
  title: "Gamyaa Ventures",
  subtitle: "Strategic Ventures for Aerospace, Defence, Space & Deep Tech",
  body: "Building and backing engineering-led technologies across aerospace, defence, space and advanced manufacturing.",
  keywords: ["Aerospace", "Defence", "Space", "Advanced Manufacturing", "Deep Tech"],
  cta: "Explore Ventures",
  href: parent("/ventures"),
  event: "view_ventures",
  Glyph: VenturesGlyph,
};

/** Second analytics event per Space Engineering platform, matching the site's existing events. */
const SPACE_ALSO: Partial<Record<(typeof SPACE_ENGINEERING.verticals)[number]["key"], AnalyticsEventName>> = {
  satellite_digital_twin: "cubetwin_demo_open",
  aerospace_ai_cybersecurity: "aerospace_cybersecurity_click",
};

const titleClass = "text-2xl font-medium tracking-tight text-ink sm:text-[2rem]";
const subtitleClass = "mt-2 text-[0.9375rem] font-medium text-ink-2";
const bodyClass = "mt-4 max-w-2xl text-[0.9375rem] leading-relaxed text-muted";

/** Anchors of the folded divisions (03, 04): a link to one opens the R&D initiatives panel. */
const RD_ANCHORS = ["uflight", "ventures"] as const;

function DivisionLabel({ n }: { n: string }) {
  return (
    <div className="flex items-center justify-between font-mono text-xs text-subtle">
      <span>{n}</span>
      <span className="uppercase tracking-[0.12em]">Division</span>
    </div>
  );
}

/**
 * Divisions 01 and 04: the whole card is one internal link. Every division uses the same
 * row: label, then text left and visual right from md; on phones the visual sits on top.
 */
function LinkDivisionCard({ d }: { d: LinkDivision }) {
  return (
    <Link
      href={d.href}
      {...gaAttrs(d.event, { cta_label: d.cta, destination: d.href, division: d.key }, "division_card_click")}
      className="card ticks group flex h-full flex-col p-6 transition-colors hover:border-line-strong sm:p-10"
    >
      <DivisionLabel n={d.n} />
      <div className="mt-8 grid gap-8 sm:mt-10 md:grid-cols-12 md:items-center md:gap-10">
        <div className="w-full max-w-[17rem] md:order-last md:col-span-5 md:max-w-[22rem] md:justify-self-end">
          <d.Glyph />
        </div>
        <div className="flex flex-col md:col-span-7">
          <h3 className={titleClass}>{d.title}</h3>
          <p className={subtitleClass}>{d.subtitle}</p>
          <p className={bodyClass}>{d.body}</p>
          <KeywordLine items={d.keywords} className="mt-6" />
          <span className="mt-8 inline-flex min-h-11 items-center gap-2 font-medium text-ink">
            {d.cta}
            <ArrowRight className="transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </Link>
  );
}

/**
 * Division 02. Three destinations (GAMYAA's own space platforms), so the card is not a
 * link; each vertical has its own CTA, opening in a new tab.
 */
function SpaceEngineeringCard() {
  const s = SPACE_ENGINEERING;
  return (
    <div className="card ticks flex h-full flex-col p-6 sm:p-10">
      <DivisionLabel n={s.n} />
      <div className="mt-8 grid gap-8 sm:mt-10 md:grid-cols-12 md:items-center md:gap-10">
        <div className="w-full max-w-[17rem] md:order-last md:col-span-5 md:max-w-[22rem] md:justify-self-end">
          <SpaceGlyph />
        </div>
        <div className="flex flex-col md:col-span-7">
          <h3 className={titleClass}>{s.title}</h3>
          <p className={subtitleClass}>{s.tagline}</p>
          <p className={bodyClass}>{s.description}</p>
          <KeywordLine items={[...s.keywords]} className="mt-6" />
        </div>
      </div>
      <ul className="mt-10 grid divide-y divide-line border-t border-line lg:grid-cols-3 lg:divide-x lg:divide-y-0">
        {s.verticals.map((v) => (
          <li key={v.key} className="flex flex-col py-6 last:pb-0 lg:px-8 lg:pb-0 lg:pt-8 lg:first:pl-0 lg:last:pr-0">
            <h4 className="text-[1.0625rem] font-medium tracking-tight text-ink">{v.title}</h4>
            <p className="mt-2 flex-1 text-[0.9375rem] leading-relaxed text-muted">{v.body}</p>
            <a
              href={v.href}
              target="_blank"
              rel="noopener noreferrer"
              data-ga-label={v.key}
              {...gaAttrs("division_card_click", { cta_label: v.cta, division: "space_engineering" }, SPACE_ALSO[v.key])}
              className="group/cta mt-5 inline-flex min-h-11 items-center gap-2 self-start font-medium text-ink"
            >
              {v.cta}
              <ArrowUpRight className="transition-transform group-hover/cta:-translate-y-0.5 group-hover/cta:translate-x-0.5" />
              <span className="sr-only">: {v.srContext} (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <JsonLd data={homepageLd()} />

      {/* Hero */}
      <section className="relative overflow-hidden" data-ga-section="hero">
        <div aria-hidden className="tech-grid tech-grid-fade absolute inset-0" />
        <Container className="relative flex flex-col items-center pb-16 pt-14 text-center sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-28">
          <LogoMark className="anim-fade-up h-16 w-auto sm:h-20" />
          <h1 className="anim-fade-up mt-8 w-full" style={{ animationDelay: "80ms" }}>
            <span className="sr-only">GAMYAA</span>
            <LogoWord className="mx-auto h-auto w-[min(78vw,34rem)]" />
          </h1>
          <p
            className="anim-fade-up display mt-12 max-w-6xl text-balance text-[1.625rem] text-ink sm:text-4xl lg:text-[2.75rem] xl:text-5xl"
            style={{ animationDelay: "160ms" }}
          >
            <span className="block">Aerospace &amp; Defence Engineering Intelligence.</span>{" "}
            <span className="mt-2 block sm:mt-3">Building the Future.</span>
          </p>
          <p
            className="anim-fade-up lede mt-6 max-w-2xl"
            style={{ animationDelay: "240ms" }}
          >
            Engineering intelligence platforms and strategic ventures for aerospace, defence, space, flight systems and
            advanced manufacturing.
          </p>
        </Container>
      </section>

      {/* Divisions. 01 and 02 are the flagship divisions; 03, 04 and the EV Society initiative
          fold below them behind the "Explore R&D Initiatives" CTA. */}
      <section aria-labelledby="divisions-title" className="pb-14 sm:pb-16" data-ga-section="divisions">
        <Container>
          <h2 id="divisions-title" className="sr-only">
            GAMYAA businesses
          </h2>
          {/* 01 Aero Systems · 02 Space Engineering here, 03 UFlight™ · 04 Ventures in the panel below;
              one full-width row each. The ids are the homepage section anchors (/#space-engineering etc.). */}
          <ul className="grid gap-4 lg:gap-6">
            <li id="aerosystems">
              <LinkDivisionCard d={AEROSYSTEMS} />
            </li>
            <li id={SPACE_ENGINEERING.anchor}>
              <SpaceEngineeringCard />
            </li>
          </ul>
        </Container>
        <RdInitiatives anchors={RD_ANCHORS}>
          <Container>
            <ul className="grid gap-4 pt-8 sm:pt-10 lg:gap-6">
              {/* Division 03: text left, HUMS visual right from md; on phones the visual sits on top.
                  External: opens uflight.in. */}
              <li id="uflight">
                {/* Two destinations, so the card is not itself a link (links cannot nest): the primary
                    CTA stretches over the whole card; the secondary CTA sits above it. */}
                <div className="card ticks group relative flex h-full flex-col p-6 transition-colors hover:border-line-strong has-[[data-card-link]:focus-visible]:outline-2 has-[[data-card-link]:focus-visible]:outline-offset-2 has-[[data-card-link]:focus-visible]:outline-[var(--focus)] sm:p-10">
                  <DivisionLabel n={UFLIGHT.n} />
                  <div className="mt-8 grid gap-8 sm:mt-10 md:grid-cols-12 md:items-center md:gap-10">
                    <div className="w-full max-w-[17rem] md:order-last md:col-span-5 md:max-w-[28rem] md:justify-self-end">
                      <UFlightGlyph />
                    </div>
                    <div className="flex flex-col md:col-span-7">
                      <h3 className={titleClass}>{UFLIGHT.title}</h3>
                      <p className={subtitleClass}>{UFLIGHT.subtitle}</p>
                      <p className={bodyClass}>{UFLIGHT.body}</p>
                      <KeywordLine items={UFLIGHT.keywords} className="mt-6" />
                      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-1">
                        <a
                          href={UFLIGHT.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-card-link
                          data-ga-label="uflight"
                          {...gaAttrs("division_card_click", { cta_label: UFLIGHT.cta, division: "uflight" })}
                          className="group/uflight inline-flex min-h-11 items-center gap-2 font-medium text-ink after:absolute after:inset-0 focus-visible:outline-none"
                        >
                          {UFLIGHT.cta}
                          <ArrowUpRight className="transition-transform group-hover/uflight:-translate-y-0.5 group-hover/uflight:translate-x-0.5" />
                          <span className="sr-only">(opens the UFlight website in a new tab)</span>
                        </a>
                        <a
                          href={UFLIGHT.secondary.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-ga-label="uflight_cybersecurity"
                          {...gaAttrs("division_card_click", { cta_label: UFLIGHT.secondary.cta, division: "uflight" })}
                          className="group/cyber relative z-10 inline-flex min-h-11 items-center gap-2 font-medium text-ink"
                        >
                          {UFLIGHT.secondary.cta}
                          <ArrowUpRight className="transition-transform group-hover/cyber:-translate-y-0.5 group-hover/cyber:translate-x-0.5" />
                          <span className="sr-only">(opens the UFlight cybersecurity and digital twin website in a new tab)</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
              <li id="ventures">
                <LinkDivisionCard d={VENTURES} />
              </li>
            </ul>
          </Container>
          {/* EV Society — secondary ecosystem initiative. Its bottom padding is the divisions
              section's, so the space above the footer is the same open or closed. */}
          <section aria-labelledby="ev-title" className="mt-16 border-t border-line pt-14 sm:mt-24 sm:pt-16" data-ga-section="ev_society">
            <Container className="grid items-end gap-6 md:grid-cols-12">
              <div className="md:col-span-8">
                <p className="eyebrow mb-3">Ecosystem initiative</p>
                <h2 id="ev-title" className="text-xl font-medium tracking-tight text-ink sm:text-2xl">
                  EV Society™ Initiatives
                </h2>
                <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-2">
                  Supporting engineering education, research, innovation and industry collaboration across mobility,
                  aerospace, defence and advanced engineering ecosystems.
                </p>
              </div>
              <div className="md:col-span-4 md:text-right">
                <SmartLink
                  href={EXTERNAL.evSociety}
                  label="Explore EV Society"
                  ga={{ event: "partner_click", params: { partner_name: "EV Society", destination: EXTERNAL.evSociety } }}
                  className="link-arrow"
                >
                  <span>Explore EV Society™</span>
                  <ArrowUpRight className="arrow" />
                </SmartLink>
              </div>
            </Container>
          </section>
        </RdInitiatives>
      </section>
    </>
  );
}
