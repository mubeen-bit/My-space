"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const links = [
  { href: "/", label: "Home" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/blog", label: "Blog" },
] as const;

export function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Storage blocked: the theme still applies until reload.
  }
}

/** Render as the first in-flow child of a page's hero, after its video and scrim. */
export default function Header({
  active,
}: {
  active?: (typeof links)[number]["href"];
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  // null: in the page. Otherwise pinned to the screen: "off" just pinned, "hide", or "show".
  const [pinned, setPinned] = useState<"off" | "hide" | "show" | null>(null);
  const [height, setHeight] = useState(0);

  // Hide on the way down, come back on the way up.
  useEffect(() => {
    let last = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      const step = y - last;
      const full = slot.current?.firstElementChild?.clientHeight ?? 0;
      if (y <= 0) setPinned(null);
      else if (Math.abs(step) < 4) return; // ignore jitter
      else if (y > full) {
        setHeight(full);
        setPinned((now) => (step < 0 ? "show" : now === null || now === "off" ? "off" : "hide"));
      } else setPinned((now) => (now && step < 0 ? "show" : now));
      last = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      burger.current?.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  // React Strict Mode resets <html> attributes on its dev remount; no-op in production.
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem("theme") === "dark")
        document.documentElement.dataset.theme = "dark";
    } catch {}
  }, []);

  return (
    // The slot keeps the header's space, so nothing jumps when it is pinned.
    <div ref={slot} style={pinned ? { minHeight: height } : undefined}>
      <header className="hd" data-pinned={menuOpen && pinned ? "show" : (pinned ?? undefined)}>
        <div className="glass navpill">
          <Link href="/" className="logo">
            Mubeen
          </Link>
          <nav aria-label="Main">
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="nl"
                aria-current={href === active ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
            <button
              type="button"
              aria-label="Switch between light and dark mode"
              onClick={toggleTheme}
              className="glass iconbtn"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" />
              </svg>
            </button>
            <button
              ref={burger}
              type="button"
              aria-label="Menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
              className="glass iconbtn burger"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <a href="#contact" className="nl btn">
              Say hello
            </a>
          </nav>
        </div>
        {menuOpen && (
          <nav
            aria-label="Menu"
            className="glass mmenu"
            onClick={(event) => {
              setMenuOpen(false);
              // This page stays, so focus would be lost together with the menu.
              if ((event.target as Element).closest("[aria-current]")) burger.current?.focus();
            }}
          >
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={href === active ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
            <a href="#contact">Say hello</a>
          </nav>
        )}
      </header>
    </div>
  );
}
