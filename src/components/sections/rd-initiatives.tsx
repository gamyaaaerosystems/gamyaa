"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowDown } from "@/components/ui/icons";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";

const LABEL_EXPAND = "Explore R&D Initiatives";
const LABEL_COLLAPSE = "Show Less";

/**
 * The homepage's R&D initiatives (divisions 03 and 04, then the EV Society initiative),
 * folded below the two flagship divisions behind one text CTA. Closed on every fresh visit
 * (nothing is stored). The content stays in the server HTML for search engines; visitors
 * without JavaScript get it open (see the <noscript> style).
 * While closed the panel is invisible (out of the tab order and the accessibility tree)
 * and its animations are paused, so the line drawings draw in as it opens. The CTA stays
 * where it is, so opening or closing never moves the page under the reader.
 * A link to one of `anchors` (e.g. /#ventures) opens the panel and scrolls to it.
 */
export function RdInitiatives({ anchors, children }: { anchors: readonly string[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Opened by a link: skip the transition so the scroll lands on the final layout.
  const [instant, setInstant] = useState(false);
  const scrollTarget = useRef<string | null>(null);
  const panelId = useId();

  useEffect(() => {
    function fromHash() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!anchors.includes(id)) return;
      scrollTarget.current = id;
      setInstant(true);
      setOpen(true);
    }
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [anchors]);

  useEffect(() => {
    if (!open || !scrollTarget.current) return;
    document.getElementById(scrollTarget.current)?.scrollIntoView({ block: "start" });
    scrollTarget.current = null;
  }, [open]);

  function toggle() {
    track("rd_initiatives_toggle", { cta_label: open ? LABEL_COLLAPSE : LABEL_EXPAND });
    setInstant(false);
    setOpen(!open);
  }

  return (
    <>
      <div className="rd-toggle mt-8 flex justify-center sm:mt-10">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={toggle}
          className="group inline-flex min-h-11 items-center gap-2 px-2 font-medium text-ink"
        >
          {open ? LABEL_COLLAPSE : LABEL_EXPAND}
          <span className="inline-flex transition-transform duration-300 group-hover:translate-y-0.5 group-aria-expanded:group-hover:-translate-y-0.5">
            <ArrowDown className={cn("transition-transform duration-500", open && "rotate-180")} />
          </span>
        </button>
      </div>
      <div id={panelId} className="rd-panel" data-state={open ? "open" : "closed"} data-instant={instant || undefined}>
        <div className="rd-panel-inner">{children}</div>
      </div>
      <noscript>
        <style>{".rd-toggle{display:none}.rd-panel{grid-template-rows:1fr;opacity:1;visibility:visible}.rd-panel *{animation-play-state:running}"}</style>
      </noscript>
    </>
  );
}
