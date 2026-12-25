import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";

export const metadata: Metadata = { title: "Page not found" };

// Inline styles, because Next loads a stylesheet imported here on every page.
export default function NotFound() {
  return (
    <>
      <Header />
      <main className="sec" style={{ minHeight: "60vh", paddingTop: 72 }}>
        <div className="glass card40" style={{ display: "grid", gap: 16, justifyItems: "start" }}>
          <h1 style={{ fontSize: "clamp(44px, 6vw, 72px)", fontWeight: 600, lineHeight: 1 }}>
            Page not found
          </h1>
          <p>There is no page at this address.</p>
          <Link href="/" className="btn">
            Go to the home page
          </Link>
        </div>
      </main>
    </>
  );
}
