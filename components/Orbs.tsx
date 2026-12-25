import type { CSSProperties } from "react";

const orbs: CSSProperties[] = [
  { width: 560, height: 560, left: -160, top: -140, background: "#F0B45A" },
  { width: 480, height: 480, right: -120, top: 300, background: "#C9CED6", animationDuration: "27s" },
  { width: 520, height: 520, left: "20%", top: 900, background: "#F6D28B", animationDuration: "19s" },
  { width: 500, height: 500, right: -100, top: 1500, background: "#F0B45A", animationDuration: "25s" },
  { width: 540, height: 540, left: -140, top: 2100, background: "#C9CED6" },
  { width: 500, height: 500, right: "10%", top: 2750, background: "#F6D28B", animationDuration: "28s" },
  { width: 520, height: 520, left: "5%", top: 3350, background: "#F0B45A", animationDuration: "20s" },
  { width: 460, height: 460, right: -80, top: 3800, background: "#C9CED6" },
];

export default function Orbs() {
  return orbs.map((style, i) => (
    <div key={i} aria-hidden="true" className="orb" style={style} />
  ));
}
