/**
 * Gamyaa Space Engineering satellite: a generic, procedurally assembled three-axis-stabilised
 * Earth-observation / relay spacecraft. It is shared by the animated WebGL view
 * (satellite-gl.ts) and the static SVG still (satellite-still.tsx), so both show the same
 * hardware from the same camera.
 *
 * Model space: metres, Z up (anti-Earth), +Y the side facing the viewer at yaw 0, solar
 * wings along ±X. Hardware, from the bus outwards:
 *  - Bus: gold Kapton MLI on ±Y and the Earth deck, aluminised MLI on the top deck,
 *    optical-solar-reflector (OSR) radiators on ±X, aluminium edge rails.
 *  - Power: two-panel solar wings on carbon-fibre yokes and solar-array drives, tilted
 *    towards the Sun; cells are drawn individually in the shader.
 *  - Communications: Cassegrain high-gain dish on a gimbal mast, TT&C omni antenna,
 *    S-band patch, X-band downlink horn.
 *  - Attitude and propulsion: two star trackers with baffles, four thruster nozzles.
 *  - Payload: an MLI-wrapped optical instrument barrel on the Earth deck.
 * No real spacecraft is depicted.
 */

export type V3 = [number, number, number];
export type V2 = [number, number];

export const MAT = {
  goldMli: 0,
  silverMli: 1,
  osr: 2,
  cell: 3,
  panelBack: 4,
  aluminium: 5,
  white: 6,
  black: 7,
  nozzle: 8,
  cfrp: 9,
} as const;
export type Mat = (typeof MAT)[keyof typeof MAT];

export type Poly = {
  /** Convex polygon, model space. */
  pts: V3[];
  /** Face normal (outward). */
  n: V3;
  /** Per-vertex normals for smooth surfaces. */
  ns?: V3[];
  /** Per-vertex surface coordinates (0–1 across a solar panel or radiator). */
  uv?: V2[];
  mat: Mat;
  /** Seen from both sides (dishes, open tubes). */
  twoSided?: boolean;
  /** Detail lines drawn on the SVG still (cell and tile grids). */
  lines?: Array<[V3, V3]>;
  /** Too small for the still, or would confuse its painter's sort. */
  glOnly?: boolean;
};

/* ------------------------------------------------------------- Vector maths */

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function normalize(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/** 3×3 matrices are row-major arrays of 9 numbers. */
type M3 = number[];
const I3: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const mulMV = (m: M3, v: V3): V3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
function mulMM(a: M3, b: M3): M3 {
  const o: M3 = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]);
  return o;
}
const rotX = (a: number): M3 => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const rotY = (a: number): M3 => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const rotZ = (a: number): M3 => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];

/** Rotation taking +Z onto the unit vector d. */
function alignZ(d: V3): M3 {
  const z: V3 = [0, 0, 1];
  const c = dot(z, d);
  if (c > 0.9999) return I3;
  if (c < -0.9999) return rotX(Math.PI);
  const k = normalize(cross(z, d));
  const s = Math.sqrt(1 - c * c);
  const t = 1 - c;
  const [x, y, w] = k;
  return [
    t * x * x + c, t * x * y - s * w, t * x * w + s * y,
    t * x * y + s * w, t * y * y + c, t * y * w - s * x,
    t * x * w - s * y, t * y * w + s * x, t * w * w + c,
  ];
}

function transform(polys: Poly[], m: M3, t: V3 = [0, 0, 0]): Poly[] {
  const p = (v: V3) => add(mulMV(m, v), t);
  return polys.map((f) => ({
    ...f,
    pts: f.pts.map(p),
    n: mulMV(m, f.n),
    ns: f.ns?.map((v) => mulMV(m, v)),
    lines: f.lines?.map(([a, b]) => [p(a), p(b)] as [V3, V3]),
  }));
}

/** Mirror in the YZ plane (x → −x). Normals mirror the same way. */
function mirrorX(polys: Poly[]): Poly[] {
  const m = (v: V3): V3 => [-v[0], v[1], v[2]];
  return polys.map((f) => ({
    ...f,
    pts: f.pts.map(m),
    n: m(f.n),
    ns: f.ns?.map(m),
    lines: f.lines?.map(([a, b]) => [m(a), m(b)] as [V3, V3]),
  }));
}

const flag = (polys: Poly[], extra: Partial<Poly>) => polys.map((p) => ({ ...p, ...extra }));

/* ------------------------------------------------------------- Primitives */

type FaceKey = "px" | "nx" | "py" | "ny" | "pz" | "nz";

/** Axis-aligned box. `uv` runs 0–1 across each face (in-plane axes in x, y, z order). */
function box(min: V3, max: V3, mat: Mat | Partial<Record<FaceKey, Mat>>, fallback: Mat = MAT.aluminium): Poly[] {
  const [x0, y0, z0] = min;
  const [x1, y1, z1] = max;
  const m = (k: FaceKey) => (typeof mat === "number" ? mat : (mat[k] ?? fallback));
  const uv: V2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  return [
    { mat: m("px"), n: [1, 0, 0], pts: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], uv },
    { mat: m("nx"), n: [-1, 0, 0], pts: [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], uv },
    { mat: m("py"), n: [0, 1, 0], pts: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], uv },
    { mat: m("ny"), n: [0, -1, 0], pts: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], uv },
    { mat: m("pz"), n: [0, 0, 1], pts: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], uv },
    { mat: m("nz"), n: [0, 0, -1], pts: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], uv },
  ];
}

/**
 * Cylinder or frustum along +Z from z = 0 (radius r0) to z = len (radius r1), smooth sides.
 * Open ends are left off (tubes, baffles, nozzles) and the part is then two-sided.
 */
function tube(
  r0: number,
  len: number,
  seg: number,
  side: Mat,
  { r1 = r0, cap = side, top = true, bottom = true }: { r1?: number; cap?: Mat; top?: boolean; bottom?: boolean } = {},
): Poly[] {
  const out: Poly[] = [];
  const slope = (r0 - r1) / len;
  const open = !top || !bottom;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const b = ((i + 1) / seg) * Math.PI * 2;
    const na = normalize([Math.cos(a), Math.sin(a), slope]);
    const nb = normalize([Math.cos(b), Math.sin(b), slope]);
    out.push({
      mat: side,
      twoSided: open,
      n: normalize(add(na, nb)),
      ns: [na, nb, nb, na],
      pts: [
        [r0 * Math.cos(a), r0 * Math.sin(a), 0],
        [r0 * Math.cos(b), r0 * Math.sin(b), 0],
        [r1 * Math.cos(b), r1 * Math.sin(b), len],
        [r1 * Math.cos(a), r1 * Math.sin(a), len],
      ],
    });
  }
  const ring = (r: number, z: number) =>
    Array.from({ length: seg }, (_, i): V3 => [r * Math.cos((i / seg) * Math.PI * 2), r * Math.sin((i / seg) * Math.PI * 2), z]);
  if (top) out.push({ mat: cap, n: [0, 0, 1], pts: ring(r1, len) });
  if (bottom) out.push({ mat: cap, n: [0, 0, -1], pts: ring(r0, 0).reverse() });
  return out;
}

/** Rod of radius r from a to b. */
function strut(a: V3, b: V3, r: number, seg: number, mat: Mat): Poly[] {
  const d = sub(b, a);
  return transform(tube(r, Math.hypot(...d), seg, mat), alignZ(normalize(d)), a);
}

/**
 * Paraboloid reflector, vertex at the origin, opening towards +Z: z = depth·(ρ/r)².
 * Front (concave) and back shells with a rim band.
 */
function dish(r: number, depth: number, seg: number, rings: number, front: Mat, back: Mat): Poly[] {
  const out: Poly[] = [];
  const th = 0.014;
  const at = (rho: number, a: number, off = 0): V3 => [rho * Math.cos(a), rho * Math.sin(a), depth * (rho / r) ** 2 - off];
  const nrm = (rho: number, a: number): V3 => {
    const s = (2 * depth * rho) / (r * r);
    return normalize([-s * Math.cos(a), -s * Math.sin(a), 1]);
  };
  for (let j = 0; j < rings; j++) {
    const p0 = (r * j) / rings;
    const p1 = (r * (j + 1)) / rings;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const b = ((i + 1) / seg) * Math.PI * 2;
      const pts = j === 0 ? [at(0, 0), at(p1, a), at(p1, b)] : [at(p0, a), at(p1, a), at(p1, b), at(p0, b)];
      const ns = j === 0 ? [nrm(0, 0), nrm(p1, a), nrm(p1, b)] : [nrm(p0, a), nrm(p1, a), nrm(p1, b), nrm(p0, b)];
      const mid = (a + b) / 2;
      out.push({ mat: front, n: nrm((p0 + p1) / 2, mid), ns, pts });
      out.push({
        mat: back,
        n: mul(nrm((p0 + p1) / 2, mid), -1),
        ns: ns.map((v) => mul(v, -1)),
        pts: pts.map(([x, y, z]): V3 => [x, y, z - th]),
      });
    }
  }
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const b = ((i + 1) / seg) * Math.PI * 2;
    out.push({
      mat: back,
      n: [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0],
      ns: [[Math.cos(a), Math.sin(a), 0], [Math.cos(b), Math.sin(b), 0], [Math.cos(b), Math.sin(b), 0], [Math.cos(a), Math.sin(a), 0]],
      pts: [at(r, a), at(r, b), at(r, b, th), at(r, a, th)],
    });
  }
  return out;
}

/** Grid lines across a rectangle (corner c, edge vectors u and v), for the still. */
function gridLines(c: V3, u: V3, v: V3, cols: number, rows: number, inset = 0): Array<[V3, V3]> {
  const lines: Array<[V3, V3]> = [];
  const p = (s: number, t: number) => add(c, add(mul(u, s), mul(v, t)));
  for (let i = 1; i < cols; i++) {
    const s = inset + ((1 - 2 * inset) * i) / cols;
    lines.push([p(s, inset), p(s, 1 - inset)]);
  }
  for (let j = 1; j < rows; j++) {
    const t = inset + ((1 - 2 * inset) * j) / rows;
    lines.push([p(inset, t), p(1 - inset, t)]);
  }
  return lines;
}

/* ------------------------------------------------------------- Assembly */

/** Solar cells per panel (columns × rows) and the radiator tile grid; the shader draws the same grids. */
export const CELL_GRID: V2 = [12, 8];
export const OSR_GRID: V2 = [9, 12];
/** Frame around the cells / tiles, as a fraction of the panel. */
export const PANEL_FRAME = 0.022;

const HX = 0.62;
const HY = 0.55;
const HZ = 0.72;
/** Solar wings are turned about their drive axis to face the Sun. */
const WING_TILT = 0.47;

export function buildSatellite(detail: "gl" | "still"): Poly[] {
  const gl = detail === "gl";
  const seg = gl ? 28 : 12;
  const small = gl ? 16 : 8;
  const f: Poly[] = [];

  // Bus
  const bus = box([-HX, -HY, -HZ], [HX, HY, HZ], {
    px: MAT.osr,
    nx: MAT.osr,
    py: MAT.goldMli,
    ny: MAT.goldMli,
    pz: MAT.silverMli,
    nz: MAT.goldMli,
  });
  for (const face of bus) {
    if (face.mat !== MAT.osr) continue;
    const s = face.n[0];
    face.lines = gridLines([s * HX, -HY, -HZ], [0, 2 * HY, 0], [0, 0, 2 * HZ], OSR_GRID[0], OSR_GRID[1], PANEL_FRAME);
  }
  f.push(...bus);

  // Aluminium edge rails along the twelve bus edges.
  const e = 0.017;
  for (const y of [-HY, HY]) for (const z of [-HZ, HZ]) f.push(...flag(box([-HX - e, y - e, z - e], [HX + e, y + e, z + e], MAT.aluminium), { glOnly: true }));
  for (const x of [-HX, HX]) for (const z of [-HZ, HZ]) f.push(...flag(box([x - e, -HY - e, z - e], [x + e, HY + e, z + e], MAT.aluminium), { glOnly: true }));
  for (const x of [-HX, HX]) for (const y of [-HY, HY]) f.push(...flag(box([x - e, y - e, -HZ - e], [x + e, y + e, HZ + e], MAT.aluminium), { glOnly: true }));

  // S-band patch antenna on the +Y face, sun sensor on the top deck.
  f.push(...box([0.2, HY, 0.28], [0.42, HY + 0.014, 0.5], MAT.white));
  f.push(...box([0.3, -0.42, HZ], [0.44, -0.28, HZ + 0.03], { pz: MAT.black }, MAT.aluminium));

  // Solar wings: drive, yoke, two hinged panels. Built for +X, mirrored for −X.
  const PW = 0.78;
  const PH = 0.54;
  const PT = 0.014;
  const GAP = 0.04;
  const X0 = HX + 0.13;
  const XP = HX + 0.48;
  const wing: Poly[] = [];
  wing.push(...strut([X0, 0, 0.05], [XP, 0, PH - 0.1], 0.016, small, MAT.cfrp));
  wing.push(...strut([X0, 0, -0.05], [XP, 0, -PH + 0.1], 0.016, small, MAT.cfrp));
  wing.push(...flag(strut([X0, 0, 0], [XP, 0, 0], 0.012, small, MAT.cfrp), { glOnly: true }));
  wing.push(...box([XP - 0.03, -0.02, -PH + 0.05], [XP, 0.02, PH - 0.05], MAT.aluminium));
  for (let k = 0; k < 2; k++) {
    const x0 = XP + k * (PW + GAP);
    const panel = box([x0, -PT, -PH], [x0 + PW, PT, PH], { py: MAT.cell, ny: MAT.panelBack }, MAT.aluminium);
    panel[2].lines = gridLines([x0, PT, -PH], [PW, 0, 0], [0, 0, 2 * PH], CELL_GRID[0], CELL_GRID[1], PANEL_FRAME);
    wing.push(...panel);
    if (k === 1) continue;
    // Hinges across the gap to the next panel.
    for (const z of [-0.36, 0.36]) {
      wing.push(...flag(transform(tube(0.012, 0.1, small, MAT.aluminium), I3, [x0 + PW + GAP / 2, 0, z - 0.05]), { glOnly: true }));
      wing.push(...flag(box([x0 + PW - 0.01, -0.008, z - 0.035], [x0 + PW + GAP + 0.01, 0.008, z + 0.035], MAT.aluminium), { glOnly: true }));
    }
  }
  const tilted = transform(wing, rotX(WING_TILT));
  const drive = transform(tube(0.075, X0 - HX, seg, MAT.aluminium, { cap: MAT.nozzle }), alignZ([1, 0, 0]), [HX, 0, 0]);
  const collar = flag(transform(tube(0.088, 0.03, seg, MAT.nozzle), alignZ([1, 0, 0]), [HX + 0.02, 0, 0]), { glOnly: true });
  const right = [...drive, ...collar, ...tilted];
  f.push(...right, ...mirrorX(right));

  // High-gain antenna: gimbal mast and Cassegrain dish, pointing up, forward and outboard.
  const mastBase: V3 = [0.2, 0.12, HZ];
  const mastLen = 0.3;
  f.push(...transform(tube(0.032, mastLen, small, MAT.aluminium), I3, mastBase));
  const gimbalC: V3 = [mastBase[0], mastBase[1], HZ + mastLen + 0.05];
  f.push(...box(sub(gimbalC, [0.055, 0.055, 0.05]), add(gimbalC, [0.055, 0.055, 0.05]), MAT.nozzle));
  const boresight = normalize([0.42, 0.62, 0.66]);
  const R = 0.36;
  const DEPTH = 0.075;
  const hga: Poly[] = [];
  hga.push(...dish(R, DEPTH, gl ? 48 : 18, gl ? 10 : 3, MAT.white, MAT.panelBack));
  // Feed horn at the vertex and the subreflector on three struts.
  // (No bottom cap: it would be coplanar with the dish at the vertex and z-fight.)
  hga.push(...tube(0.03, 0.1, small, MAT.aluminium, { r1: 0.047, top: false, bottom: false }));
  const sub0 = 0.34;
  hga.push(...transform(tube(0.06, 0.016, seg, MAT.white, { cap: MAT.aluminium }), I3, [0, 0, sub0]));
  for (const a of [Math.PI / 2, (Math.PI * 7) / 6, (Math.PI * 11) / 6]) {
    const rho = R * 0.9;
    hga.push(...strut([rho * Math.cos(a), rho * Math.sin(a), DEPTH * 0.81], [0.05 * Math.cos(a), 0.05 * Math.sin(a), sub0], 0.006, gl ? 8 : 4, MAT.cfrp));
  }
  f.push(...transform(hga, alignZ(boresight), add(gimbalC, mul(boresight, 0.06))));

  // Star trackers with baffles, looking away from the Sun and the dish.
  for (const [x, y] of [[-0.36, -0.3], [-0.1, -0.38]] as const) {
    const st = [
      ...tube(0.05, 0.08, small, MAT.aluminium, { cap: MAT.black }),
      ...transform(tube(0.05, 0.15, small, MAT.black, { r1: 0.085, top: false, bottom: false }), I3, [0, 0, 0.08]),
    ];
    f.push(...transform(st, alignZ(normalize([-0.35, -0.5, 1])), [x, y, HZ]));
  }

  // TT&C omni antenna: mast and radome.
  f.push(...flag(transform(tube(0.01, 0.2, small, MAT.aluminium), I3, [-0.44, 0.36, HZ]), { glOnly: !gl }));
  f.push(...transform(tube(0.026, 0.07, small, MAT.white), I3, [-0.44, 0.36, HZ + 0.2]));

  // Earth deck: instrument barrel, downlink horn, thrusters.
  const down = rotX(Math.PI);
  f.push(...transform(tube(0.25, 0.24, seg, MAT.silverMli, { cap: MAT.black }), down, [0, 0.05, -HZ]));
  f.push(...transform(tube(0.262, 0.03, seg, MAT.aluminium, { cap: MAT.black }), down, [0, 0.05, -HZ - 0.22]));
  f.push(...transform(tube(0.03, 0.08, small, MAT.aluminium, { r1: 0.055, top: false }), down, [0.42, -0.3, -HZ]));
  for (const x of [-0.5, 0.5])
    for (const y of [-0.43, 0.43]) {
      f.push(...flag(box([x - 0.025, y - 0.025, -HZ - 0.03], [x + 0.025, y + 0.025, -HZ], MAT.nozzle), { glOnly: true }));
      f.push(...transform(tube(0.014, 0.06, small, MAT.nozzle, { r1: 0.034, top: false, bottom: false }), down, [x, y, -HZ - 0.03]));
    }

  return f;
}

/* ------------------------------------------------------------- Camera and motion */

export type Pose = { yaw: number; pitch: number; roll: number };

/**
 * Slow attitude sweep between two three-quarter views (sinusoidal, so it eases through each
 * turn). pose(0), mid-sweep, is the still frame.
 */
const YAW_CENTER = 0.58;
const YAW_AMPLITUDE = 0.38;
const YAW_PERIOD = 56;
const PITCH = 0.25;
const PITCH_AMPLITUDE = 0.05;
const PITCH_PERIOD = 38;
const ROLL_AMPLITUDE = 0.012;
const ROLL_PERIOD = 29;

export function pose(t: number): Pose {
  return {
    yaw: YAW_CENTER + YAW_AMPLITUDE * Math.sin((2 * Math.PI * t) / YAW_PERIOD),
    pitch: PITCH + PITCH_AMPLITUDE * 0.5 * (1 - Math.cos((2 * Math.PI * t) / PITCH_PERIOD)),
    roll: ROLL_AMPLITUDE * Math.sin((2 * Math.PI * t) / ROLL_PERIOD),
  };
}

/** The visual is always drawn in a 4 : 3 box (fixed by CSS), so still and canvas line up. */
export const ASPECT = 4 / 3;
const FOV_Y = (18 * Math.PI) / 180;
const FOCAL = 1 / Math.tan(FOV_Y / 2);
/**
 * Lens shift (NDC): the swept spacecraft is centred horizontally and sits a little above
 * centre, clear of the Earth's limb.
 */
const SHIFT_X = -0.03;
const SHIFT_Y = 0.12;

/** Centre and bounding radius of the model, for framing. */
function bounds(polys: Poly[]) {
  const lo: V3 = [Infinity, Infinity, Infinity];
  const hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (const p of polys)
    for (const v of p.pts)
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], v[i]);
        hi[i] = Math.max(hi[i], v[i]);
      }
  const c = mul(add(lo, hi), 0.5);
  let r = 0;
  for (const p of polys) for (const v of p.pts) r = Math.max(r, Math.hypot(...sub(v, c)));
  return { c, r };
}

const FRAME = bounds(buildSatellite("still"));
/**
 * Camera distance: the bounding sphere fitted to the horizontal field of view. Checked over the
 * whole sweep: the spacecraft stays within ±0.93 of the frame width.
 */
const DISTANCE = (FRAME.r / Math.sin(Math.atan(Math.tan(FOV_Y / 2) * ASPECT))) * 1.02;
export const NEAR = Math.max(0.5, DISTANCE - FRAME.r * 1.5);
export const FAR = DISTANCE + FRAME.r * 1.5;

export type EyeTransform = { r: number[]; t: V3 };

/**
 * Model → eye space (camera at the origin looking down −Z, +Y up). The satellite yaws about
 * its Z axis and rolls slightly; the camera looks down on it by `pitch`.
 */
export function eyeTransform(p: Pose): EyeTransform {
  const sp = Math.sin(p.pitch);
  const cp = Math.cos(p.pitch);
  // World (x, y, z) → eye (x, up, towards the viewer).
  const view: M3 = [1, 0, 0, 0, -sp, cp, 0, cp, sp];
  const r = mulMM(view, mulMM(rotY(p.roll), rotZ(p.yaw)));
  const t = add(mul(mulMV(r, FRAME.c), -1), [0, 0, -DISTANCE]);
  return { r, t };
}

export const toEye = (e: EyeTransform, v: V3): V3 => add(mulMV(e.r, v), e.t);

/** Eye space → normalised device coordinates (−1…1, y up). */
export function project(v: V3): [number, number] {
  const w = -v[2];
  return [((FOCAL / ASPECT) * v[0]) / w + SHIFT_X, (FOCAL * v[1]) / w + SHIFT_Y];
}

/** Column-major 4×4 perspective matrix matching project(). */
export function projectionMatrix(): Float32Array {
  const nf = 1 / (NEAR - FAR);
  return new Float32Array([
    FOCAL / ASPECT, 0, 0, 0,
    0, FOCAL, 0, 0,
    -SHIFT_X, -SHIFT_Y, (FAR + NEAR) * nf, -1,
    0, 0, 2 * FAR * NEAR * nf, 0,
  ]);
}

/** Column-major 4×4 model-view matrix. */
export function modelViewMatrix(e: EyeTransform): Float32Array {
  const { r, t } = e;
  return new Float32Array([r[0], r[3], r[6], 0, r[1], r[4], r[7], 0, r[2], r[5], r[8], 0, t[0], t[1], t[2], 1]);
}

/**
 * Key light (the Sun), eye space: upper left, in front. Set so the Sun's reflection in the
 * tilted solar wings passes across them near yaw 0.4, a few seconds each way through the
 * sweep, and not in the still frame.
 */
export const SUN_DIR = normalize([-0.63, 0.43, 0.65]);
