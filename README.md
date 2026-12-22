# Universal Video Ad Skipper & Cleaner

**English** | [ภาษาไทย](README.th.md)

[![CI](https://github.com/engasnm111/universal-bypass/actions/workflows/ci.yml/badge.svg)](https://github.com/engasnm111/universal-bypass/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/engasnm111/universal-bypass)](https://github.com/engasnm111/universal-bypass/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Browser extension (Manifest V3) and Tampermonkey userscript that skips pre-roll video ads, bypasses anti-adblock walls, intercepts ad-slot fragments and VAST requests, hides gambling banners, and blocks popups on streaming sites.

## Features

- Skips pre-roll video ads immediately by stripping ad schedules, mocking VAST/VMAP responses, unlocking disabled countdown buttons, and fast-forwarding short ad clips.
- Runs in the `MAIN` world across nested iframes (`all_frames: true` and `match_about_blank: true` in the extension) at `document_start`.
- Bypasses pre-video banner interstitial modals and closes floating banner controls before the `<video>` element mounts.
- Intercepts dynamic HTML ad-slot fragments (`/ads/player-*.html`), VAST/VMAP endpoints, JSON ad endpoints, and anti-adblock probe scripts with empty `200 OK` responses in both `fetch` and `XMLHttpRequest`.
- Bypasses DeBlocker-style anti-adblock walls by locking detector flags, inserting the expected bait element, neutralizing DevTools detector globals, and removing modal/blur classes.
- Hides banner rails, promo boxes, floating side/bottom ad bars, and static banner wrappers while leaving player facade elements intact.
- Matches ad and shortlink targets by hostname instead of URL substrings, re-checks reused overlay anchors when `href` or `display` changes, and blocks matching `window.open` popups.
- Leaves pages without `<video>` untouched during skip-button scanning and skips accessibility links (`Skip to content`) and media seek/chapter controls (`Skip forward`, `Skip backward`, `Skip Intro`).
- Ships both a Manifest V3 extension and a synchronized Tampermonkey userscript built from the same source files.

## Supported player and ad patterns

| Pattern | Typical ad behavior | How this project handles it |
| :--- | :--- | :--- |
| Multi-clip pre-roll playlist wrappers | Banner interstitial modal, sequential sponsor MP4 clips, reused click-jacking overlay (`#click`), disabled countdown button (`#skip`) | Closes `#banners` interstitials before `<video>` mounts, re-hides mutated overlay links, clears `disabled` on `#skip`, fast-forwards ad clips, and schedules an 80ms recheck |
| JWPlayer VAST and preroll setups | `advertising`, `adschedule`, and `schedule` config blocks, VAST XML tags, `adPlay` events | Wraps `window.jwplayer` with a `Proxy`, strips ad configs during `setup()`, triggers `complete` on ad sources, and calls `skipAd()` on ad events |
| Protocol-based VAST / VMAP players | Requests containing VAST/VMAP/ad-tag path segments or query keys | Responds with empty `<VAST version="3.0"></VAST>` XML or parsed `Document` based on `responseType` while leaving `arraybuffer` and `blob` untouched |
| Dynamic HTML ad-slot loaders | `fetch` or XHR requests to `/ads/player-*.html` that populate header, footer, side, or under-player banner grids | Returns empty `200 OK` `text/html` responses so page loaders remove empty slots, backed by CSS hiding rules |
| JSON API ad endpoints and preroll flags | Pre-playlist global flag and known video ad API endpoints | Locks `PLAYER_PRE_PLAYLIST_ENABLED` to `false` and returns empty `{}` JSON responses for matching endpoints |
| Banner rails, promo boxes, and static wrappers | Floating left/right/bottom bars, header banner grids, under-player promo boxes, gambling/shortlink banners | Hides known ad containers with CSS and collapses empty ad-only wrappers when every link targets a blocked host and no prose text exists outside the link |
| Anti-adblock and anti-DevTools walls | `mdpDeBlocker` blur modals, `adsbygoogle.js` probes, `devtoolsDetector` redirects | Locks `mdpDeBlockerDestroyer` to `true`, creates `#mdp-deblocker-ads`, stubs `devtoolsDetector`, spoofs probe requests, and clears modal/blur state |
| Direct HLS / custom players with zero ads | Main stream loads in a facade or nested iframe with seek/chapter skip buttons | Never hides facade containers and ignores playback controls (`Skip forward`, `Skip back`, `Skip Intro`) and accessibility skip links |

## Installation

### Browser extension (Chrome, Edge, Brave, Opera)

1. Download `universal-bypass-extension-vX.Y.Z.zip` from the [latest release](https://github.com/engasnm111/universal-bypass/releases/latest) and extract it to a permanent folder.
   - If you cloned the repository instead, use the `extension` folder directly.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the folder that contains `manifest.json`.
   - Select the extracted folder with `manifest.json` at its root, not the `.zip` file itself.

### Tampermonkey / Violentmonkey userscript

- Direct install URL: [video-ad-skipper.user.js](https://raw.githubusercontent.com/engasnm111/universal-bypass/main/userscript/video-ad-skipper.user.js)
- Manual install:
  1. Open the Tampermonkey dashboard and create a new script (`+`).
  2. Replace the entire template with the contents of [`userscript/video-ad-skipper.user.js`](userscript/video-ad-skipper.user.js).
  3. Confirm the last line is `})();` and save.

The userscript includes `@updateURL` and `@downloadURL` pointing to `main`, so Tampermonkey can check for updates automatically.

### Android

Stock Chrome and Edge on Android do not support loading unpacked extensions. Use a Chromium-based browser with extension or userscript support (Chromium 111 or newer is required for `world: "MAIN"`).

- **As an unpacked extension:** download and extract the release `.zip`, open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and pick the extracted folder containing `manifest.json`. Selecting the `.zip` file directly will fail. Some mobile browsers unload temporary unpacked extensions after restart.
- **Via Tampermonkey (5.3+):** enable **Developer mode** in the browser extension page, enable **Allow User Scripts** in Tampermonkey settings, and install from the direct raw URL or paste the file contents into a new script. Userscripts cannot replicate `match_about_blank`, so the unpacked extension handles nested `about:blank` iframes more reliably.

## Development and testing

Requires Node.js 22+ (no external npm dependencies).

```bash
npm run sync        # Regenerate userscript/video-ad-skipper.user.js from extension/
npm run check:sync  # Fail if extension/ and userscript/ are out of sync
npm test            # Run unit and simulated DOM tests for both extension and userscript
npm run verify      # Run check:sync and test
npm run package     # Build dist/ zip, userscript copy, and SHA256SUMS.txt
```

GitHub Actions runs `check:sync`, `test`, `package`, and `unzip -t` on pushes and pull requests to `dev` and `main`. Pushing a `vX.Y.Z` tag that matches `extension/manifest.json` triggers the release workflow to publish the extension zip, userscript, and checksum file.

## Project structure

```text
universal-bypass/
├── .github/workflows/
│   ├── ci.yml                       # Sync check, tests, and zip verification
│   └── release.yml                  # Automated GitHub Release publishing on v*.*.* tags
├── extension/                       # Manifest V3 browser extension
│   ├── manifest.json                # Extension manifest (all_frames, MAIN world)
│   ├── content.js                   # Core bypass, interception, and cleanup logic
│   ├── styles.css                   # CSS hiding rules for ad overlays and banners
│   └── icons/                       # Extension icons (16, 48, 128)
├── scripts/
│   ├── sync-userscript.mjs          # Builds userscript from extension sources
│   └── package-extension.mjs        # Builds reproducible zip and SHA256SUMS.txt
├── tests/
│   └── engine.test.mjs              # Unit, network mock, DOM simulation, and packaging tests
├── userscript/
│   └── video-ad-skipper.user.js     # Generated standalone userscript
├── package.json                     # Zero-dependency npm scripts
├── LICENSE                          # MIT License
├── README.md                        # English documentation (default)
└── README.th.md                     # Thai documentation
```

## How it works

1. **Early `MAIN` world injection:** Both `styles.css` and `content.js` run at `document_start` inside the page JavaScript context and all frames before player scripts initialize.
2. **Global hooks:** Locks `mdpDeBlockerDestroyer` and `PLAYER_PRE_PLAYLIST_ENABLED`, stubs `devtoolsDetector`, creates the `#mdp-deblocker-ads` bait element, and wraps `window.jwplayer` via `Proxy`.
3. **Network neutralization:** Patches `window.fetch` and `XMLHttpRequest` to return empty `200 OK` responses for ad-slot HTML fragments, anti-adblock probes, VAST/VMAP tags, and known video ad APIs with `responseType`-aware bodies.
4. **Pre-video and active-video cleanup:** Dismisses `#banners` interstitial modals and banner close buttons even before `<video>` appears, re-evaluates reused overlay links when `href` or `display` changes, collapses ad-only wrappers safely, clicks non-seek skip buttons, and fast-forwards finite-duration ad videos.
5. **Hostname-scoped popup blocking:** Intercepts `window.open` and link hiding using exact hostname and label matching so normal links containing words like `bet` or `slot` in their path or query string remain intact.

## License

Licensed under the [MIT License](LICENSE).
