# Performance notes

Rule: make pages lighter with no visible quality drop. Never downscale a video.

## How it was measured

Production build (`npx next build && npx next start -p 3297`), driven by Playwright in Chrome, median of 3 fresh
visits. Desktop: 1440x900, 10 Mbps, 40 ms. Mobile: 390x844, 4 Mbps, 100 ms, CPU slowed 4x. Recorded per visit:
bytes received in 20 s, LCP, and `waiting` events on the videos.

| Page | Transferred in 20 s | LCP | `waiting` events |
|---|---|---|---|
| `/` desktop | 9.48 -> 6.20 MB | 676 -> 508 ms | 11 -> 8 |
| `/` mobile | 9.48 -> 6.20 MB | 1444 -> 1176 ms | 25 -> 12 |
| `/portfolio` | 2.51 MB, unchanged | unchanged within noise | 4, unchanged |

About 8 (`/`) and 4 (`/portfolio`) `waiting` events are normal clip starts and loops. LCP varies by up to 70 ms
between runs. Tested in desktop Chrome only, not in Safari or on a real phone.

## What was done and why

- **One download at a time** (`components/home/Hero.tsx`). The next clip loads after the current one fires
  `suspend` (download finished). `canplaythrough` fired too early, so clips still competed for bandwidth.
- **Fade only when the next clip is playing**, so a slow connection never fades to an empty frame.
- **`home-2.mp4` trimmed**, 4.52 -> 1.98 MB. Only about 5.2 s is shown (4 s plus the 1.2 s fade). The kept frames
  are bit-identical. To show more of it, restore the longer file from git history.
- **`home-1.mp4` re-encoded** at the same 1080p, 2.53 -> 1.79 MB. SSIM 0.9935 (worst frame 0.9915), VMAF 97.5.

## Commands

Remux without re-encoding: drops audio and metadata, and puts the index first so playback can start early.

```sh
ffmpeg -i in.mp4 -c copy -an -map_metadata -1 -movflags +faststart out.mp4
```

Trim without re-encoding. Keep the time shown plus the 1.2 s fade and a little spare:

```sh
ffmpeg -i in.mp4 -t 5.6 -c copy -an -map_metadata -1 -movflags +faststart out.mp4
```

Check that a trim is identical: the shorter list must match the start of the longer one.

```sh
ffmpeg -v error -i in.mp4 -f framemd5 in.md5
ffmpeg -v error -i out.mp4 -f framemd5 out.md5
```

Re-encode, only if the bitrate is high (`home-1` was 7.9 Mbps):

```sh
ffmpeg -i in.mp4 -an -c:v libx264 -preset veryslow -crf 20 -pix_fmt yuv420p -movflags +faststart out.mp4
```

Compare with the source, new file first. `ssim.log` lists every frame:

```sh
ffmpeg -i out.mp4 -i in.mp4 -lavfi "[0][1]ssim=stats_file=ssim.log" -f null -
ffmpeg -i out.mp4 -i in.mp4 -lavfi "[0][1]libvmaf" -f null -
```

Keep a re-encode only if SSIM is at least 0.99 **and** the file is smaller. Otherwise keep the original.

## Tried or considered, and rejected

- **Re-encoding `home-2`, `home-3` and `home-4`:** larger than the current files at CRF 16, 18 and 20.
- **Re-encoding `portfolio.mp4`:** larger at CRF 16 and 18. CRF 20 with `-preset veryslow`, made from the source
  video, passed the check (SSIM 0.9947, 2.23 -> 2.00 MB) but is not applied yet: an open option.
- **Poster images:** the first video frame is only 47-78 KB, so a poster is unlikely to arrive sooner and could
  show a visible swap. Not built or timed.
- **Long browser caching for `/videos`:** repeat visits already transfer under 10 KB, and the filenames do not
  change, so visitors could keep an old video after a swap.
- **Removing the glass blur:** scrolling already ran at 54-60 fps, and it would change the design.
- **Pausing the video off screen, or stopping the background shapes:** no measurable saving.

## Known issue: home-3 and home-4 timing

In the `clips` list in `Hero.tsx`, `home-3` is set to 3.9 s but lasts 3.17 s, so it freezes for about 0.7 s.
`home-4` is set to 3.15 s but lasts 3.9 s, so its end is cut. The two numbers look swapped. Not changed, because it
alters what visitors see: ask the owner first.

## Checklist for new work

Ask the owner before anything that changes quality, length or look.

**Video**
- [ ] Keep the original outside `public/`, and never downscale.
- [ ] Check it: `ffprobe -show_entries stream=codec_name,width,height,bit_rate:format=duration,size in.mp4`
- [ ] Remux, and trim what is never shown.
- [ ] Bitrate above about 4 Mbps: offer a re-encode, and keep it only if it passes the check above.
- [ ] Home clip: set `seconds` in `Hero.tsx` to no more than the file's length.
- [ ] Only the first visible video uses `preload="auto"`. The rest use `preload="none"` until needed.

**Image**
- [ ] Use `next/image` with a correct `sizes`.

**Component**
- [ ] Keep it a server component unless it needs state, effects or events.
- [ ] Animate `transform`, `translate`, `scale` or `opacity`, and respect `prefers-reduced-motion`.
- [ ] Use blur sparingly: `backdrop-filter` is the largest scrolling cost measured here.
- [ ] No new dependency for something a few lines or CSS can do.

**Before finishing**
- [ ] `npx tsc --noEmit`, `npx eslint .`, `npx next build`, `node --test components/**/*.test.mjs lib/*.test.mjs`
- [ ] Compare bytes and screenshots before and after, on desktop and mobile sizes.
