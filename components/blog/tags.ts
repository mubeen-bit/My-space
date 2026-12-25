import type { Tag } from "@/lib/types";

/** Reader-facing tag names, in the order the filter shows them. */
export const tagLabels: Record<Tag, string> = {
  work: "Work",
  personal: "Personal",
  learning: "Learning",
  achievement: "Achievement",
  book: "Book",
  adventure: "Adventure",
};

export function blogUrl(tag?: Tag, page = 1) {
  const query = new URLSearchParams();
  if (tag) query.set("tag", tag);
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `/blog?${query}` : "/blog";
}
