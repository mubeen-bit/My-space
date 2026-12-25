import Link from "next/link";
import { Suspense } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import DeleteButton from "@/components/admin/DeleteButton";
import Loading from "@/components/admin/Loading";
import styles from "@/components/admin/admin.module.css";
import { TAGS } from "@/components/admin/tags";
import PostDate from "@/components/blog/PostDate";
import { listAllPosts } from "@/lib/posts";
import { signOut } from "./actions";
import { adminClient } from "./session";

export default function AdminPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Posts />
    </Suspense>
  );
}

async function Posts() {
  const posts = await listAllPosts(await adminClient("/admin"));
  return (
    <>
      <AdminHeader>
        <form action={signOut}>
          <button type="submit" className={styles.plain}>
            Sign out
          </button>
        </form>
      </AdminHeader>
      <main className={`sec ${styles.main}`}>
        <div className={styles.bar}>
          <h1 id="posts-heading" tabIndex={-1} className={styles.title}>Posts</h1>
          <Link href="/admin/new" className="btn">
            New post
          </Link>
        </div>
        {posts.length === 0 && <p>No posts yet.</p>}
        <ul className={styles.list}>
          {posts.map((post) => (
            <li key={post.id} className={`glass ${styles.row}`}>
              <div className={styles.rowText}>
                <h2 className={`name ${styles.rowTitle}`}>{post.title}</h2>
                <p className={`note ${styles.meta}`}>
                  <span className={`chip ${post.status === "draft" ? styles.draft : ""}`}>
                    {post.status === "draft" ? "Draft" : "Published"}
                  </span>{" "}
                  <PostDate date={post.eventDate} />
                  {" · "}
                  {post.tags.map((tag) => TAGS[tag].label).join(", ") || "No tags"}
                </p>
              </div>
              <div className={styles.actions}>
                <Link
                  href={`/admin/edit/${post.id}`}
                  aria-label={`Edit ${post.title}`}
                  className={`glass ${styles.small}`}
                >
                  Edit
                </Link>
                <DeleteButton id={post.id} title={post.title} />
              </div>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
