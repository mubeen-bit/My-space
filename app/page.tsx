import Image from "next/image";
import Link from "next/link";
import Hero from "@/components/home/Hero";
import Journey from "@/components/home/Journey";
import Tabs from "@/components/home/Tabs";
import styles from "@/components/home/Home.module.css";
import { getPostsByTag } from "@/lib/posts";
import { profile } from "@/lib/profile";
import { postMeta } from "@/lib/types";

// Cached posts stay fresh in the browser for 30 seconds only (lib/posts.ts), too short for Next
// to prefetch them, so a click on a link to this page may wait for the server.
export const instant = false;

export default async function Home() {
  const [books, learnings, adventures] = await Promise.all([
    getPostsByTag("book"),
    getPostsByTag("learning"),
    getPostsByTag("adventure"),
  ]);

  const tabs = [
    {
      id: "books",
      label: "Books",
      panel: (
        <Journey
          label="Books"
          posts={books}
          next="Next book goes here"
          // Books lead with the year; the author moves to the note.
          meta={(post, newest) => `${newest ? "Reading now · " : ""}${post.eventDate.slice(0, 4)}`}
          note={({ label, summary }) => [label, summary].filter(Boolean).join(". ")}
        />
      ),
    },
    {
      id: "learnings",
      label: "Learnings",
      panel: (
        <>
          <p className={styles.intro}>
            Blog posts tagged <strong>learning</strong> are added to this line.
          </p>
          <Journey
            label="Learnings"
            posts={learnings}
            next="Your next learning post lands here"
            meta={(post) => postMeta(post)}
            note={(post) => post.summary}
          />
        </>
      ),
    },
    {
      id: "adventure",
      label: "Adventure",
      panel: (
        <Journey
          label="Adventure"
          posts={adventures}
          next="Next adventure goes here"
          meta={(post, newest) => `${newest ? "Latest · " : ""}${postMeta(post, true)}`}
          note={(post) => post.summary}
          photos
        />
      ),
    },
  ];

  return (
    <>
      <Hero />
      <main>
        <section className={`sec ${styles.things}`} id="things">
          <Tabs
            title={
              <h2>
                Things <em>I do</em>
              </h2>
            }
            label="Things I do"
            tabs={tabs}
          />
        </section>

        <section className="sec" id="about">
          <div className={`glass card40 ${styles.about}`}>
            {profile.photo && (
              <div className={styles.photo}>
                <Image src={profile.photo} alt="Mubeen" fill sizes="(max-width: 640px) 100vw, 320px" />
              </div>
            )}
            <div className={styles.aboutText}>
              <p className={`kick ${styles.kick}`}>MORE ABOUT ME</p>
              <h2>
                I like knowing <em>how things work</em>, not just using them.
              </h2>
              <p>
                AI Engineer and content creator. Open to AI Engineering and Software Engineering
                roles.
              </p>
            </div>
          </div>
        </section>

        <section className="sec" id="portfolio">
          <div className={`glass card40 ${styles.cta}`}>
            <div>
              <h2>Portfolio</h2>
              <p>My work lives on its own page.</p>
            </div>
            <Link href="/portfolio" className="btn">
              View portfolio
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 17L17 7M8 7h9v9" />
              </svg>
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
