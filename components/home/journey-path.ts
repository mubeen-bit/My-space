/** Geometry of a journey line. `dots` run newest first; dots[0] is the "next one goes here" marker. */
export type Point = { x: number; y: number };
export type Path = { line: string; tail: string; dots: Point[] };

const LOOP = 220;
/** Space from the marker to the newest post on mobile, where it needs no card's height. */
const LEAD = 80;

/** Curves from `start` through the oldest dot to the newest, plus a tail on to the marker. */
function trace(start: Point, dots: Point[], curve: (a: Point, b: Point) => string): Path {
  let prev = start;
  let line = `M ${start.x} ${start.y}`;
  for (const dot of dots.slice(1).reverse()) {
    line += curve(prev, dot);
    prev = dot;
  }
  return { line, tail: `M ${prev.x} ${prev.y}${curve(prev, dots[0])}`, dots };
}

/** Desktop: right to left, so the newest post is visible without scrolling. */
export function horizontalPath(count: number, photos: boolean) {
  // Heights of the dots. A card hangs below a high one and stands above a low one.
  const [high, low, height] = photos ? [220, 340, 540] : [150, 270, 420];
  const width = LOOP * (count + 1);
  // Alternate from the oldest dot, so a new post never flips the existing ones.
  const dots = Array.from({ length: count + 1 }, (_, i) => ({
    x: LOOP * (i + 0.5),
    y: (count - i) % 2 ? low : high,
  }));
  const path = trace({ x: width, y: (high + low) / 2 }, dots, (a, b) => {
    const mx = (a.x + b.x) / 2;
    return ` C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
  });
  return { ...path, width, height };
}

/** Mobile: bottom to top, `step` px per post. */
export function verticalPath(count: number, step: number) {
  const dots = Array.from({ length: count + 1 }, (_, i) => ({
    x: i % 2 ? 18 : 44,
    y: i ? 24 + LEAD + step * (i - 1) : 24,
  }));
  const start = { x: 31, y: dots[count].y + 70 };
  const path = trace(start, dots, (a, b) => {
    const my = (a.y + b.y) / 2;
    return ` C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`;
  });
  return { ...path, width: 62, height: count ? LEAD + step * count : start.y };
}
