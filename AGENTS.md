<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Optimise new videos, images and components, and ask first

Whenever you add or replace a video, image or component in this project:

1. Before finishing, read `docs/performance.md` and measure the file or page weight.
2. Tell the owner what can be optimised and what it saves, then **ask before applying it**. Never lower visible quality or downscale; prove any re-encode with SSIM/VMAF as that guide describes.
3. For video, check for black bars, that faces stay clear of the header and text on mobile and desktop, and that the clip's length matches its timing in the hero.
4. For components, check phone and desktop, light and dark, reduced motion, and that nothing traps scrolling.
