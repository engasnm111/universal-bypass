# Release Notes

Curated, version-specific release highlights are maintained in this file. Every GitHub Release reads its `## Highlights` section from the matching `### What's new in vX.Y.Z` heading below via `scripts/release-notes.mjs`.

Keep entries factual and omit specific third-party streaming website domains or URLs.

### What's new in v1.7.2

- **Release-gated Tampermonkey auto-updates.** Point `@updateURL` and `@downloadURL` in the generated userscript to `releases/latest/download/video-ad-skipper.user.js` so users update only when a new GitHub Release is published instead of tracking `main` commits directly.
- **Aligned 1-click install links.** Update both English and Thai README Quick Use links to use the latest GitHub Release userscript asset.
- **Automated metadata verification.** Add unit test assertions ensuring `@updateURL` and `@downloadURL` stay pinned to the latest release URL.

### What's new in v1.7.1

- **Redesigned app logo and transparent squircle icons.** Replace the extension icons (`16`, `48`, and `128` px) with a transparent-corner cyan-violet shield mark and add `assets/logo.png` (`512x512` RGBA) for repository branding.
- **Userscript `@icon` metadata.** Wire `@icon` into `scripts/sync-userscript.mjs` so Tampermonkey displays the new icon in its dashboard.
- **Top-of-page bilingual Quick Use guide.** Place the centered logo header and click-by-click Quick Use steps at the very top of both `README.md` and `README.th.md`.

### What's new in v1.7.0

- **Pre-video interstitial and ad-fragment blocking.** Dismiss `#banners` interstitial modals and floating banner close buttons before `<video>` mounts, schedule an 80ms quick recheck for sequential pre-roll queues, and intercept `/ads/player-*.html` ad-slot fragment requests with empty `200 OK` HTML responses in both `fetch` and `XMLHttpRequest`.
- **Reused overlay protection and safe banner collapsing.** Re-evaluate `<a>` overlays whenever `href` or `display` mutates, collapse ad-only wrappers only when no non-ad links or prose text exist outside the link, expand hostname-only ad/shortlink blocking, and add CSS hiding rules for floating/static banner rails without touching player facade containers.
- **Safer playback controls and finite duration guard.** Add `SKIP_NON_AD_RE` so seek/chapter controls (`Skip forward`, `Skip backward`, `Skip Intro`) and accessibility links are never clicked, unlock disabled `button#skip` countdown buttons, and guard `currentTime = duration` with `Number.isFinite(v.duration)`.
- **Single-source userscript sync, reproducible packaging, and CI/CD.** Add `scripts/sync-userscript.mjs`, pure-Node POSIX ZIP packaging (`scripts/package-extension.mjs`) with `SHA256SUMS.txt`, a 17-case unit and simulated DOM test suite (`tests/engine.test.mjs`), bilingual READMEs, and GitHub Actions CI/Release workflows.
