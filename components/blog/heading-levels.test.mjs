// Run: node components/blog/heading-levels.test.mjs
import assert from "node:assert/strict";
import { headingLevels } from "./heading-levels.ts";

const levels = (...depths) => {
  const children = depths.map((depth) => ({ type: "heading", depth }));
  headingLevels()({ type: "root", children });
  return children.map((h) => h.depth);
};
assert.deepEqual(levels(1, 2, 2, 1), [2, 3, 3, 2]);
assert.deepEqual(levels(2, 3, 2), [2, 3, 2]);
assert.deepEqual(levels(2, 4, 4, 3), [2, 3, 3, 3]);
assert.deepEqual(levels(3, 2, 1), [2, 2, 2]);
assert.deepEqual(levels(1, 2, 3, 4, 5, 6), [2, 3, 4, 5, 6, 6]);
console.log("ok");
