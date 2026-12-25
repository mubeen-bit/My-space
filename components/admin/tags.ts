import type { Tag } from "@/lib/types";

/** Every tag in the order of the buttons, with the places that show its posts. */
export const TAGS: Record<Tag, { label: string; places: string[] }> = {
  work: { label: "Work project", places: ["Portfolio, Work projects"] },
  personal: { label: "Personal project", places: ["Portfolio, Personal projects"] },
  learning: { label: "Learning", places: ["Home, Learnings line", "Portfolio, Learnings"] },
  achievement: { label: "Achievement", places: ["Portfolio, Achievements"] },
  book: { label: "Book", places: ["Home, Books line"] },
  adventure: { label: "Adventure", places: ["Home, Adventure line"] },
};
