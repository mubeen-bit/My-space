"use client";

import { useEffect, useRef } from "react";

/** Decorative looping video; stays on its first frame when reduced motion is on. */
export default function HeroVideo({
  src,
  className,
}: {
  src: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  // Played from here, not with autoPlay, which would start before the check.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (reduced.matches) video.pause();
      else video.play().catch(() => {}); // Autoplay blocked: first frame stays.
    };
    sync();
    reduced.addEventListener("change", sync);
    return () => {
      reduced.removeEventListener("change", sync);
      video.pause();
    };
  }, []);

  return (
    <video
      ref={ref}
      aria-hidden="true"
      src={src}
      muted
      loop
      playsInline
      preload="auto"
      className={className}
    />
  );
}
