import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "@/components/blog/Markdown";
import PostDate from "@/components/blog/PostDate";
import { blogUrl, tagLabels } from "@/components/blog/tags";
import Header from "@/components/Header";
import { getPostBySlug, getPosts } from "@/lib/posts";
import { isSlug } from "@/lib/schema";
import styles from "./page.module.css";

// A post missing from the build is rendered in full on its first visit and then kept like
// the others. Nothing streams, so an unknown slug answers with a real 404 status.
export const ensureStatic = "navigation";
export const instant = false;

/** Newest posts are built ahead. Next requires at least one entry; "_" is never a valid slug. */
export async function generateStaticParams() {
  const { posts } = await getPosts({ withBody: true });
  return posts.length > 0 ? posts.map(({ slug }) => ({ slug })) : [{ slug: "_" }];
}

/** Null for unknown and draft slugs, and for posts that are only a card. */
async function findPost(params: PageProps<"/blog/[slug]">["params"]) {
  const { slug } = await params;
  const post = isSlug(slug) ? await getPostBySlug(slug) : null;
  return post?.body.trim() ? post : null;
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = await findPost(params);
  if (!post) return { title: "Post not found" };
  const { title, summary, tags, image, eventDate } = post;
  const description = summary || undefined;
  return {
    title,
    description,
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: eventDate,
      tags: tags.map((tag) => tagLabels[tag]),
      images: image ?? undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary" },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = await findPost(params);
  if (!post) notFound();

  return (
    <>
      <Header active="/blog" />
      <main className={`sec ${styles.main}`}>
        <Link href="/blog" className={styles.back}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          All posts
        </Link>
        <article className={`glass ${styles.post}`}>
          <header className={styles.head}>
            <p className={styles.meta}>
              <PostDate date={post.eventDate} />
              {post.label && <span>{post.label}</span>}
            </p>
            <h1>{post.title}</h1>
            {post.summary && <p className={styles.summary}>{post.summary}</p>}
            {post.tags.length > 0 && (
              <ul aria-label="Tags" className={styles.tags}>
                {post.tags.map((tag) => (
                  <li key={tag}>
                    <Link href={blogUrl(tag)}>{tagLabels[tag]}</Link>
                  </li>
                ))}
              </ul>
            )}
            {post.tech.length > 0 && (
              <ul aria-label="Tech" className={styles.tech}>
                {post.tech.map((tech, i) => (
                  <li key={i} className="chip">
                    {tech}
                  </li>
                ))}
              </ul>
            )}
          </header>
          {post.image && (
            <div className={styles.cover}>
              <Image src={post.image} alt="" fill preload sizes="(max-width: 860px) 100vw, 800px" />
            </div>
          )}
          <Markdown>{post.body}</Markdown>
        </article>
      </main>
    </>
  );
}
