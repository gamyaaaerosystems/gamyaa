import {
  buildSatellite,
  dot,
  eyeTransform,
  MAT,
  normalize,
  pose,
  project,
  SUN_DIR,
  toEye,
  type Mat,
  type V3,
} from "./satellite-model";

/**
 * Static SVG of the satellite at the animation's first pose (pose(0)), from the same model
 * and camera as the WebGL view, so the two line up when the animation fades in. It is the
 * server-rendered first paint, and the fallback for reduced data, no WebGL2 or low-power
 * rendering. Painter's algorithm with flat, sun-lit shading; computed once at build time.
 */

const W = 400;
const H = 300;

type RGB = [number, number, number];
/** Display colours per material: fully lit, in shadow, and specular strength. */
const COLORS: Record<Mat, { lit: RGB; shade: RGB; spec: number }> = {
  [MAT.goldMli]: { lit: [226, 170, 80], shade: [96, 62, 22], spec: 0.25 },
  [MAT.silverMli]: { lit: [216, 220, 226], shade: [66, 72, 84], spec: 0.3 },
  // Mirror tiles show the sky and the Earth's limb, so they are never dark.
  [MAT.osr]: { lit: [196, 210, 230], shade: [112, 132, 162], spec: 0.2 },
  [MAT.cell]: { lit: [34, 52, 98], shade: [10, 16, 36], spec: 0.12 },
  [MAT.panelBack]: { lit: [188, 192, 198], shade: [66, 70, 78], spec: 0.1 },
  [MAT.aluminium]: { lit: [226, 228, 232], shade: [84, 90, 100], spec: 0.4 },
  [MAT.white]: { lit: [236, 238, 242], shade: [104, 110, 122], spec: 0.15 },
  [MAT.black]: { lit: [46, 48, 54], shade: [12, 13, 16], spec: 0.2 },
  [MAT.nozzle]: { lit: [152, 148, 140], shade: [48, 48, 50], spec: 0.3 },
  [MAT.cfrp]: { lit: [62, 66, 72], shade: [16, 18, 22], spec: 0.2 },
};

const LINE_STROKE: Partial<Record<Mat, string>> = {
  [MAT.cell]: "rgb(150 164 190 / 0.5)",
  [MAT.osr]: "rgb(16 22 32 / 0.45)",
};

const hex = (c: RGB) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;

function shade(mat: Mat, n: V3, view: V3): string {
  const { lit, shade: dark, spec } = COLORS[mat];
  const k = Math.min(1, 0.14 + 0.86 * Math.max(0, dot(n, SUN_DIR)));
  const h = normalize([SUN_DIR[0] + view[0], SUN_DIR[1] + view[1], SUN_DIR[2] + view[2]]);
  const s = spec * Math.max(0, dot(n, h)) ** 28 * 255;
  return hex([0, 1, 2].map((i) => dark[i] + (lit[i] - dark[i]) * k + s) as RGB);
}

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();
const toBox = (p: [number, number]) => `${fmt(((p[0] + 1) / 2) * W)} ${fmt(((1 - p[1]) / 2) * H)}`;

type Shape = { d: string; fill: string; lines?: string; lineStroke?: string; sheen: boolean; depth: number };

function buildStill(): Shape[] {
  const e = eyeTransform(pose(0));
  const shapes: Shape[] = [];
  for (const poly of buildSatellite("still")) {
    if (poly.glOnly) continue;
    const pts = poly.pts.map((p) => toEye(e, p));
    const c: V3 = [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length) as V3;
    const view = normalize([-c[0], -c[1], -c[2]]);
    let n = normalize(toEye({ r: e.r, t: [0, 0, 0] }, poly.n));
    const facing = dot(n, view) > 0;
    if (!facing && !poly.twoSided) continue;
    if (!facing) n = [-n[0], -n[1], -n[2]];
    const d = `M${pts.map((p) => toBox(project(p))).join("L")}Z`;
    const lines = poly.lines?.length
      ? poly.lines.map(([a, b]) => `M${toBox(project(toEye(e, a)))}L${toBox(project(toEye(e, b)))}`).join("")
      : undefined;
    shapes.push({
      d,
      fill: shade(poly.mat, n, view),
      lines: facing ? lines : undefined,
      lineStroke: LINE_STROKE[poly.mat],
      sheen: poly.mat === MAT.cell && facing,
      depth: c[2],
    });
  }
  // Farthest first.
  return shapes.sort((a, b) => a.depth - b.depth);
}

const STILL = buildStill();

export function SatelliteStill({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false" className={className}>
      <defs>
        {/* Sunlight glancing off the cover glass, from the upper left. */}
        <linearGradient id="sat-still-sheen" gradientUnits="userSpaceOnUse" x1="60" y1="60" x2="340" y2="240">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.24" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      {STILL.map((s, i) => (
        <g key={i}>
          <path d={s.d} fill={s.fill} stroke={s.fill} strokeWidth={0.3} strokeLinejoin="round" />
          {s.sheen ? <path d={s.d} fill="url(#sat-still-sheen)" /> : null}
          {s.lines ? <path d={s.lines} stroke={s.lineStroke} strokeWidth={0.28} fill="none" /> : null}
        </g>
      ))}
    </svg>
  );
}
