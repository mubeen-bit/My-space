// Run: node components/home/journey-path.test.mjs
import assert from "node:assert/strict";
import { horizontalPath, verticalPath } from "./journey-path.ts";

for (const n of [0, 1, 2, 10, 40]) {
  for (const p of [horizontalPath(n), verticalPath(n, 148)]) {
    assert.equal(p.dots.length, n + 1);
    assert.equal(p.line.split(" C ").length - 1, n);
    const at = ({ x, y }) => `${x} ${y}`;
    if (n) assert.ok(p.line.endsWith(at(p.dots[1])), "line ends at the newest post");
    assert.ok(p.tail.endsWith(at(p.dots[0])), "tail ends at the marker");
    for (const d of p.dots) assert.ok(d.x > 0 && d.x < p.width && d.y > 0 && d.y < p.height);
  }
}
// The design's 10-book line.
const books = horizontalPath(10);
assert.equal(books.width, 2420);
assert.deepEqual(books.dots[1], { x: 330, y: 340 });
assert.deepEqual(books.dots[10], { x: 2310, y: 220 });
console.log("ok");
