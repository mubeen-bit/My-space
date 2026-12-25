import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { POSTS_CACHE_TAG } from "./posts";

/** Call after every write: the next visit waits for fresh data instead of getting the old page. */
export function expirePosts() {
  revalidateTag(POSTS_CACHE_TAG, { expire: 0 });
  // A page that was re-rendering during the write may have read the old posts and be stored
  // after the line above, so expire once more when such a render has finished.
  after(async () => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    revalidateTag(POSTS_CACHE_TAG, { expire: 0 });
  });
}
