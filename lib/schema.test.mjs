// Run: node lib/schema.test.mjs
import assert from "node:assert/strict";
import { isSlug, isUuid, slugify, validatePost } from "./schema.ts";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
const bucket = "https://x.supabase.co/storage/v1/object/public/images/";

assert.equal(slugify("The Subtle Art of Not Giving a F*ck"), "the-subtle-art-of-not-giving-a-f-ck");
assert.equal(slugify("  Café & Crème!  "), "cafe-creme");
assert.equal(slugify("日本"), "");
for (const t of ["a".repeat(79) + " bcd", "Ünï 9"]) assert.ok(isSlug(slugify(t)), t);
assert.ok(isUuid(crypto.randomUUID()) && !isUuid("x") && !isSlug("a--b") && !isSlug("../a"));
assert.ok(isSlug("a".repeat(200)) && !isSlug("a".repeat(201)));

const good = {
  title: "T", tags: ["book", "work"], summary: "", label: "", body: "# hi", tech: ["AWS"],
  image: `${bucket}a-1.png`, eventDate: "2024-02-29", status: "published",
};
assert.deepEqual(validatePost(good), { value: good });
assert.deepEqual(validatePost({ title: " T ", image: null }), { value: { title: "T", image: null } });

assert.deepEqual(validatePost({ body: " \n\t" }), { value: { body: "" } });
assert.deepEqual(Object.keys(validatePost(JSON.parse('{"__proto__":1}')).errors), ["__proto__"]);

const bad = {
  title: [" ", 1, null, "x".repeat(201), "a\0", "a\ud800"],
  tags: ["book", ["nope"], ["book", "book"], [["book"]], null],
  summary: ["x".repeat(501), null],
  tech: ["AWS", [""], [null], ["\udc00"], Array(21).fill("x")],
  image: ["", "https://evil.com/a.png", `${bucket}../../x.png`, `${bucket}a.png?x`, "javascript:1"],
  eventDate: ["2026-02-30", "2026-1-1", "today", "", null, "2026-01-01T00:00:00Z"],
  status: ["live", null, true],
  id: ["x"], slug: ["x"], constructor: ["x"], toString: ["x"],
};
for (const [field, values] of Object.entries(bad))
  for (const value of values)
    assert.deepEqual(Object.keys(validatePost({ [field]: value }).errors ?? {}), [field], `${field}: ${value}`);
for (const input of [null, [], "x", 1]) assert.ok("errors" in validatePost(input));
console.log("ok");
