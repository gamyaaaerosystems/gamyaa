"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Frame for the Space Engineering satellite. Server-rendered layers (line-art backdrop and
 * the SVG still) paint first; when the frame nears the viewport the WebGL renderer is
 * imported on demand and fades in over the still, which then steps aside. Nothing here is
 * interactive or announced: the visual is decorative and all content sits beside it.
 *
 * The still stays when the visitor saves data, has no WebGL2 or the renderer fails.
 */
export function SatelliteStage({ backdrop, still }: { backdrop: ReactNode; still: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    let cancelled = false;
    let dispose: (() => void) | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        import("./satellite-gl")
          .then(({ mountSatellite }) => {
            if (cancelled) return;
            try {
              dispose = mountSatellite(el, setLive);
            } catch {
              // Renderer failed while setting up: drop its canvas; the still remains.
              el.replaceChildren();
            }
          })
          .catch(() => {
            // Chunk failed to load: the still remains.
          });
      },
      { rootMargin: "320px 0px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      dispose?.();
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none relative aspect-[4/3] w-full select-none">
      {backdrop}
      {/* The canvas fades in over the still (900 ms); the still then fades out beneath it. */}
      <div
        className="absolute inset-0"
        style={{ opacity: live ? 0 : 1, transition: live ? "opacity 400ms ease 900ms" : "opacity 200ms ease" }}
      >
        {still}
      </div>
      <div ref={host} className="absolute inset-0" />
    </div>
  );
}
