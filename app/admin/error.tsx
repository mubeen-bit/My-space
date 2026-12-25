"use client";

import styles from "@/components/admin/admin.module.css";

export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className={`sec ${styles.narrow}`}>
      <div className={`glass card40 ${styles.stack}`}>
        <h1 className={styles.title}>That did not load</h1>
        <p>The database could not be reached. Your posts are not affected.</p>
        <button type="button" className={`btn ${styles.start}`} onClick={() => retry()}>
          Try again
        </button>
      </div>
    </main>
  );
}
