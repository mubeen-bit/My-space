import type { Metadata } from "next";
import Header from "@/components/Header";
import { ProjectCard, TileCard } from "@/components/portfolio/cards";
import HeroVideo from "@/components/portfolio/HeroVideo";
import { getPostsByTag } from "@/lib/posts";
import { profile } from "@/lib/profile";
import type { Tag } from "@/lib/types";
import styles from "./page.module.css";

/** Sections with a `placeholder` show image tiles, the others project cards. */
const sections: {
  id: string;
  tag: Tag;
  pill: string;
  heading: string;
  placeholder?: string;
}[] = [
  { id: "work", tag: "work", pill: "Work", heading: "Work projects" },
  { id: "personal", tag: "personal", pill: "Personal", heading: "Personal projects" },
  {
    id: "learnings",
    tag: "learning",
    pill: "Learnings",
    heading: "Learnings",
    placeholder: "[CERTIFICATE OR COURSE IMAGE]",
  },
  {
    id: "achievements",
    tag: "achievement",
    pill: "Achievements",
    heading: "Achievements",
    placeholder: "[PHOTO OF THE AWARD OR MOMENT]",
  },
];

export const metadata: Metadata = { title: "Portfolio" };

// Cached posts stay fresh in the browser for 30 seconds only (lib/posts.ts), too short for Next
// to prefetch them, so a click on a link to this page may wait for the server.
export const instant = false;

export default async function PortfolioPage() {
  const loaded = await Promise.all(
    sections.map(async (s) => ({ ...s, posts: await getPostsByTag(s.tag) })),
  );
  // An empty section disappears together with its pill until its first post.
  const filled = loaded.filter((s) => s.posts.length > 0);

  return (
    <>
      <section className={`video-hero ${styles.hero}`}>
        <HeroVideo src="/videos/portfolio.mp4" className={styles.video} buttonClassName={styles.play}>
          <div aria-hidden="true" className={styles.scrim} />
          <Header active="/portfolio" />
          <div className={styles.body}>
            <h1>My work.</h1>
            <p>
              AI Engineer. Open to AI Engineering and Software Engineering roles.
            </p>
            {filled.length > 0 && (
              <nav aria-label="Sections" className={styles.pills}>
                {filled.map(({ id, pill }) => (
                  <a key={id} href={`#${id}`} className={`glass onvideo ${styles.pill}`}>
                    {pill}
                  </a>
                ))}
              </nav>
            )}
            {profile.cv && (
              <a href={profile.cv} download className={`btn ${styles.cv}`}>
                Download CV
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 4v12M6 11l6 6 6-6M5 20h14" />
                </svg>
              </a>
            )}
          </div>
        </HeroVideo>
      </section>

      <main className={styles.main}>
        {filled.map(({ id, heading, placeholder, posts }) => (
          <section key={id} id={id} className="sec">
            <h2>{heading}</h2>
            <div className={placeholder ? styles.tiles : styles.projects}>
              {posts.map((post, i) =>
                placeholder ? (
                  <TileCard key={post.id} post={post} index={i} placeholder={placeholder} />
                ) : (
                  <ProjectCard key={post.id} post={post} index={i} />
                ),
              )}
            </div>
          </section>
        ))}
      </main>
    </>
  );
}
