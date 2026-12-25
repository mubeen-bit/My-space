"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import styles from "./admin.module.css";
import { request } from "./request";

export default function DeleteButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const button = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    setBusy(true);
    const result = await request(`/api/posts/${id}`, { method: "DELETE" });
    // 401: the refresh leads to the login page. 404: already gone, so the list is old.
    if (result.ok || result.status === 401 || result.status === 404) {
      document.getElementById("posts-heading")?.focus(); // this button is about to go away
      router.refresh();
    } else {
      alert(result.error);
    }
    flushSync(() => setBusy(false));
    if (!result.ok) button.current?.focus(); // disabling it dropped the focus
  }

  return (
    <button
      ref={button}
      type="button"
      disabled={busy}
      onClick={remove}
      aria-label={`Delete ${title}`}
      className={`${styles.small} ${styles.delete}`}
    >
      {busy ? "Deleting…" : "Delete"}
    </button>
  );
}
