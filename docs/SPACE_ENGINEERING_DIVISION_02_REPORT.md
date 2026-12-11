# Gamyaa Space Engineering (Division 02): Implementation Report

Date: 11 December 2026 · Scope: the GAMYAA corporate homepage (`/`), its header and mobile navigation, its footer, metadata and structured data. **Nothing committed, pushed or deployed.**

## Confirmations

- **Homepage division order is now** 01 Gamyaa AeroSystems → 02 Gamyaa Space Engineering → 03 UFlight™ → 04 Gamyaa Ventures. EV Society™ Initiatives stays below the divisions.
- **The three platform links open in a new tab** with `target="_blank"` and `rel="noopener noreferrer"`, and each one has screen-reader text that names the destination and says it opens in a new tab. All three returned HTTP 200 when checked:
  - Explore Space Education → `https://aerospace.gamyaa.in/space`
  - Explore CubeTwin → `https://cubetwin.gamyaa.in/`
  - Explore Aerospace → `https://aerospace.gamyaa.in/aerospace`
- **No new dependencies.** The satellite is a small WebGL2 renderer written for this card (about 8 KB gzipped, loaded only when the card nears the viewport), with a server-rendered SVG still as the fallback.
- **Other pages, the AeroSystems site, authentication, business logic and branding are unchanged.** The hero is unchanged.

## 1. Files changed

| File | Change |
|---|---|
| `src/app/(gamyaa)/page.tsx` | Four divisions in the new order; new Space Engineering card with three verticals; shared card markup (AeroSystems and Ventures now use one `LinkDivisionCard`, numbered 01 and 04; UFlight renumbered 03). Every division title is an `h3` and each vertical an `h4`. Meta description mentions space engineering. Space Engineering JSON-LD added. |
| `src/content/space-engineering.ts` *(new)* | Copy, keywords, verticals and links for the division, in one place |
| `src/components/space/*` *(new)* | `space-visual.tsx` (orbit line-art backdrop), `satellite-stage.tsx` (lazy loading and crossfade), `satellite-model.ts` (geometry and camera shared by both renderers), `satellite-gl.ts` (WebGL2 renderer), `satellite-still.tsx` (SVG still) |
| `src/content/navigation.ts` | Header and mobile menu: AeroSystems, **Space Engineering**, Ventures, Contact. UFlight™ stays out of the header, as before. |
| `src/components/site/footer.tsx` | Businesses column: Gamyaa AeroSystems, **Gamyaa Space Engineering**, UFlight™ ↗, Gamyaa Ventures (the homepage order) |
| `src/lib/seo.ts` | `spaceEngineeringLd()`: an Organization (`#space-engineering`) with GAMYAA as `parentOrganization`, the three platforms as `subjectOf`, and the keywords as `knowsAbout`. GAMYAA lists it as a `department`. |
| `src/lib/analytics.ts` | `view_space_engineering` event; `space_engineering` added to the allowed `division` values |
| `src/lib/site.ts` | `BRAND.spaceEngineering` (the three platform URLs were already in `EXTERNAL`) |
| `src/app/globals.css` | `--gx-scene` variable (light or dark), which the renderer uses to pick its lighting for the current theme |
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

- **Desktop and laptop (≥ 1024 px):** text on the left half and the satellite on the right half, with the three verticals in a row of three columns divided by rules.
- **Tablet (768–1023 px):** text on the left and the satellite on the right, with the verticals stacked.
- **Mobile (< 768 px):** as on the other cards, the label row comes first, then the visual, then the text and the stacked verticals. There is no horizontal scroll at 390 px.

## 4. Satellite visual

A three-axis-stabilised communications satellite: aluminium bus with gold and silver multi-layer insulation, mirror-tile radiators on the ±X faces, two-panel solar wings with individual cells, busbars and frames on carbon yokes, a high-gain dish with feed and subreflector, star trackers, a TT&C antenna, an Earth-deck instrument and thrusters. Behind it are a faint Earth limb, atmosphere and orbit track drawn as line art.

- **Motion:** a slow yaw sweep (56 s), with gentle pitch and roll on other periods so the motion never visibly repeats. Time-based stepping capped at 60 fps. No flicker: specular anti-aliasing, MSAA, dithering, and a sun direction chosen so the panel glint is a soft sheen rather than a white-out.
- **Lighting:** physically based (GGX) with tone mapping. The dark theme uses sunlight, a cool rim light and blue earthshine; the light theme uses a neutral studio. The renderer follows Light, Dark and System, including a live change of the operating-system setting.
- **Fallback:** a server-rendered SVG still of the same model and camera pose. It paints first. The WebGL render fades in over it (900 ms), and the still then fades out beneath it. The still remains on its own when WebGL2 is unavailable or software-rendered, when Save-Data is on, when the renderer fails, or when the WebGL context is lost.
- **Performance and lifecycle:**
  - The renderer is loaded only when the card is within 320 px of the viewport.
  - It draws only while on screen and the tab is visible. Measured: 0 frames per second once scrolled away.
  - The device pixel ratio is capped at 2.
  - Reduced motion and low-end devices (≤ 2 cores or ≤ 2 GB memory) get one still frame. Measured: 1 frame for the fade-in, then none.
  - A watchdog stops the animation if the device averages over 50 ms per frame. It measures again on the next two visits to the section, so a slow page load does not stop the animation for the whole visit.
  - Unmounting frees GPU memory and removes the canvas, which matters because Next 16 keeps left routes mounted.
- **Accessibility:** the visual is `aria-hidden` and `pointer-events: none`, and it never overlaps text or CTAs. All content works with animation off.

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

**Not verified here:** real frame rate. The browser used for testing ran as a background page, which throttles animation frames, so smoothness was judged visually in development rather than measured. Safari, Firefox and physical iOS and Android devices were not tested. The code uses only WebGL2 and standard DOM APIs available in current Safari (15+), Firefox, Chrome and Edge, and any browser without WebGL2 shows the SVG still.
