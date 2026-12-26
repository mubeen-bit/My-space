import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import PostList from "@/components/blog/PostList";
import TagFilter from "@/components/blog/TagFilter";
import { blogUrl, tagLabels } from "@/components/blog/tags";
import Header from "@/components/Header";
import LoadError from "@/components/LoadError";
import { getPosts } from "@/lib/posts";
import { isTag } from "@/lib/schema";
import styles from "./page.module.css";

const title = "Blog";
const description = "Notes on work, learning, books and travel.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", images: "/opengraph-image.jpg" },
};

export default function BlogPage({ searchParams }: PageProps<"/blog">) {
  return (
    <>
      <Header active="/blog" />
      <main className={`sec ${styles.main}`}>
        <div className={styles.intro}>
          <h1>Blog</h1>
          <p>{description}</p>
        </div>
        <Suspense
          fallback={
            <>
              <TagFilter active={null} />
              <p role="status" className={styles.loading}>
                Loading posts…
              </p>
            </>
          }
        >
          <Results searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

/** Values the filter never produces count as absent, so a mistyped URL shows the full list. */
async function Results({ searchParams }: Pick<PageProps<"/blog">, "searchParams">) {
  const query = await searchParams;
  const tag = isTag(query.tag) ? query.tag : undefined;
  const page = /^[1-9]\d{0,3}$/.test(String(query.page)) ? Number(query.page) : 1;

  let result;
  try {
    result = await getPosts({ tag, page, withBody: true });
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    // Answered here, not in app/error.tsx: this part streams, so without scripts an
    // uncaught error would leave "Loading posts…" on the page forever.
    return (
      <>
        <TagFilter active={tag} />
        <LoadError />
      </>
    );
  }
  // The query drops empty bodies; one with only blank lines has no page to link to either.
  const posts = result.posts.filter((post) => post.body.trim());

  return (
    <>
      <TagFilter active={tag} />
      {posts.length > 0 ? (
        <PostList posts={posts} />
      ) : (
        <div className={`glass ${styles.empty}`}>
          <h2>{page > 1 ? "Nothing on this page" : "Nothing here yet"}</h2>
          {page > 1 ? (
            <p>
              <Link href={blogUrl(tag)}>Go to the newest posts</Link>
            </p>
          ) : tag ? (
            <p>
              No posts tagged {tagLabels[tag].toLowerCase()} so far.{" "}
              <Link href={blogUrl()}>See all posts</Link>
            </p>
          ) : (
            <p>The first post is on its way.</p>
          )}
        </div>
      )}
      {posts.length > 0 && (page > 1 || result.hasMore) && (
        <nav aria-label="Pages" className={styles.pages}>
          {page > 1 && (
            <Link href={blogUrl(tag, page - 1)} className="btn" rel="prev">
              Newer posts
            </Link>
          )}
          <span>Page {page}</span>
          {result.hasMore && (
            <Link href={blogUrl(tag, page + 1)} className="btn" rel="next">
              Older posts
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
