import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { postMeta, type Post } from "@/lib/types";
import styles from "./cards.module.css";

type CardProps = { post: Post; index: number };

/** Glass card that links to the post only when there is a body to read. */
function PostCard({
  post,
  index,
  className,
  children,
}: CardProps & { className: string; children: ReactNode }) {
  const props = {
    className: `glass gcard rise ${styles.card} ${className}`,
    // Capped at 1s so a long section does not stay blank.
    style: { animationDelay: `${Math.min(index + 1, 10) / 10}s` },
  };
  if (!post.body.trim()) return <article {...props}>{children}</article>;
  return (
    <Link href={`/blog/${post.slug}`} {...props}>
      {children}
      <span className={styles.read}>
        Read the post
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </Link>
  );
}

export function ProjectCard({ post, index }: CardProps) {
  return (
    <PostCard post={post} index={index} className={styles.project}>
      <div className={styles.top}>
        <span className="kick">{postMeta(post)}</span>
        <span aria-hidden="true" className={styles.number}>
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>
      <h3 className="name">{post.title}</h3>
      {post.summary && <p className="note">{post.summary}</p>}
      {post.tech.length > 0 && (
        <div className={styles.chips}>
          {post.tech.map((tech, i) => (
            <span key={i} className="chip">
              {tech}
            </span>
          ))}
        </div>
      )}
    </PostCard>
  );
}

export function TileCard({
  post,
  index,
  placeholder,
}: CardProps & { placeholder: string }) {
  return (
    <PostCard post={post} index={index} className={styles.tile}>
      {post.image ? (
        <div className={styles.media}>
          <Image src={post.image} alt="" fill sizes="(max-width: 640px) 50vw, 270px" />
        </div>
      ) : post.title.startsWith("[") ? (
        // Bracketed titles are sample posts.
        <div className={`ph ${styles.media}`}>{placeholder}</div>
      ) : (
        <div aria-hidden="true" className={`${styles.media} ${styles.letter}`}>
          {post.title.match(/[\p{L}\p{N}]/u)?.[0]}
        </div>
      )}
      <h3 className="name">{post.title}</h3>
      <p className="note">{postMeta(post)}</p>
    </PostCard>
  );
}
