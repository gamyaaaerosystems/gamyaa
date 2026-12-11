import {
  buildSatellite,
  CELL_GRID,
  eyeTransform,
  modelViewMatrix,
  normalize,
  OSR_GRID,
  PANEL_FRAME,
  pose,
  projectionMatrix,
  SUN_DIR,
  type V3,
} from "./satellite-model";

/**
 * WebGL2 renderer for the Gamyaa Space Engineering satellite. No 3D library: one interleaved
 * vertex buffer, one draw call, a physically based shader (GGX specular, Fresnel, a
 * procedural space environment for metal reflections, ACES tone mapping). Materials that
 * would otherwise need textures are procedural: crinkled MLI foil, mirror-tile radiators,
 * individual solar cells with busbars.
 *
 * Loaded on demand (dynamic import) when the visual nears the viewport. Lifecycle:
 *  - Renders only while on screen and the tab is visible; capped at 60 fps.
 *  - One still frame (no loop) under prefers-reduced-motion and on low-end devices; it
 *    also stops if the device cannot keep up (measured again on the next two visits).
 *  - Follows the site theme (light / dark / system) through the --gx-scene CSS variable.
 *  - On context loss it hides itself, so the SVG still shows; it resumes on restore.
 *  - dispose() frees GPU memory and removes the canvas.
 */

type Palette = {
  sun: V3;
  rimDir: V3;
  rim: V3;
  fillDir: V3;
  fill: V3;
  sky: V3;
  horizon: V3;
  ground: V3;
  ambient: number;
  exposure: number;
};

const PALETTES: Record<"dark" | "light", Palette> = {
  // Space: sunlight, a cool rim from behind, blue earthshine from below; metal reflects a
  // black sky over a bright atmospheric limb and the Earth.
  dark: {
    sun: [3.3, 3.12, 2.9],
    rimDir: normalize([0.78, 0.3, -0.55]),
    rim: [0.5, 0.68, 1.1],
    fillDir: normalize([0.15, -1, 0.3]),
    fill: [0.14, 0.26, 0.5],
    sky: [0.004, 0.007, 0.016],
    horizon: [0.2, 0.33, 0.6],
    ground: [0.03, 0.07, 0.15],
    ambient: 0.5,
    exposure: 1,
  },
  // Studio: the same key light over a bright, neutral environment, for the light theme.
  light: {
    sun: [3, 2.92, 2.78],
    rimDir: normalize([0.78, 0.3, -0.55]),
    rim: [0.55, 0.58, 0.64],
    fillDir: normalize([0.15, -1, 0.3]),
    fill: [0.42, 0.45, 0.52],
    sky: [0.74, 0.76, 0.8],
    horizon: [1, 1, 1],
    ground: [0.36, 0.38, 0.42],
    ambient: 0.7,
    exposure: 0.92,
  },
};

const VERT = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec2 aUv;
layout(location = 3) in float aMat;
uniform mat4 uMV;
uniform mat4 uP;
out vec3 vPos;
out vec3 vNor;
out vec2 vUv;
out vec3 vObj;
flat out int vMat;
void main() {
  vec4 e = uMV * vec4(aPos, 1.0);
  vPos = e.xyz;
  vNor = mat3(uMV) * aNor;
  vUv = aUv;
  vObj = aPos;
  vMat = int(aMat + 0.5);
  gl_Position = uP * e;
}`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
in vec3 vPos;
in vec3 vNor;
in vec2 vUv;
in vec3 vObj;
flat in int vMat;
uniform mat3 uR;
uniform vec3 uSunDir;
uniform vec3 uSun;
uniform vec3 uRimDir;
uniform vec3 uRim;
uniform vec3 uFillDir;
uniform vec3 uFill;
uniform vec3 uSky;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform float uAmbient;
uniform float uExposure;
uniform vec2 uCells;
uniform vec2 uTiles;
uniform float uFrame;
out vec4 outColor;

const float PI = 3.14159265;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), u.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), u.x), u.y);
  float b = mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), u.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z);
}
vec3 vnoise3(vec3 p) {
  return vec3(vnoise(p), vnoise(p + vec3(19.1, 7.3, 3.7)), vnoise(p + vec3(5.9, 31.7, 17.3))) - 0.5;
}

// Anti-aliased grid lines at integer uv, width lw as a fraction of a cell ("pristine grid").
vec2 gridAxes(vec2 uv, vec2 deriv, vec2 lw) {
  vec2 drawW = clamp(lw, deriv, vec2(0.5));
  vec2 aa = deriv * 1.5;
  vec2 g = 1.0 - abs(fract(uv) * 2.0 - 1.0);
  vec2 l = smoothstep(drawW + aa, drawW - aa, g);
  l *= clamp(lw / drawW, 0.0, 1.0);
  return mix(l, lw, clamp(deriv * 2.0 - 1.0, 0.0, 1.0));
}
float grid(vec2 uv, vec2 deriv, vec2 lw) {
  vec2 l = gridAxes(uv, deriv, lw);
  return mix(l.x, 1.0, l.y);
}
float insideFrame(vec2 uv, vec2 deriv, float f) {
  vec2 a = smoothstep(vec2(f) - deriv, vec2(f) + deriv, uv) * smoothstep(vec2(f) - deriv, vec2(f) + deriv, 1.0 - uv);
  return a.x * a.y;
}

vec3 envColor(vec3 r, float rough) {
  float w = 0.1 + rough * 0.7;
  vec3 c = mix(uGround, uHorizon, smoothstep(-0.5 - w, 0.03, r.y));
  return mix(c, uSky, smoothstep(0.02, 0.4 + w, r.y));
}

vec3 brdf(vec3 N, vec3 V, vec3 L, vec3 base, float metal, float rough, float specK) {
  float NdL = dot(N, L);
  if (NdL <= 0.0) return vec3(0.0);
  vec3 H = normalize(L + V);
  float NdH = max(dot(N, H), 0.0);
  float NdV = max(dot(N, V), 1e-3);
  float VdH = max(dot(V, H), 0.0);
  float a = rough * rough;
  float a2 = a * a;
  float dd = NdH * NdH * (a2 - 1.0) + 1.0;
  float D = a2 / (PI * dd * dd);
  float k = (rough + 1.0) * (rough + 1.0) / 8.0;
  float G = NdV / (NdV * (1.0 - k) + k) * NdL / (NdL * (1.0 - k) + k);
  vec3 F0 = mix(vec3(0.04), base, metal);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - VdH, 5.0);
  vec3 spec = D * G * F / (4.0 * NdV * NdL + 1e-4);
  vec3 kd = (1.0 - F) * (1.0 - metal);
  return (kd * base / PI + spec * specK) * NdL;
}

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  int mat = vMat & 15;
  bool twoSided = (vMat & 16) != 0;
  vec3 V = normalize(-vPos);
  vec3 N = normalize(vNor);
  if (twoSided && dot(N, V) < 0.0) N = -N;

  // Screen-space derivatives, taken before any material branch.
  vec2 dUv = vec2(length(vec2(dFdx(vUv.x), dFdy(vUv.x))), length(vec2(dFdx(vUv.y), dFdy(vUv.y))));
  float px = length(fwidth(vObj));
  vec3 dN = abs(dFdx(N)) + abs(dFdy(N));
  float nVar = dot(dN, dN);

  vec3 base;
  float metal = 0.0;
  float rough = 0.5;
  float envK = 1.0;
  float specK = 1.0;

  if (mat <= 1) {
    // Multi-layer insulation: crinkled metallised Kapton (gold) or aluminised film (silver).
    // Blankets: broad pillowing and folds in the normal; the fine crinkle is below pixel
    // size at this scale, so it is carried by roughness instead.
    vec3 p = vObj;
    vec3 d = vnoise3(p * vec3(3.2, 3.8, 2.4)) * 0.32;
    d += vnoise3(p * 11.0 + 7.0) * 0.14 * (1.0 - smoothstep(0.15, 0.4, px * 11.0));
    N = normalize(N + uR * d);
    float s = 0.9 + 0.2 * vnoise(p * 4.0);
    // Linear colours: sRGB gold ≈ (206, 150, 56), pushed slightly orange because tone
    // mapping and the blue earthshine both drift it towards olive.
    base = (mat == 0 ? vec3(0.88, 0.34, 0.04) : vec3(0.84, 0.85, 0.87)) * s;
    // Crinkled film scatters sunlight, so it is part diffuse (amber Kapton over aluminium);
    // the environment reflection is muted so the sky does not tint it.
    metal = 0.55;
    rough = mat == 0 ? 0.42 : 0.4;
    envK = 0.25;
  } else if (mat == 2) {
    // Optical solar reflector radiator: silvered quartz mirror tiles in a frame.
    float inF = insideFrame(vUv, dUv, uFrame);
    vec2 sc = uTiles / (1.0 - 2.0 * uFrame);
    vec2 tuv = (vUv - uFrame) * sc;
    vec2 tid = floor(tuv);
    float seam = grid(tuv, dUv * sc, vec2(0.05));
    vec3 j = vec3(hash12(tid), hash12(tid + 17.0), hash12(tid + 41.0)) - 0.5;
    N = normalize(N + uR * j * 0.06 * inF);
    base = mix(vec3(0.62, 0.64, 0.66), mix(vec3(0.9, 0.92, 0.95), vec3(0.1), seam * 0.85), inF);
    metal = 1.0;
    rough = mix(0.34, mix(0.06, 0.45, seam), inF);
  } else if (mat == 3) {
    // Solar cells under cover glass: individual cells, gaps, one busbar per cell, aluminium frame.
    float panel = floor(vUv.x / 2.0);
    vec2 uv = vec2(vUv.x - panel * 2.0, vUv.y);
    float inF = insideFrame(uv, dUv, uFrame);
    vec2 sc = uCells / (1.0 - 2.0 * uFrame);
    vec2 cuv = (uv - uFrame) * sc;
    vec2 cd = dUv * sc;
    vec2 cid = floor(cuv) + panel * 31.0;
    float gap = grid(cuv, cd, vec2(0.05, 0.035));
    float bus = gridAxes(cuv + vec2(0.5, 0.0), cd, vec2(0.018)).x;
    float line = max(gap, bus * 0.7);
    float h = hash12(cid);
    vec3 j = vec3(hash12(cid + 3.0), hash12(cid + 11.0), hash12(cid + 23.0)) - 0.5;
    // Cells are not perfectly coplanar: a slight tilt each, so a glint ripples across them.
    N = normalize(N + uR * j * 0.01 * inF);
    vec3 cell = mix(vec3(0.010, 0.018, 0.058), vec3(0.016, 0.022, 0.07), h) * (0.82 + 0.36 * hash12(cid + 5.0));
    base = mix(vec3(0.78, 0.79, 0.81), mix(cell, vec3(0.36, 0.38, 0.42), line), inF);
    metal = mix(1.0, line * 0.9, inF);
    rough = mix(0.34, mix(0.24, 0.4, line), inF);
    // Restrained glints: a soft sheen crossing the panels, never a white-out.
    specK = mix(1.0, 0.2, inF);
  } else if (mat == 4) {
    base = vec3(0.6, 0.61, 0.62);
    rough = 0.62;
  } else if (mat == 5) {
    base = vec3(0.86, 0.87, 0.88);
    metal = 1.0;
    rough = 0.32;
  } else if (mat == 6) {
    base = vec3(0.8, 0.81, 0.82);
    rough = 0.5;
  } else if (mat == 7) {
    base = vec3(0.018, 0.019, 0.022);
    rough = 0.42;
  } else if (mat == 8) {
    base = vec3(0.5, 0.48, 0.45);
    metal = 1.0;
    rough = 0.36;
  } else {
    base = vec3(0.03, 0.033, 0.037);
    rough = 0.3;
  }

  // Specular anti-aliasing: widen highlights where the normal changes inside a pixel.
  float r4 = rough * rough * rough * rough;
  rough = clamp(sqrt(sqrt(r4 + min(nVar * 2.0, 0.2))), 0.05, 1.0);

  vec3 col = brdf(N, V, uSunDir, base, metal, rough, specK) * uSun;
  col += brdf(N, V, uRimDir, base, metal, rough, specK) * uRim;
  col += brdf(N, V, uFillDir, base, metal, max(rough, 0.45), specK) * uFill;
  vec3 F0 = mix(vec3(0.04), base, metal);
  float NdV = max(dot(N, V), 0.0);
  vec3 Fr = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - NdV, 5.0);
  col += envColor(reflect(-V, N), rough) * Fr * envK;
  col += mix(uGround, uSky, N.y * 0.5 + 0.5) * base * (1.0 - metal) * uAmbient;

  col = pow(aces(col * uExposure), vec3(1.0 / 2.2));
  col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
  outColor = vec4(col, 1.0);
}`;

/* ------------------------------------------------------------- Geometry */

const STRIDE = 9; // position 3, normal 3, uv 2, material 1
let geometry: Float32Array | null = null;

/** Triangulated, interleaved vertex data. Built once per page load. */
function getGeometry(): Float32Array {
  if (geometry) return geometry;
  const polys = buildSatellite("gl");
  let tris = 0;
  for (const p of polys) tris += p.pts.length - 2;
  const out = new Float32Array(tris * 3 * STRIDE);
  let o = 0;
  for (const p of polys) {
    const m = p.mat + (p.twoSided ? 16 : 0);
    const put = (i: number) => {
      const v = p.pts[i];
      const n = p.ns?.[i] ?? p.n;
      const uv = p.uv?.[i] ?? [0, 0];
      out.set([v[0], v[1], v[2], n[0], n[1], n[2], uv[0], uv[1], m], o);
      o += STRIDE;
    };
    for (let i = 1; i < p.pts.length - 1; i++) {
      put(0);
      put(i);
      put(i + 1);
    }
  }
  geometry = out;
  return out;
}

/* ------------------------------------------------------------- GL resources */

type Resources = {
  prog: WebGLProgram;
  vao: WebGLVertexArrayObject;
  vbo: WebGLBuffer;
  count: number;
  u: Record<string, WebGLUniformLocation | null>;
};

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    if (process.env.NODE_ENV !== "production") console.warn("[satellite] shader:", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

const UNIFORMS = [
  "uMV", "uP", "uR", "uSunDir", "uSun", "uRimDir", "uRim", "uFillDir", "uFill",
  "uSky", "uHorizon", "uGround", "uAmbient", "uExposure", "uCells", "uTiles", "uFrame",
];

function createResources(gl: WebGL2RenderingContext): Resources | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    if (process.env.NODE_ENV !== "production") console.warn("[satellite] link:", gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  const data = getGeometry();
  const vao = gl.createVertexArray();
  const vbo = gl.createBuffer();
  if (!vao || !vbo) return null;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const b = STRIDE * 4;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, b, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, b, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, b, 24);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, b, 32);
  gl.bindVertexArray(null);

  const u: Resources["u"] = {};
  for (const name of UNIFORMS) u[name] = gl.getUniformLocation(prog, name);
  gl.useProgram(prog);
  gl.uniformMatrix4fv(u.uP, false, projectionMatrix());
  gl.uniform3fv(u.uSunDir, SUN_DIR);
  gl.uniform2fv(u.uCells, CELL_GRID);
  gl.uniform2fv(u.uTiles, OSR_GRID);
  gl.uniform1f(u.uFrame, PANEL_FRAME);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
  return { prog, vao, vbo, count: data.length / STRIDE, u };
}

/* ------------------------------------------------------------- Mount */

/**
 * Adds the animated satellite to `host` (a positioned, 4 : 3 element). Calls onLive(true)
 * once the first frame is on screen and onLive(false) if it goes away. Returns a dispose
 * function, or null when WebGL2 is unavailable (the caller keeps its static fallback).
 */
export function mountSatellite(host: HTMLElement, onLive: (live: boolean) => void): (() => void) | null {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:absolute;inset:0;display:block;width:100%;height:100%;opacity:0;transition:opacity 900ms cubic-bezier(0.2,0.7,0.2,1)";
  host.appendChild(canvas);

  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    depth: true,
    stencil: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
    powerPreference: "low-power",
    // Software rendering counts as "no WebGL" here: the SVG still is the better result.
    failIfMajorPerformanceCaveat: true,
  });
  let res = gl ? createResources(gl) : null;
  if (!gl || !res) {
    canvas.remove();
    return null;
  }
  const ctx = gl;

  const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkMq = window.matchMedia("(prefers-color-scheme: dark)");
  const nav = navigator as Navigator & { deviceMemory?: number };
  // Low-end devices get one still frame instead of the loop.
  let frozen = (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2;
  let inView = false;
  let lost = false;
  let raf = 0;
  let lastNow = 0;
  let t = 0;
  let frames = 0;
  let slowTime = 0;
  // Set by the frame-rate watchdog; unlike `frozen` it is measured again on a later visit.
  let slow = false;
  let slowStrikes = 0;
  let disposed = false;

  function applyTheme() {
    if (!res) return;
    const scene = getComputedStyle(host).getPropertyValue("--gx-scene").trim() === "light" ? "light" : "dark";
    const p = PALETTES[scene];
    const { u } = res;
    ctx.useProgram(res.prog);
    ctx.uniform3fv(u.uSun, p.sun);
    ctx.uniform3fv(u.uRimDir, p.rimDir);
    ctx.uniform3fv(u.uRim, p.rim);
    ctx.uniform3fv(u.uFillDir, p.fillDir);
    ctx.uniform3fv(u.uFill, p.fill);
    ctx.uniform3fv(u.uSky, p.sky);
    ctx.uniform3fv(u.uHorizon, p.horizon);
    ctx.uniform3fv(u.uGround, p.ground);
    ctx.uniform1f(u.uAmbient, p.ambient);
    ctx.uniform1f(u.uExposure, p.exposure);
  }

  function resize(): boolean {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(host.clientWidth * dpr));
    const h = Math.max(1, Math.round(host.clientHeight * dpr));
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w;
    canvas.height = h;
    return true;
  }

  function render() {
    if (!res || lost) return;
    const e = eyeTransform(pose(t));
    const r = e.r;
    ctx.viewport(0, 0, canvas.width, canvas.height);
    ctx.clear(ctx.COLOR_BUFFER_BIT | ctx.DEPTH_BUFFER_BIT);
    ctx.useProgram(res.prog);
    ctx.uniformMatrix4fv(res.u.uMV, false, modelViewMatrix(e));
    ctx.uniformMatrix3fv(res.u.uR, false, [r[0], r[3], r[6], r[1], r[4], r[7], r[2], r[5], r[8]]);
    ctx.bindVertexArray(res.vao);
    ctx.drawArrays(ctx.TRIANGLES, 0, res.count);
    ctx.bindVertexArray(null);
  }

  const animating = () => inView && !document.hidden && !reduceMq.matches && !frozen && !slow && !lost;

  function frame(now: number) {
    raf = 0;
    if (!animating()) return;
    raf = requestAnimationFrame(frame);
    // At most ~60 fps on high-refresh displays.
    if (lastNow && now - lastNow < 13) return;
    const dt = lastNow ? Math.min(now - lastNow, 100) : 0;
    lastNow = now;
    t += dt / 1000;
    render();
    // If the device cannot hold ~20 fps once warmed up, stop on the current frame.
    frames++;
    if (frames > 12 && frames <= 72) {
      slowTime += dt;
      if (frames === 72 && slowTime / 60 > 50) {
        slow = true;
        slowStrikes++;
        sync();
      }
    }
  }

  function sync() {
    if (animating()) {
      if (!raf) {
        lastNow = 0;
        raf = requestAnimationFrame(frame);
      }
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function show() {
    requestAnimationFrame(() => {
      if (disposed || lost) return;
      canvas.style.opacity = "1";
      onLive(true);
    });
  }

  const io = new IntersectionObserver((entries) => {
    const entering = !inView && entries[entries.length - 1].isIntersecting;
    inView = entries[entries.length - 1].isIntersecting;
    // A slow spell (page load, a busy or throttled tab) may have passed: measure again on
    // the next visit, at most twice, before settling on the still frame for good.
    if (entering && slow && slowStrikes < 3) {
      slow = false;
      frames = 0;
      slowTime = 0;
    }
    sync();
  });
  const ro = new ResizeObserver(() => {
    // Resizing clears the drawing buffer: redraw in the same frame so it never blinks.
    if (resize()) render();
  });
  const mo = new MutationObserver(onTheme);
  function onTheme() {
    applyTheme();
    render();
  }
  function onLost(ev: Event) {
    ev.preventDefault();
    lost = true;
    sync();
    canvas.style.opacity = "0";
    onLive(false);
  }
  function onRestored() {
    lost = false;
    res = createResources(ctx);
    if (!res) return;
    applyTheme();
    render();
    show();
    sync();
  }

  if (process.env.NODE_ENV !== "production") {
    // Development only: inspect any moment of the animation from the console.
    (host as HTMLElement & { __satellite?: unknown }).__satellite = {
      seek(seconds: number) {
        t = seconds;
        render();
      },
      stop() {
        frozen = true;
        sync();
      },
    };
  }

  applyTheme();
  resize();
  render();
  show();
  io.observe(host);
  ro.observe(host);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  darkMq.addEventListener("change", onTheme);
  reduceMq.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return () => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    io.disconnect();
    ro.disconnect();
    mo.disconnect();
    darkMq.removeEventListener("change", onTheme);
    reduceMq.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    if (res && !ctx.isContextLost()) {
      ctx.deleteBuffer(res.vbo);
      ctx.deleteVertexArray(res.vao);
      ctx.deleteProgram(res.prog);
    }
    res = null;
    ctx.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
    onLive(false);
  };
}
