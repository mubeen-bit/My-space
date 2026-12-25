export type Tag =
  | "book"
  | "adventure"
  | "learning"
  | "work"
  | "personal"
  | "achievement";

export type Post = {
  id: string;
  slug: string;
  title: string;
  /** Empty: the post shows only in the blog. */
  tags: Tag[];
  summary: string;
  /** Author, company or college line. */
  label: string;
  /** Markdown, may be empty. */
  body: string;
  tech: string[];
  image: string | null;
  /** ISO date; decides the order everywhere. */
  eventDate: string;
  status: "draft" | "published";
};

/**
 * The small line on a card: "label · 2026", or "label · March 2026" with `month`.
 * Sample labels like "[COMPANY] · [YEAR]" already hold their date placeholder and
 * are returned as they are, so their made-up sort dates never show.
 */
export function postMeta({ label, eventDate }: Post, month = false): string {
  if (label.includes("[")) return label;
  const date = new Date(eventDate).toLocaleDateString("en", {
    year: "numeric",
    month: month ? "long" : undefined,
    timeZone: "UTC",
  });
  return label ? `${label} · ${date}` : date;
}
