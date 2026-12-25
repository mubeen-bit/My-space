import type { CSSProperties } from "react";
import type { Post } from "@/lib/types";
import JourneyCard from "./JourneyCard";
import JourneyScroller from "./JourneyScroller";
import { horizontalPath, verticalPath, type Path } from "./journey-path";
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
  // Without a single picture the line gets the lower, text-only height.
  const pictures = photos && posts.some((post) => post.image || post.title.startsWith("["));
  const wide = horizontalPath(count, pictures);
  // Room for the tallest card once its text is clamped (see the mobile CSS).
  const tall = verticalPath(count, pictures ? 266 : 156);

  /** Dot 0 is the marker, dot i + 1 is posts[i]. */
  const side = (dot: number) => (wide.dots[dot].y < wide.height / 2 ? styles.below : styles.above);
  const place = (dot: number) =>
    ({
      "--x": `${wide.dots[dot].x}px`,
      "--y": `${wide.dots[dot].y}px`,
      "--y-tall": `${tall.dots[dot].y}px`,
      "--delay": `${(1.5 * (count - dot)) / count || 0}s`,
      "--delay-tall": `${(1.5 * (dot - 1)) / count || 0}s`,
    }) as CSSProperties;

  return (
    <JourneyScroller label={label}>
      <div
        className={styles.journey}
        style={
          {
            "--w": `${wide.width}px`,
            "--h": `${wide.height}px`,
            "--h-tall": `${tall.height}px`,
          } as CSSProperties
        }
      >
        <Track path={wide} className={styles.wide} />
        <Track path={tall} className={styles.tall} />
        <p className={`name ${styles.next} ${side(0)}`} style={place(0)}>
          <em>{next}</em>
        </p>
        <ul className={styles.stops}>
          {posts.map((post, i) => (
            <li key={post.id} className={`rise ${styles.stop} ${side(i + 1)}`} style={place(i + 1)}>
              <JourneyCard
                title={post.title}
                meta={meta(post, i === 0)}
                note={note(post)}
                href={post.body.trim() ? `/blog/${post.slug}` : undefined}
                image={post.image}
                photos={photos}
                newest={i === 0}
              />
            </li>
          ))}
        </ul>
      </div>
    </JourneyScroller>
  );
}
