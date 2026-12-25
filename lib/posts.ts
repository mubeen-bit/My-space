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
  // Edits made in the Supabase dashboard show up after about a minute. While Supabase is
  // unreachable, prerendered pages keep their last copy unless a write has just expired
  // it. Reads at request time (/blog, the API) fail once their copy is a minute old.
  // Open tabs reuse a visited page for 30 seconds, the least that Next still prerenders.
  cacheLife({ stale: 30, revalidate: 60 });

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

/** Runs insert with a slug made from the title, again with another one when it is taken. */
async function insertWithSlug(
  title: string,
  insert: (slug: string) => PromiseLike<{ data: unknown; error: { code: string } | null }>,
): Promise<Post> {
  const base = slugify(title);
  // Tries title, title-2, title-3, then random endings. A title that leaves no slug, such
  // as one in Arabic or Japanese, gets a random ending from the start.
  for (let n = 1; ; n++) {
    const random = crypto.randomUUID().slice(0, 8);
    const slug = !base ? `post-${random}` : n === 1 ? base : `${base}-${n <= 3 ? n : random}`;
    const { data, error } = await insert(slug);
    if (!error) return toPost(data as Row);
    if (error.code !== "23505" || n === 6) throw error;
  }
}

type NewPost = Partial<PostInput> & Pick<PostInput, "title">;

export async function createPost(db: SupabaseClient, input: NewPost): Promise<Post> {
  return insertWithSlug(input.title, (slug) =>
    db.from("posts").insert({ ...toRow(input), slug }).select(COLUMNS).single(),
  );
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

/**
 * Posts for the MCP server, through the functions in supabase/agent.sql. They check the
 * token on every call and allow no delete. Drafts are included and nothing is cached.
 */
export function agentPosts(token: string) {
  const db = publicClient();
  const one = async (name: string, args: object): Promise<Post | null> => {
    const { data } = await db.rpc(name, { token, ...args }).select(COLUMNS).maybeSingle().throwOnError();
    return data && toPost(data as unknown as Row);
  };
  return {
    /** Throws when the token is wrong. */
    async check(): Promise<void> {
      await db.rpc("agent_check", { token }).throwOnError();
    },
    async list(): Promise<Post[]> {
      const { data } = await db.rpc("agent_list_posts", { token }).select(COLUMNS).throwOnError();
      return (data as unknown as Row[]).map(toPost);
    },
    get: (id: string) => one("agent_get_post", { post_id: id }),
    /** Always a draft. */
    create: (input: NewPost) =>
      insertWithSlug(input.title, (slug) =>
        db
          .rpc("agent_create_post", { token, new_post: { ...toRow(input), slug } })
          .select(COLUMNS)
          .single(),
      ),
    /** Does not change the status. */
    update: (id: string, input: Partial<PostInput>) =>
      one("agent_update_post", { post_id: id, changes: toRow(input) }),
    setPublished: (id: string, published: boolean) =>
      one("agent_set_published", { post_id: id, published }),
  };
}
