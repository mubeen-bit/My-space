"use client";

import { useState, useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * Whether a hero video should play: off with reduced motion, until the visitor chooses.
 * A choice only counts under the setting it was made with, so turning reduced motion on
 * stops a video that was started by hand.
 */
export function usePlayback() {
  const reduced = useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => true, // Nothing plays until the preference is known.
  );
  const [choice, setChoice] = useState<{ playing: boolean; reduced: boolean } | null>(null);
  const playing = choice?.reduced === reduced ? choice.playing : !reduced;
  return { playing, toggle: () => setChoice({ playing: !playing, reduced }) };
}

export function PlayButton({
  playing,
  toggle,
  className = "",
}: ReturnType<typeof usePlayback> & { className?: string }) {
  return (
    <button
      type="button"
      aria-label={playing ? "Pause video" : "Play video"}
      onClick={toggle}
      className={`glass onvideo iconbtn ${className}`}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d={playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5l11 7-11 7z"} />
      </svg>
    </button>
  );
}
