import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { HttpError, readPostInput, requireAdmin, route } from "@/lib/api";
import { createPost, getPosts, POSTS_CACHE_TAG } from "@/lib/posts";
import { isTag } from "@/lib/schema";

/** Published posts: ?tag=book&page=2, both optional. */
export const GET = route(async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const tag = params.get("tag") ?? undefined;
  const page = params.get("page") ?? "1";
  if (tag !== undefined && !isTag(tag)) throw new HttpError(400, "Unknown tag.");
  if (!/^[1-9]\d{0,3}$/.test(page)) throw new HttpError(400, "page must be from 1 to 9999.");
  return Response.json(await getPosts({ tag, page: Number(page) }));
});

export const POST = route(async (request: NextRequest) => {
  const db = await requireAdmin(request);
  const { title, ...rest } = await readPostInput(request);
  if (!title) throw new HttpError(400, "Some fields are not valid.", { title: "Required." });
  const post = await createPost(db, { ...rest, title });
  // expire: 0 makes the next visit wait for fresh data instead of getting the old page.
  revalidateTag(POSTS_CACHE_TAG, { expire: 0 });
  return Response.json({ post }, { status: 201 });
});
