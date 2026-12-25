"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { PlayButton, usePlayback } from "@/components/home/playback";

/** Decorative looping video behind `children`, with its Pause button after them. */
export default function HeroVideo({
  src,
  className,
  buttonClassName,
  children,
}: {
  src: string;
  className?: string;
  buttonClassName?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const playback = usePlayback();

  // Played from here, not with autoPlay, which would ignore reduced motion.
  useEffect(() => {
    const video = ref.current;
    if (!video || !playback.playing) return;
    video.play().catch(() => {}); // Autoplay blocked: first frame stays.
    return () => video.pause();
  }, [playback.playing]);

  return (
    <>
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
      {children}
      <PlayButton {...playback} className={buttonClassName} />
    </>
  );
}
