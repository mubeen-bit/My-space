"use client";

import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import { PlayButton, usePlayback } from "./playback";
import styles from "./Hero.module.css";

const clips = [
  { src: "/videos/home-1.mp4", seconds: 2.57 },
  { src: "/videos/home-2.mp4", seconds: 4 },
  { src: "/videos/home-3.mp4", seconds: 3.9 },
  { src: "/videos/home-4.mp4", seconds: 3.15 },
];

export default function Hero() {
  const [clip, setClip] = useState(0);
  const playback = usePlayback();
  const { playing } = playback;
  const videos = useRef<(HTMLVideoElement | null)[]>([]);

  // Started here rather than with autoPlay, so reduced motion keeps the first frame.
  useEffect(() => {
    if (!playing) {
      // All of them: the previous clip may still be fading out.
      for (const video of videos.current) video?.pause();
      return;
    }
    const next = (clip + 1) % clips.length;
    const video = videos.current[clip];
    const following = videos.current[next];
    if (!video || !following) return;
    video.muted = true; // React leaves the attribute out of the server HTML
    video.play().catch(() => {}); // Autoplay blocked: the still frames crossfade.

    // The next clip waits until this one has downloaded, so they never compete for bandwidth.
    const preloadNext = () => following.setAttribute("preload", "auto");
    if (video.networkState === HTMLMediaElement.NETWORK_IDLE) preloadNext();
    else video.addEventListener("suspend", preloadNext, { once: true });

    // After a pause the clip only has its remaining time left.
    const left = () => (clips[clip].seconds - video.currentTime) * 1000;
    let cancelled = false;
    let timer = setTimeout(advance, left());
    function advance() {
      // Loading held the clip up: let it finish.
      if (!video!.paused && !video!.ended && left() > 50) {
        timer = setTimeout(advance, left());
        return;
      }
      following!.muted = true;
      following!.currentTime = 0;
      // Fade only once the next clip is moving, never to an empty frame.
      following!
        .play()
        .catch(() => {})
        .then(() => {
          if (!cancelled) setClip(next);
        });
    }
    return () => {
      cancelled = true;
      clearTimeout(timer);
      video.removeEventListener("suspend", preloadNext);
    };
  }, [clip, playing]);

  return (
    <section id="top" className={`video-hero ${styles.hero}`}>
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
        <a href="#things" aria-label="Scroll down" className={`glass onvideo ${styles.down}`}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M6 13l6 6 6-6" />
          </svg>
        </a>
      </div>
      <div className={styles.controls}>
        <div aria-hidden="true" className={styles.dots}>
          {clips.map(({ src }, i) => (
            <span key={src} className={i === clip ? styles.current : undefined} />
          ))}
        </div>
        <PlayButton {...playback} />
      </div>
    </section>
  );
}
