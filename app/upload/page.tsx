import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import Header from "@/components/Header";
import UploadForm from "@/components/upload/UploadForm";

export const metadata: Metadata = {
  title: "Add images",
  robots: { index: false, follow: false },
};

/** Opened from a link that the AI assistant gives: see docs/agent.md. */
export default function UploadPage() {
  return (
    <>
      <Header />
      <main className={`sec ${styles.narrow}`}>
        <div className={`glass card40 ${styles.stack}`}>
          <h1 className={styles.title}>Add images</h1>
          <UploadForm />
        </div>
      </main>
    </>
  );
}
