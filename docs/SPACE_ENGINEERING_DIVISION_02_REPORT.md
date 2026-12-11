# Gamyaa Space Engineering (Division 02): Implementation Report

Date: 11 December 2026 · Scope: the GAMYAA corporate homepage (`/`), its header and mobile navigation, its footer, metadata and structured data. **Nothing committed, pushed or deployed.**

## Confirmations

- **Homepage division order is now** 01 Gamyaa AeroSystems → 02 Gamyaa Space Engineering → 03 UFlight™ → 04 Gamyaa Ventures. EV Society™ Initiatives stays below the divisions.
- **The three platform links open in a new tab** with `target="_blank"` and `rel="noopener noreferrer"`, and each one has screen-reader text that names the destination and says it opens in a new tab. All three returned HTTP 200 when checked:
  - Explore Space Education → `https://aerospace.gamyaa.in/space`
  - Explore CubeTwin → `https://cubetwin.gamyaa.in/`
  - Explore Aerospace → `https://aerospace.gamyaa.in/aerospace`
- **No new dependencies.** The card's visual is an inline SVG line drawing in the same style as the other division cards.
- **Other pages, the AeroSystems site, authentication, business logic and branding are unchanged.** The hero is unchanged.

## 1. Files changed

| File | Change |
|---|---|
| `src/app/(gamyaa)/page.tsx` | Four divisions in the new order; new Space Engineering card with three verticals and its `SpaceGlyph` line drawing; shared card markup (AeroSystems and Ventures now use one `LinkDivisionCard`, numbered 01 and 04; UFlight renumbered 03). Every division title is an `h3` and each vertical an `h4`. Meta description mentions space engineering. Space Engineering JSON-LD added. |
| `src/content/space-engineering.ts` *(new)* | Copy, keywords, verticals and links for the division, in one place |
| `src/content/navigation.ts` | Header and mobile menu: AeroSystems, **Space Engineering**, Ventures, Contact. UFlight™ stays out of the header, as before. |
| `src/components/site/footer.tsx` | Businesses column: Gamyaa AeroSystems, **Gamyaa Space Engineering**, UFlight™ ↗, Gamyaa Ventures (the homepage order) |
| `src/lib/seo.ts` | `spaceEngineeringLd()`: an Organization (`#space-engineering`) with GAMYAA as `parentOrganization`, the three platforms as `subjectOf`, and the keywords as `knowsAbout`. GAMYAA lists it as a `department`. |
| `src/lib/analytics.ts` | `view_space_engineering` event; `space_engineering` added to the allowed `division` values |
| `src/lib/site.ts` | `BRAND.spaceEngineering` (the three platform URLs were already in `EXTERNAL`) |
| `src/app/sitemap.ts` | Homepage `lastmod` set to 2026-12-11 |
| `public/llms.txt` | Space Engineering section with the three platforms |

## 2. Homepage content added

- Label: `02` · `DIVISION`
- Title: **Gamyaa Space Engineering** · Tagline: **Engineering the Next Frontier.**
- Description: "Advancing space education, satellite engineering, physics-driven digital twins, aerospace intelligence and cybersecurity for next-generation space systems."
- Keywords: Space Engineering · Satellite Systems · Digital Twin · Space Education · Aerospace AI · Cybersecurity
- Verticals: Space Education, Satellite Engineering & Digital Twin, Aerospace AI & Cybersecurity, each with its description and CTA as briefed.

Anchor: `/#space-engineering`, used by the header, the mobile menu and the footer. It works from other pages, and the section lands below the sticky header.

## 3. Layout

The card uses the same row as Divisions 01 and 04: text in 7 of 12 columns and the drawing in 5, capped at 22 rem and aligned right (17 rem on phones).

- **Desktop and laptop (≥ 1024 px):** text on the left and the drawing on the right, with the three verticals in a row of three columns divided by rules.
- **Tablet (768–1023 px):** text on the left and the drawing on the right, with the verticals stacked.
- **Mobile (< 768 px):** as on the other cards, the label row comes first, then the visual, then the text and the stacked verticals. There is no horizontal scroll at 390 px.

## 4. Satellite visual

At the owner's request, a line drawing in the visual language of the AeroSystems card (`AeroGlyph`), in place of the 3D render first built. The 3D renderer is in commit `f968c8f` if it is wanted again.

- **Content:** a satellite on its orbit above the Earth's limb and dotted atmosphere. It has a bus, two-panel solar wings with cells, an Earth-facing dish and a TT&C antenna, and it sits along the orbit's tangent. The orbit already flown is solid; the orbit still to fly is dashed, with Evidence Line nodes on it. A dashed downlink runs from the dish to a ground station on the limb. Stars are faint dots.
- **Style:** the same 240 × 120 frame, stroke weights, `--accent` line colour, `--surface` fills and `text-line-strong` secondary lines as the other division drawings. It follows Light, Dark and System through those tokens.
- **Motion:** the flown orbit draws in once with the site's existing `anim-draw` animation, as the AeroSystems trajectory does. There is no loop or script.
- **Accessibility:** the drawing is `aria-hidden` and sits beside the text, never over it.

## 5. Validation

| Check | Result |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm run lint` | Pass |
| `npm run build` | Pass (55 static pages) |
| Tests | No test script exists in `package.json`, so none were run |
| External URLs | All three return 200 |
| Order and numbering | 01–04 as specified, also in the footer and llms.txt |
| Headings | h1 GAMYAA → h2 businesses → h3 per division → h4 per vertical |
| Structured data | GAMYAA Organization (with `department`), Space Engineering Organization, WebSite; all parse |
| Themes | Light, Dark and System (System followed an emulated OS dark-mode change) |
| Viewports | 1440 × 900, 768 × 1024, 390 × 844; no horizontal overflow |
| Navigation | Header link, mobile menu (the menu closes on tap and the section lands below the header), footer link from `/ventures`, header link from `/contact` |
| Console | No errors on the production build |

**Not verified here:** Safari, Firefox and physical iOS and Android devices. The drawing is plain inline SVG, which renders the same in all current browsers.
