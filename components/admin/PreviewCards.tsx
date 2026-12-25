import type { ReactNode } from "react";
import PostList from "@/components/blog/PostList";
import JourneyCard from "@/components/home/JourneyCard";
import { ProjectCard, TileCard } from "@/components/portfolio/cards";
import { postMeta, type Post, type Tag } from "@/lib/types";
import styles from "./admin.module.css";

/** The site's own card for every place the tags lead to, or the blog's card without a tag. */
export default function PreviewCards({ post }: { post: Post }) {
  const has = (...tags: Tag[]) => tags.some((tag) => post.tags.includes(tag));
  const href = post.body.trim() ? `/blog/${post.slug}` : undefined;
  const { title, label, summary, image, eventDate } = post;

  // The meta and note lines are the ones app/page.tsx gives each line, without the
  // "Reading now" and "Latest" that only the newest post gets.
  return (
    <>
      {has("work", "personal") && (
        <Place name="Portfolio, projects">
          <ProjectCard post={post} index={0} />
        </Place>
      )}
      {has("learning", "achievement") && (
        <Place
          name={`Portfolio, ${[has("learning") && "Learnings", has("achievement") && "Achievements"].filter(Boolean).join(" and ")}`}
        >
          <TileCard post={post} index={0} placeholder="No picture yet" />
        </Place>
      )}
      {has("learning") && (
        <Place name="Home, Learnings line">
          <div className={styles.stop}>
            <JourneyCard title={title} meta={postMeta(post)} note={summary} href={href} />
          </div>
        </Place>
      )}
      {has("book") && (
        <Place name="Home, Books line">
          <div className={styles.stop}>
            <JourneyCard
              title={title}
              meta={eventDate.slice(0, 4)}
              note={[label, summary].filter(Boolean).join(". ")}
              href={href}
            />
          </div>
        </Place>
      )}
      {has("adventure") && (
        <Place name="Home, Adventure line">
          <div className={styles.stop}>
            <JourneyCard title={title} meta={postMeta(post, true)} note={summary} href={href} image={image} photos />
          </div>
        </Place>
      )}
      {post.tags.length === 0 && (
        <Place name="Blog">
          <PostList posts={[post]} />
        </Place>
      )}
    </>
  );
}

function Place({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <p className={`note ${styles.place}`}>{name}</p>
      {children}
    </div>
  );
}
