"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";

const links = [
  { href: "/", label: "Home" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/blog", label: "Blog" },
] as const;

function toggleTheme() {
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

  // React Strict Mode resets <html> attributes on its dev remount; no-op in production.
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem("theme") === "dark")
        document.documentElement.dataset.theme = "dark";
    } catch {}
  }, []);

  return (
    <header className="hd">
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
          onClick={() => setMenuOpen(false)}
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
  );
}
