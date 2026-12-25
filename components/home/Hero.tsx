"use client";

import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import styles from "./Hero.module.css";

const clips = [
  { src: "/videos/home-1.mp4", seconds: 2.57 },
  { src: "/videos/home-2.mp4", seconds: 4 },
  { src: "/videos/home-3.mp4", seconds: 3.9 },
  { src: "/videos/home-4.mp4", seconds: 3.15 },
];

export default function Hero() {
  const [clip, setClip] = useState(0);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);

  // Started here rather than with autoPlay, so reduced motion keeps the first frame.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = (clip + 1) % clips.length;
    const video = videos.current[clip];
    if (video) {
      video.muted = true; // React leaves the attribute out of the server HTML
      video.currentTime = 0;
      video.play().catch(() => {}); // Autoplay blocked: the still frames crossfade.
    }
    videos.current[next]?.setAttribute("preload", "auto");
    const timer = setTimeout(() => setClip(next), clips[clip].seconds * 1000);
    return () => clearTimeout(timer);
  }, [clip]);

  return (
    <section id="top" className={styles.hero}>
      {clips.map(({ src }, i) => (
        <video
          key={src}
          ref={(el) => {
            videos.current[i] = el;
          }}
          aria-hidden="true"
          src={src}
          muted
          playsInline
          preload={i === 0 ? "auto" : "none"}
          className={`${styles.video} ${i === clip ? styles.shown : ""}`}
        />
      ))}
      <div aria-hidden="true" className={styles.scrim} />
      <Header active="/" />
      <div className={styles.body}>
        <h1>Hi, this is Mubeen&apos;s Space.</h1>
        <p>I love learning and living every moment of life.</p>
        <a href="#things" aria-label="Scroll down" className={`glass ${styles.down}`}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M6 13l6 6 6-6" />
          </svg>
        </a>
      </div>
      <div aria-hidden="true" className={styles.dots}>
        {clips.map(({ src }, i) => (
          <span key={src} className={i === clip ? styles.current : undefined} />
        ))}
      </div>
    </section>
  );
}
