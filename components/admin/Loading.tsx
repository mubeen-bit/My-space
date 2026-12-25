import styles from "./admin.module.css";

export default function Loading() {
  return (
    <main className={`sec ${styles.narrow}`}>
      <p role="status">Loading…</p>
    </main>
  );
}
