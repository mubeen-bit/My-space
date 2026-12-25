import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { Post } from "@/lib/types";
import { HIGH, horizontalPath, verticalPath, type Path } from "./journey-path";
import styles from "./Journey.module.css";

type Props = {
  label: string;
  /** Newest first. */
  posts: Post[];
  /** Text of the marker beyond the newest post. */
  next: string;
  meta: (post: Post, newest: boolean) => string;
  note: (post: Post) => string;
  photos?: boolean;
};

function Track({
  path,
  className,
}: {
  path: Path & { width: number; height: number };
  className: string;
}) {
  const { width, height, line, tail, dots } = path;
  return (
    <div aria-hidden="true" className={className}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {dots.length > 1 && <path className={styles.line} d={line} pathLength={1} />}
        <path className={styles.tail} d={tail} />
        {dots.map(({ x, y }, i) => (
          <circle
            key={i}
            className={[styles.ghost, styles.now][i] ?? styles.node}
            cx={x}
            cy={y}
            r={i === 1 ? 11 : 7}
          />
        ))}
      </svg>
      {dots.length > 1 && (
        <div className={styles.runner} style={{ offsetPath: `path("${line}")` }} />
      )}
    </div>
  );
}

export default function Journey({ label, posts, next, meta, note, photos = false }: Props) {
  const count = posts.length;
  const wide = horizontalPath(count);
  // Room for the tallest card once its text is clamped (see the mobile CSS).
  const tall = verticalPath(count, photos ? 258 : 148);

  /** Dot 0 is the marker, dot i + 1 is posts[i]. */
  const side = (dot: number) => (wide.dots[dot].y === HIGH ? styles.below : styles.above);
  const place = (dot: number) =>
    ({
      "--x": `${wide.dots[dot].x}px`,
      "--y": `${tall.dots[dot].y}px`,
      "--delay": `${(1.5 * (count - dot)) / count || 0}s`,
      "--delay-tall": `${(1.5 * (dot - 1)) / count || 0}s`,
    }) as CSSProperties;

  return (
    // Focusable so the keyboard can scroll the line.
    <div className={`glass ${styles.scroller}`} role="group" aria-label={`${label} journey`} tabIndex={0}>
      <div
        className={styles.journey}
        style={{ "--w": `${wide.width}px`, "--h": `${tall.height}px` } as CSSProperties}
      >
        <Track path={wide} className={styles.wide} />
        <Track path={tall} className={styles.tall} />
        <p className={`name ${styles.next} ${side(0)}`} style={place(0)}>
          <em>{next}</em>
        </p>
        <ul className={styles.stops}>
          {posts.map((post, i) => {
            const text = note(post);
            return (
              <li
                key={post.id}
                className={`glass rise ${styles.stop} ${side(i + 1)} ${i === 0 ? styles.newest : ""}`}
                style={place(i + 1)}
              >
                {photos &&
                  (post.image ? (
                    <div className={styles.photo}>
                      <Image src={post.image} alt="" fill sizes="(max-width: 640px) 100vw, 196px" />
                    </div>
                  ) : (
                    <div aria-hidden="true" className={`ph ${styles.photo}`}>
                      [PHOTO FROM {post.title.replace(/[[\]]/g, "")}]
                    </div>
                  ))}
                <p className={`kick ${styles.meta}`}>{meta(post, i === 0)}</p>
                <p className={`name ${styles.title}`}>
                  {post.body.trim() ? <Link href={`/blog/${post.slug}`}>{post.title}</Link> : post.title}
                </p>
                {text && <p className={`note ${styles.text}`}>{text}</p>}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
