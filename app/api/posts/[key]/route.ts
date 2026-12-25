import { revalidateTag } from "next/cache";
import { HttpError, readPostInput, requireAdmin, route } from "@/lib/api";
import { deletePost, getPostBySlug, POSTS_CACHE_TAG, updatePost } from "@/lib/posts";
import { isSlug, isUuid } from "@/lib/schema";

// Next allows one dynamic segment name per level, so [key] is the slug for GET (public
// links) and the post id for PATCH and DELETE.
type Context = RouteContext<"/api/posts/[key]">;

const notFound = () => new HttpError(404, "Post not found.");

async function readId({ params }: Context) {
  const { key } = await params;
  if (!isUuid(key)) throw new HttpError(400, "The post id must be a UUID.");
  return key;
}

export const GET = route(async (_request: Request, { params }: Context) => {
  const { key } = await params;
  const post = isSlug(key) ? await getPostBySlug(key) : null;
  if (!post) throw notFound();
  return Response.json({ post });
});

export const PATCH = route(async (request: Request, context: Context) => {
  const db = await requireAdmin(request);
  const id = await readId(context);
  const input = await readPostInput(request);
  if (Object.keys(input).length === 0) throw new HttpError(400, "Nothing to change.");
  const post = await updatePost(db, id, input);
  if (!post) throw notFound();
  revalidateTag(POSTS_CACHE_TAG, { expire: 0 });
  return Response.json({ post });
});

export const DELETE = route(async (request: Request, context: Context) => {
  const db = await requireAdmin(request);
  if (!(await deletePost(db, await readId(context)))) throw notFound();
  revalidateTag(POSTS_CACHE_TAG, { expire: 0 });
  return new Response(null, { status: 204 });
});
