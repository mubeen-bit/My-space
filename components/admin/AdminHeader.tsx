"use client";

import Link from "next/link";
import { useLayoutEffect, type ComponentProps, type ReactNode } from "react";
import { toggleTheme } from "../Header";
import styles from "./admin.module.css";

type Props = { children: ReactNode; onLeave?: ComponentProps<typeof Link>["onNavigate"] };

/** `children` is the last item in the bar: Close or Sign out. `onLeave` can stop the logo link. */
export default function AdminHeader({ children, onLeave }: Props) {
  // React Strict Mode resets <html> attributes on its dev remount; no-op in production.
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem("theme") === "dark") document.documentElement.dataset.theme = "dark";
    } catch {}
  }, []);

  return (
    <header className="hd">
      <div className="glass navpill">
        <Link href="/" className="logo" onNavigate={onLeave}>
          Mubeen
        </Link>
        <div className={styles.tools}>
          <span className={styles.lock}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            <span className={styles.lockText}>Signed in. Only you see this page.</span>
          </span>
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
          {children}
        </div>
      </div>
    </header>
  );
}
