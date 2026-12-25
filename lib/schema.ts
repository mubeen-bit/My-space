import type { Post, Tag } from "./types";

export type PostInput = Omit<Post, "id" | "slug">;
export type FieldErrors = Record<string, string>;

const TAGS = Object.keys({
  book: true,
  adventure: true,
  learning: true,
  work: true,
  personal: true,
  achievement: true,
} satisfies Record<Tag, true>);

export const isTag = (value: unknown): value is Tag => TAGS.includes(value as string);

/** Same format as the posts_slug_format check in supabase/schema.sql. */
export const isSlug = (value: string) =>
  value.length <= 100 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);

export const isUuid = (value: string) =>
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export function slugify(title: string): string {
  return (
    title
      .normalize("NFKD")
      .replace(/\p{M}/gu, "") // "é" becomes "e"
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 80)
      .replace(/^-|-$/g, "") || "post"
  );
}

// Postgres text cannot hold NUL.
const isText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max && !value.includes("\0");

const text = (max: number) => (value: unknown) =>
  isText(value, max) ? null : `Must be text of at most ${max} characters.`;

function isDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // The round trip rejects days like 2026-02-30.
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Only our own bucket: next/image does not load any other host. */
function isImage(value: unknown) {
  const bucket = new URL("/storage/v1/object/public/images/", process.env.NEXT_PUBLIC_SUPABASE_URL)
    .href;
  return (
    typeof value === "string" &&
    value.startsWith(bucket) &&
    /^[\w-]+\.\w+$/.test(value.slice(bucket.length))
  );
}

/** Each check returns the problem, or null when the value is fine. */
const checks: Record<keyof PostInput, (value: unknown) => string | null> = {
  title: (v) => (isText(v, 200) && v.trim() ? null : "Must be text of 1 to 200 characters."),
  tags: (v) =>
    Array.isArray(v) && v.every(isTag) && new Set(v).size === v.length
      ? null
      : `Must be a list without repeats of: ${TAGS.join(", ")}.`,
  summary: text(500),
  label: text(200),
  body: text(200_000),
  tech: (v) =>
    Array.isArray(v) && v.length <= 20 && v.every((t) => isText(t, 50) && t.trim())
      ? null
      : "Must be a list of at most 20 texts of 1 to 50 characters.",
  image: (v) => (v === null || isImage(v) ? null : "Must be null or a URL returned by /api/uploads."),
  eventDate: (v) => (isDate(v) ? null : "Must be a date like 2026-01-31."),
  status: (v) => (v === "draft" || v === "published" ? null : 'Must be "draft" or "published".'),
};

/** Checks the given fields only; what may be missing is up to the caller. */
export function validatePost(
  input: unknown,
): { value: Partial<PostInput> } | { errors: FieldErrors } {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { errors: { body: "Must be a JSON object." } };
  }
  const errors: FieldErrors = {};
  for (const [field, value] of Object.entries(input)) {
    const problem = Object.hasOwn(checks, field)
      ? checks[field as keyof PostInput](value)
      : "Unknown field.";
    if (problem) errors[field] = problem;
  }
  if (Object.keys(errors).length > 0) return { errors };
  const value = { ...input } as Partial<PostInput>;
  if (value.title) value.title = value.title.trim();
  return { value };
}
