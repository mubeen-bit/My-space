"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import styles from "./Journey.module.css";

/** Glass panel that scrolls (sideways, or down on phones), with buttons and faded edges while there is more to see. */
export default function JourneyScroller({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ newer: false, older: false });

  // Takes the element: React clears the ref on navigation before the last events arrive.
  function update(el: HTMLElement) {
    // Sideways on wide screens, top to bottom on phones.
    const across = el.scrollWidth > el.clientWidth + 1;
    const at = across ? el.scrollLeft : el.scrollTop;
    const size = across ? el.clientWidth : el.clientHeight;
    const newer = at > 1;
    const older = at + size < (across ? el.scrollWidth : el.scrollHeight) - 1;
    setMore((prev) => (prev.newer === newer && prev.older === older ? prev : { newer, older }));
  }

  // Also runs when the panel's tab opens, because its size changes from 0.
  useEffect(() => {
    const scroller = ref.current!;
    const observer = new ResizeObserver(() => update(scroller));
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  const scroll = (direction: number) =>
    ref.current!.scrollBy({ left: direction * 0.8 * ref.current!.clientWidth });

  return (
    <>
      <div className={`glass ${styles.panel}`}>
        {/* Focusable so the keyboard can scroll the line. */}
        <div
          ref={ref}
          className={styles.scroller}
          style={
            {
              "--fade-left": more.newer ? "56px" : "0px",
              "--fade-right": more.older ? "56px" : "0px",
            } as CSSProperties
          }
          role="group"
          aria-label={`${label} journey`}
          tabIndex={0}
          onScroll={(event) => update(event.currentTarget)}
        >
          {children}
        </div>
      </div>
      {(more.newer || more.older) && (
        <div className={styles.buttons}>
          <button type="button" className="glass" disabled={!more.newer} onClick={() => scroll(-1)}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
            Newer
          </button>
          <button type="button" className="glass" disabled={!more.older} onClick={() => scroll(1)}>
            Older
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
