"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "./admin.module.css";
import { request } from "./request";

export default function DeleteButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    setBusy(true);
    const result = await request(`/api/posts/${id}`, { method: "DELETE" });
    setBusy(false);
    // 401: the refresh leads to the login page. 404: already gone, so the list is old.
    if (result.ok || result.status === 401 || result.status === 404) router.refresh();
    else alert(result.error);
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={remove}
      aria-label={`Delete ${title}`}
      className={`glass ${styles.small}`}
    >
      {busy ? "Deleting…" : "Delete"}
    </button>
  );
}
