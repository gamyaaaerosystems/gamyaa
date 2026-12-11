import type { Metadata } from "next";
import { SPACE_ENGINEERING, SPACE_ENGINEERING_HREF } from "@/content/space-engineering";
import { absoluteUrl, AERO_COMPANY, aeroLegalName, BRAND, CONTACT, DESIGNER, parent, PRIMARY_ORIGIN } from "./site";

type PageMetaInput = {
  /** Full, unique <title>. */
  title: string;
  description: string;
  /** href produced by aero() or parent(). */
  href: string;
  siteName?: string;
  type?: "website" | "article";
  noIndex?: boolean;
  /** True when the route segment has its own opengraph-image file. */
  hasOwnOgImage?: boolean;
};

export function pageMetadata({
  title,
  description,
  href,
  siteName,
  type = "website",
  noIndex = false,
  hasOwnOgImage = false,
}: PageMetaInput): Metadata {
  const url = absoluteUrl(href);
  const isAero = new URL(url).pathname.startsWith("/aerosystems");
  const isAeaip = isAero && /\/aeaip(\/|$)/.test(url);
  // Section-level fallback image. Segments with their own opengraph-image file
  // (AEAIP, DAQIP, AirCert AI, Ventures) override this automatically; AEAIP
  // knowledge pages reuse the AEAIP image.
  const image = {
    url: absoluteUrl(isAeaip ? "/aerosystems/aeaip/opengraph-image" : isAero ? "/aerosystems/opengraph-image" : "/opengraph-image"),
    width: 1200,
    height: 630,
    alt: isAeaip
      ? AEAIP_OG_ALT
      : isAero
        ? AERO_OG_ALT
        : "GAMYAA — Aerospace & Defence Engineering Intelligence. Building the Future.",
  };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: siteName ?? (isAero ? BRAND.aero : BRAND.parent),
      type,
      locale: "en_IN",
      ...(hasOwnOgImage ? {} : { images: [image] }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    robots: noIndex ? { index: false, follow: true } : undefined,
  };
}

/* ------------------------------------------------------------ JSON-LD */

export const AERO_OG_ALT =
  "Gamyaa Aero Systems — Engineering Assurance Intelligence for Defence, Aerospace and Space";
export const AEAIP_OG_ALT =
  "AEAIP™ — Aerospace Engineering Assurance Intelligence Platform. Requirement → Configuration → Evidence → Verification → Readiness.";

/** Company-level category (positioning, not a product name). Use sparingly. */
export const ENGINEERING_ASSURANCE_DEFINITION =
  "Gamyaa Aero Systems builds Engineering Assurance Intelligence for defence, aerospace and space programmes — connecting requirements, configuration, evidence, verification and readiness decisions, with human authority at every approval.";

export const ORG_ID = `${PRIMARY_ORIGIN}/#organization`;
export const AERO_ORG_ID = ORG_ID;
export const WEBSITE_ID = `${PRIMARY_ORIGIN}/#website`;
export const SPACE_ENGINEERING_ID = `${PRIMARY_ORIGIN}/#space-engineering`;

const LOGO = `${PRIMARY_ORIGIN}/brand/gamyaa-logo.png`;

export const HOME_TITLE = "Gamyaa Aero Systems | Aerospace, Defence & Space Engineering";
export const HOME_DESCRIPTION =
  "Gamyaa Aero Systems is a Bengaluru-based aerospace, defence and space engineering company focused on Engineering Assurance Intelligence, Satellite Engineering, Digital Twins, Aerospace AI and Cybersecurity.";

export function homepageLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      aeroOrganizationLd(),
      websiteLd(),
      {
        "@type": "WebPage",
        "@id": `${PRIMARY_ORIGIN}/#webpage`,
        url: `${PRIMARY_ORIGIN}/`,
        name: HOME_TITLE,
        description: HOME_DESCRIPTION,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": ORG_ID },
        inLanguage: "en-IN",
      },
      spaceEngineeringLd(),
    ],
  };
}

/** Gamyaa Space Engineering (homepage Division 02) and the GAMYAA platforms it links to. */
export function spaceEngineeringLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": SPACE_ENGINEERING_ID,
    name: SPACE_ENGINEERING.title,
    url: absoluteUrl(SPACE_ENGINEERING_HREF),
    logo: LOGO,
    slogan: SPACE_ENGINEERING.tagline,
    description: SPACE_ENGINEERING.description,
    parentOrganization: { "@id": ORG_ID },
    knowsAbout: [
      "Space engineering",
      "Satellite systems engineering",
      "Spacecraft subsystem engineering",
      "Digital twins for satellites",
      "Space research",
      "Aerospace artificial intelligence",
      "Aerospace cybersecurity",
    ],
    subjectOf: SPACE_ENGINEERING.verticals.map((v) => ({
      "@type": "WebPage",
      name: v.title,
      description: v.body,
      url: v.href,
    })),
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: BRAND.aero,
    alternateName: [BRAND.parent, "Gamyaa AeroSystems"],
    url: `${PRIMARY_ORIGIN}/`,
    publisher: { "@id": ORG_ID },
    inLanguage: "en-IN",
  };
}

export function aeroOrganizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": AERO_ORG_ID,
    name: BRAND.aero,
    alternateName: [BRAND.parent, "Gamyaa AeroSystems"],
    legalName: BRAND.aeroIncorporated ? aeroLegalName : undefined,
    foundingDate: BRAND.aeroIncorporated ? AERO_COMPANY.incorporatedOn : undefined,
    identifier: BRAND.aeroIncorporated
      ? {
          "@type": "PropertyValue",
          propertyID: "CIN",
          name: "Corporate Identity Number (Ministry of Corporate Affairs, India)",
          value: AERO_COMPANY.cin,
        }
      : undefined,
    url: `${PRIMARY_ORIGIN}/`,
    logo: LOGO,
    description: HOME_DESCRIPTION,
    slogan: "Engineering Assurance Intelligence — Defence · Aerospace · Space",
    department: [{ "@id": SPACE_ENGINEERING_ID }],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Bengaluru",
      addressRegion: "Karnataka",
      addressCountry: "IN",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      email: CONTACT.email,
      telephone: CONTACT.phoneE164,
      areaServed: "IN",
      availableLanguage: ["en"],
    },
    knowsAbout: [
      "Aerospace Engineering",
      "Defence Engineering",
      "Space Engineering",
      "Satellite Engineering",
      "CubeSat Digital Twins",
      "Engineering Assurance Intelligence",
      "Aerospace Artificial Intelligence",
      "Aerospace Cybersecurity",
      "Space Education",
      "Engineering assurance",
      "Spacecraft verification and validation",
      "Engineering review gates",
      "Configuration management",
      "Aerospace cybersecurity assurance",
      "First Article Inspection",
      "AS9102",
      "Aerospace quality management",
      "Defence manufacturing quality",
      "Airworthiness certification engineering",
      "Engineering traceability",
      "Digital twins for aerospace, defence and space",
    ],
    founder: [
      { "@type": "Person", name: "Purushothama Padmanabha" },
      { "@type": "Person", name: "Manjunatha G" },
      { "@type": "Person", name: "Sudarshana Karkala" },
    ],
  };
}

export type Crumb = { name: string; href: string };

export function breadcrumbLd(items: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.href),
    })),
  };
}

export function softwareLd(input: {
  name: string;
  alternateName: string;
  href: string;
  description: string;
  status: string;
  featureList: string[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: input.name,
    alternateName: input.alternateName,
    url: absoluteUrl(input.href),
    description: input.description,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Engineering quality and assurance software",
    operatingSystem: "Web",
    creativeWorkStatus: input.status,
    featureList: input.featureList,
    publisher: { "@id": AERO_ORG_ID },
    creator: { "@id": AERO_ORG_ID },
  };
}

export function faqLd(items: Array<{ q: string; a: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
}

export function serviceLd(items: Array<{ name: string; description: string }>, href: string) {
  return {
    "@context": "https://schema.org",
    "@graph": items.map((s) => ({
      "@type": "Service",
      name: s.name,
      description: s.description,
      provider: { "@id": AERO_ORG_ID },
      areaServed: "IN",
      url: absoluteUrl(href),
    })),
  };
}

export function personLd(people: Array<{ name: string; role: string; linkedin?: string }>) {
  return {
    "@context": "https://schema.org",
    "@graph": people.map((p) => ({
      "@type": "Person",
      name: p.name,
      jobTitle: p.role,
      worksFor: { "@id": AERO_ORG_ID },
      sameAs: p.linkedin ? [p.linkedin] : undefined,
    })),
  };
}

export function techArticleLd(input: {
  headline: string;
  description: string;
  href: string;
  /** ISO dates. Only pass values that are shown on the page. */
  datePublished?: string;
  dateModified?: string;
  /** Topics the article explains (plain names). */
  about?: string[];
  /** Adds the visible design credit as a contributor. */
  withDesigner?: boolean;
  isPartOfHref?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: input.headline,
    description: input.description,
    url: absoluteUrl(input.href),
    mainEntityOfPage: absoluteUrl(input.href),
    author: { "@id": AERO_ORG_ID },
    publisher: { "@id": AERO_ORG_ID },
    contributor: input.withDesigner ? designerLd() : undefined,
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    about: input.about?.map((name) => ({ "@type": "Thing", name })),
    isPartOf: input.isPartOfHref ? { "@type": "WebPage", url: absoluteUrl(input.isPartOfHref) } : undefined,
    inLanguage: "en-IN",
  };
}

/** Matches the visible credit: "Designed by EV.ENGINEER™". */
function designerLd() {
  return {
    "@type": "Organization",
    name: DESIGNER.credential,
    url: DESIGNER.credentialHref,
    description: `Designed by ${DESIGNER.credential}`,
  };
}

/** Plain WebPage for overview pages that are neither articles nor product listings. */
export function webPageLd(input: {
  name: string;
  description: string;
  href: string;
  dateModified?: string;
  about?: string[];
  /** The page's main visible image (absolute URL), for image search and AI answers. */
  image?: { url: string; width: number; height: number; caption: string };
}) {
  const image = input.image
    ? {
        "@type": "ImageObject",
        url: input.image.url,
        contentUrl: input.image.url,
        width: input.image.width,
        height: input.image.height,
        caption: input.image.caption,
      }
    : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.href),
    isPartOf: { "@id": WEBSITE_ID },
    publisher: { "@id": AERO_ORG_ID },
    contributor: designerLd(),
    dateModified: input.dateModified,
    about: input.about?.map((name) => ({ "@type": "Thing", name })),
    primaryImageOfPage: image,
    image,
    inLanguage: "en-IN",
  };
}

/** Glossary page: a DefinedTermSet whose terms are all visible on the page. */
export function definedTermSetLd(input: {
  name: string;
  href: string;
  terms: ReadonlyArray<{ term: string; slug: string; definition: string }>;
}) {
  const url = absoluteUrl(input.href);
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    "@id": `${url}#terms`,
    name: input.name,
    url,
    publisher: { "@id": AERO_ORG_ID },
    hasDefinedTerm: input.terms.map((t) => ({
      "@type": "DefinedTerm",
      name: t.term,
      description: t.definition,
      url: `${url}#${t.slug}`,
      inDefinedTermSet: `${url}#terms`,
    })),
  };
}

export const HOME_HREF = parent("/");
