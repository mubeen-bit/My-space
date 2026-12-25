import Link from "next/link";
import Header from "@/components/Header";
import styles from "./page.module.css";

export default function PostNotFound() {
  return (
    <>
      <Header active="/blog" />
      <main className={`sec ${styles.main}`}>
        <div className={`glass ${styles.post} ${styles.missing}`}>
          <h1>Post not found</h1>
          <p>This post does not exist, or it is not published.</p>
          <Link href="/blog" className="btn">
            See all posts
          </Link>
        </div>
      </main>
    </>
  );
}
