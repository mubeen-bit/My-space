"use client";

/** Shown when the posts cannot be read. */
export default function LoadError() {
  return (
    <div role="alert" className="glass card40" style={{ display: "grid", gap: 16, justifyItems: "start" }}>
      <h2 style={{ fontSize: 40, fontWeight: 500, lineHeight: 1 }}>That did not load</h2>
      <p>The posts cannot be reached right now. Please try again in a moment.</p>
      <button type="button" className="btn" onClick={() => location.reload()}>
        Try again
      </button>
    </div>
  );
}
