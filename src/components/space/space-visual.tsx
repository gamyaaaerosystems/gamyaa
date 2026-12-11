import { SatelliteStage } from "./satellite-stage";
import { SatelliteStill } from "./satellite-still";

/**
 * Orbital line art behind the satellite, in the site's glyph language (see the AeroSystems
 * division glyph): the Earth's limb with a dotted atmosphere, the orbit drawn as an Evidence
 * Line (flown path solid, path ahead dashed) and a few stars. 400 × 300, like the still.
 */
function OrbitBackdrop() {
  return (
    <svg viewBox="0 0 400 300" aria-hidden="true" focusable="false" className="absolute inset-0 h-full w-full text-line-strong" fill="none">
      <defs>
        <radialGradient id="space-limb-glow">
          <stop offset="0" stopColor="var(--accent-2)" stopOpacity="0.2" />
          <stop offset="1" stopColor="var(--accent-2)" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[[34, 46], [92, 22], [148, 64], [262, 30], [318, 58], [372, 24], [356, 132], [30, 150], [110, 112], [384, 196]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill="currentColor" />
      ))}
      {/* Earth: atmospheric glow, limb and dotted atmosphere */}
      <ellipse cx="200" cy="300" rx="196" ry="70" fill="url(#space-limb-glow)" />
      <path d="M-20 300A760 760 0 0 1 420 300" stroke="currentColor" />
      <path d="M-20 292A768 768 0 0 1 420 292" stroke="currentColor" strokeDasharray="1 4" />
      {/* Orbit through the spacecraft: flown, then still to fly */}
      <path d="M-20 236Q84 176 194 132" stroke="var(--accent)" strokeWidth="1" opacity="0.75" />
      <path d="M194 132Q304 88 420 60" stroke="var(--accent)" strokeWidth="1" strokeDasharray="2 3" opacity="0.55" />
      {[[85.5, 180], [328, 85]].map(([x, y]) => (
        <circle key={`n-${x}`} cx={x} cy={y} r="2.5" fill="var(--surface)" stroke="var(--accent)" />
      ))}
    </svg>
  );
}

/** The Space Engineering division visual: backdrop, still, and the animated satellite. */
export function SpaceEngineeringVisual() {
  return <SatelliteStage backdrop={<OrbitBackdrop />} still={<SatelliteStill className="absolute inset-0 h-full w-full" />} />;
}
