import type { SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { samplePosts } from "./sample-data";
import { slugify, type PostInput } from "./schema";
import { isConfigured, publicClient } from "./supabase";
import type { Post, Tag } from "./types";

/** Every cached read carries this tag; the API expires it after each write. */
export const POSTS_CACHE_TAG = "posts";

const PAGE_SIZE = 12;
const COLUMNS = "id,slug,title,tags,summary,label,body,tech,image,event_date,status";

type Row = Omit<Post, "eventDate"> & { event_date: string };

const toPost = ({ event_date, ...rest }: Row): Post => ({ ...rest, eventDate: event_date });

const toRow = ({ eventDate, ...rest }: Partial<PostInput>) =>
  eventDate === undefined ? rest : { ...rest, event_date: eventDate };

type Filter = { tag?: Tag; slug?: string; withBody?: boolean; offset?: number; limit?: number };

async function queryPublished({ tag, slug, withBody, offset = 0, limit }: Filter): Promise<Post[]> {
  "use cache";
  cacheTag(POSTS_CACHE_TAG);
  // Edits made in the Supabase dashboard show up after about a minute. No expiry, so
  // the last good copy stays online while Supabase is unreachable.
  cacheLife({ revalidate: 60 });

  let query = publicClient().from("posts").select(COLUMNS).eq("status", "published");
  if (tag) query = query.contains("tags", [tag]);
  if (slug) query = query.eq("slug", slug);
  if (withBody) query = query.neq("body", "");
  query = query
    .order("event_date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id"); // a fixed order between equal dates keeps pages from overlapping
  if (limit) query = query.range(offset, offset + limit - 1);

  const { data } = await query.throwOnError();
  return (data as Row[]).map(toPost);
}

async function readPublished(filter: Filter): Promise<Post[]> {
  if (isConfigured) return queryPublished(filter);
  if (process.env.NODE_ENV !== "development") {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and " +
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see supabase/README.md), then build again.",
    );
  }
  const { tag, slug, withBody, offset = 0, limit = Infinity } = filter;
  return samplePosts
    .filter((p) => p.status === "published" && (!tag || p.tags.includes(tag)) && (!slug || p.slug === slug) && (!withBody || p.body !== ""))
    .sort((a, b) => b.eventDate.localeCompare(a.eventDate))
    .slice(offset, offset + limit);
}

/** Published posts with this tag, newest eventDate first. */
export async function getPostsByTag(tag: Tag): Promise<Post[]> {
  return readPublished({ tag });
}

/** One page of published posts, newest eventDate first. Pages start at 1. */
export async function getPosts({
  tag,
  page = 1,
  withBody,
}: { tag?: Tag; page?: number; withBody?: boolean } = {}) {
  // One extra row tells whether there is a next page.
  const posts = await readPublished({ tag, withBody, offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE + 1 });
  return { posts: posts.slice(0, PAGE_SIZE), page, hasMore: posts.length > PAGE_SIZE };
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  return (await readPublished({ slug }))[0] ?? null;
}

// Writes take the caller's client from requireAdmin, so row level security applies too.

export async function createPost(
  db: SupabaseClient,
  input: Partial<PostInput> & Pick<PostInput, "title">,
): Promise<Post> {
  const base = slugify(input.title);
  // ponytail: tries slug, slug-2, ... slug-20, then answers 409. Look up the highest
  // suffix first if that many posts ever share a title.
  for (let n = 1; ; n++) {
    const { data, error } = await db
      .from("posts")
      .insert({ ...toRow(input), slug: n === 1 ? base : `${base}-${n}` })
      .select(COLUMNS)
      .single();
    if (!error) return toPost(data as Row);
    if (error.code !== "23505" || n === 20) throw error;
  }
}

/** The slug never changes, so links to the post keep working. Null: no such post. */
export async function updatePost(
  db: SupabaseClient,
  id: string,
  input: Partial<PostInput>,
): Promise<Post | null> {
  const { data } = await db
    .from("posts")
    .update(toRow(input))
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle()
    .throwOnError();
  return data && toPost(data as Row);
}

/** False: no such post. */
export async function deletePost(db: SupabaseClient, id: string): Promise<boolean> {
  const { data } = await db.from("posts").delete().eq("id", id).select("id").throwOnError();
  return data.length > 0;
}

// Admin reads include drafts and are never cached: pass the client from the signed-in session.

export async function listAllPosts(db: SupabaseClient): Promise<Post[]> {
  const { data } = await db
    .from("posts")
    .select(COLUMNS)
    .order("event_date", { ascending: false })
    .order("created_at", { ascending: false })
    .throwOnError();
  return (data as Row[]).map(toPost);
}

export async function getPostById(db: SupabaseClient, id: string): Promise<Post | null> {
  const { data } = await db.from("posts").select(COLUMNS).eq("id", id).maybeSingle().throwOnError();
  return data && toPost(data as Row);
}
