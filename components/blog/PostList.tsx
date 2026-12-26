import Image from "next/image";
import Link from "next/link";
import type { Post } from "@/lib/types";
import PostDate from "./PostDate";
import styles from "./PostList.module.css";
import { tagLabels } from "./tags";

export default function PostList({ posts }: { posts: Post[] }) {
  return (
    <ul className={styles.list}>
      {posts.map((post, i) => (
        <li
          key={post.id}
          className={`glass gcard rise ${styles.card}`}
          style={{ animationDelay: `${Math.min(i + 1, 10) / 10}s` }}
        >
          {post.image && (
            <div className={styles.media}>
              <Image src={post.image} alt="" fill sizes="(max-width: 640px) 100vw, 530px" />
            </div>
          )}
          <p className="kick">
            <PostDate date={post.eventDate} />
          </p>
          <h2 className={styles.title}>
            <Link href={`/blog/${post.slug}`}>{post.title}</Link>
          </h2>
          {post.summary && <p className={styles.summary}>{post.summary}</p>}
          {post.tags.length > 0 && (
            <ul aria-label="Tags" className={styles.tags}>
              {post.tags.map((tag) => (
                <li key={tag} className="chip">
                  {tagLabels[tag]}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
