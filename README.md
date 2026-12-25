<div align="center">
  <img src="assets/logo.png" alt="Universal Video Ad Skipper &amp; Cleaner Logo" width="128" height="128" />
  <h1>Universal Video Ad Skipper &amp; Cleaner</h1>
  <p><strong>English</strong> | <a href="README.th.md">ภาษาไทย</a></p>
  <p>
    <a href="https://github.com/engasnm111/universal-bypass/actions/workflows/ci.yml"><img src="https://github.com/engasnm111/universal-bypass/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/engasnm111/universal-bypass/releases/latest"><img src="https://img.shields.io/github/v/release/engasnm111/universal-bypass" alt="Latest Release" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
  </p>
  <p>Browser extension (Manifest V3) and Tampermonkey userscript that skips pre-roll video ads, bypasses anti-adblock walls, intercepts ad-slot fragments and VAST requests, hides gambling banners, and blocks popups on streaming sites.</p>
</div>

## Quick use

[![Open Install Wizard](https://img.shields.io/badge/Open-Install_Wizard-0369A1)](https://engasnm111.github.io/universal-bypass/)
[![Install Userscript](https://img.shields.io/badge/Install-Userscript_1--Click-brightgreen)](https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js)
[![Download Extension ZIP](https://img.shields.io/badge/Download-Extension_ZIP-blue)](https://github.com/engasnm111/universal-bypass/releases/latest)

**Guided web installer:** [engasnm111.github.io/universal-bypass](https://engasnm111.github.io/universal-bypass/) (auto-detects your browser and walks through each click)

### Option 1: 2-click install with Tampermonkey (fastest, auto-updates on new GitHub Releases)

1. Install Tampermonkey on [Chrome / Brave / Opera](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo), [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd), or [Firefox](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/).
2. Click [Install video-ad-skipper.user.js](https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js).
3. Click **Install** in the Tampermonkey tab. Done.

> On Tampermonkey 5.3+ (Chrome/Edge/Brave/Opera), if scripts do not run, turn on **Developer mode** (`chrome://extensions` or `edge://extensions`) and **Allow User Scripts** in Tampermonkey's extension details. Firefox does not require this extra toggle.

<details>
<summary>Manual copy-paste install</summary>

1. Open the Tampermonkey dashboard and create a new script (`+`).
2. Replace the entire template with the contents of [`userscript/video-ad-skipper.user.js`](userscript/video-ad-skipper.user.js).
3. Confirm the last line is `})();` and save.

</details>

### Option 2: Browser extension (no Tampermonkey, best iframe coverage)

1. Open [Latest Release](https://github.com/engasnm111/universal-bypass/releases/latest) and click `universal-bypass-extension-vX.Y.Z.zip` to download.
2. Right-click the ZIP file and click **Extract All** to a permanent folder.
3. Open `chrome://extensions` (Chrome/Brave) or `edge://extensions` (Edge) and switch **Developer mode** ON.
4. Click **Load unpacked** and choose the extracted folder containing `manifest.json` (not the `.zip` file). Done.

### Option 3: Android (browsers with extension support)

1. Stock Chrome and Edge on Android do not support extensions. Install one of these from Google Play: [Titanium Browser](https://play.google.com/store/apps/details?id=com.jqssun.titanium), [Microsoft Edge Canary](https://play.google.com/store/apps/details?id=com.microsoft.emmx.canary), [Firefox](https://play.google.com/store/apps/details?id=org.mozilla.firefox), or [Quetta Browser](https://play.google.com/store/apps/details?id=net.quetta.browser).
2. Install Tampermonkey inside that browser and open the 1-click userscript link above (works on all four, including Firefox for Android), OR extract the release `.zip` and tap **Load unpacked** in `chrome://extensions` (or `edge://extensions` on Edge Canary) with **Developer mode** on.
3. Some mobile browsers unload temporary unpacked extensions when closed, so Tampermonkey is the easiest option for long-term use.

### Option 4: iOS / iPadOS (Safari)

> On iPhone and iPad, Chrome and Edge do not support browser extensions. Use **Safari** with one of the userscript runner apps below.
>
> **Important:** Turning on the toggle inside Safari's **Manage Extensions** menu is not enough for cross-origin video player iframes. Always open **Settings → Apps → Safari → Extensions → [App] → All Websites / Other Websites → Allow**, then force-close and reopen Safari once.

- **Stay for Safari (Free core, recommended)** ([App Store](https://apps.apple.com/app/id1591620171))
  1. Install **Stay for Safari** from the App Store (the free tier is enough; Pro is optional).
  2. Enable it in **Settings → Safari → Extensions → Stay** and allow all websites.
  3. Open Stay, tap **+ → Link / From URL**, and paste `https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js`.
  4. Open or refresh your video page in **Safari** (choose **Always Allow** if prompted).
- **Userscripts (100% Free & Open Source)** ([App Store](https://apps.apple.com/app/id1463298887))
  1. Install **Userscripts** from the App Store.
  2. Open the app, choose a scripts folder (**Set Userscripts Directory**), and enable **Settings → Safari → Extensions → Userscripts** for all websites.
  3. Download [video-ad-skipper.user.js](https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js) in Safari, then move it from **Downloads** into that folder inside the **Files** app.
  4. Open or refresh your video page in **Safari**. Re-download the file when updating to a new release.
- **Tampermonkey for Safari (Paid app on App Store)** ([App Store](https://apps.apple.com/app/id6738342400))
  1. Notice: **Tampermonkey for Safari is a paid app** on the App Store. Use **Stay** or **Userscripts** above if you want a free option.
  2. Enable it in **Settings → Safari → Extensions → Tampermonkey** and allow all websites.
  3. Open [video-ad-skipper.user.js](https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js) in Safari and tap **Install** (auto-updates on new releases).

**Usage:** Open or refresh a video page and ads, banners, and popups are handled automatically. To exclude a specific site, click the extension toolbar icon or press `Alt+Shift+E` (Userscript).

## Excluding Sites (Whitelist)

You can skip specific websites using any of the methods below (online guide: [engasnm111.github.io/universal-bypass/#exclude-guide](https://engasnm111.github.io/universal-bypass/#exclude-guide)):

### 1. Browser Extension Popup (Chrome / Edge / Brave / Opera / Android)

1. Click the **Universal Video Ad Skipper & Cleaner** icon in the browser toolbar (pin it for quick access).
2. Click **Exclude this site** to exclude the current hostname and reload the tab automatically.
3. Add rules manually inside the popup (`example.com` for an exact host or `*.example.com` for a domain and all subdomains), remove individual items, or click **Clear all**.
4. Toggle **Global protection** at the top of the popup to pause across all sites (the toolbar icon displays an `OFF` badge when paused or excluded).

### 2. Userscript built-in shortcut (Desktop)

- Press **`Alt + Shift + E`** on any page to exclude or re-enable that site origin (stored in `localStorage`) with a brief confirmation toast and automatic reload.
- Or run `__universalAdSkipper.toggle()`, `__universalAdSkipper.exclude()`, `__universalAdSkipper.include()`, or `__universalAdSkipper.isExcluded()` in the DevTools Console.

### 3. Tampermonkey (Desktop / Android / iOS)

1. Click the Tampermonkey toolbar icon and toggle off **Universal Video Ad Skipper & Cleaner** on the current site.
2. Or open **Dashboard → script → Settings → Includes/Excludes → User excludes**, click **Add...**, enter `*://example.com/*` (or `*://*.example.com/*`), and save.

### 4. Stay for Safari (iOS / iPadOS)

1. Open the target site in Safari, tap the extensions button (`Aa` or puzzle icon) in the address bar, select **Stay**, and turn off the script for that site.
2. Or open the **Stay** app, select this script, and add `*://example.com/*` in its Exclude rules.

### 5. Userscripts for Safari (iOS / iPadOS)

1. Open `video-ad-skipper.user.js` in the **Userscripts** editor or via the **Files** app.
2. Add `// @exclude      *://example.com/*` above `// ==/UserScript==` and save.
3. Alternatively, disable the extension for the current site from Safari's extensions menu.

## Features

- Skips pre-roll video ads immediately by stripping ad schedules, mocking VAST/VMAP responses, unlocking disabled countdown buttons, and fast-forwarding short ad clips.
- Built-in **Exclude Site** and **Global pause** controls: MV3 toolbar popup backed by dynamic `chrome.scripting` `excludeMatches` in the extension, and a `@grant none`-compatible `Alt+Shift+E` / `localStorage` toggle in the userscript.
- Scopes major video-player automation to active ad playback (`.ad-showing`), enforces strict visibility checks, and protects same-origin links and messaging subdomains.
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
| HTML5 tube players (`MGP` / `flashvars_*`, `Fluid Player`, `KVS/KT Player`, `Video.js`, `Plyr`) | Global `flashvars` ad/VAST/pause/popunder keys, `prPuShown`/`puShown` flags, `BetterJsPop` SDK calls, plugin ad configs, pause-ad overlays, camelCase ad wrappers, and player-specific skip buttons | Wraps `fluidPlayer`, `kt_player`, `MGP.createPlayer`, `videojs`, and `Plyr`, strips ad config keys while preserving media streams, locks `prPuShown`/`puShown`, stubs `BetterJsPop`, clicks player skip buttons, and removes pause-ad overlays |
| Ad-network VAST/API servers and rotating-domain popunders | Non-VAST-path ad-server endpoints, unsolicited `window.open` popups, detached `<a>.click()` popunders, and invisible click-jack overlays | Neutralizes ad-network `fetch`/XHR responses by URL, `Accept`, and `responseType`; blocks known ad-host popups everywhere and unsolicited/video-hijacked rotating-domain popunders on video pages while keeping buttons, downloads, same-origin, and allowlisted auth/share/payment hosts working |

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
│   ├── ci.yml                       # Sync check, release-notes check, tests, and zip verification
│   ├── pages.yml                    # Deploys interactive install wizard to GitHub Pages
│   └── release.yml                  # Automated GitHub Release publishing on v*.*.* tags
├── assets/
│   └── logo.png                     # README and project logo (512x512 RGBA)
├── site/                            # GitHub Pages interactive install wizard (TH/EN)
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   ├── logo.png
│   └── favicon.png
├── extension/                       # Manifest V3 browser extension
│   ├── manifest.json                # Extension manifest (permissions, background, popup)
│   ├── background.js                # Dynamic content-script registration and OFF badge
│   ├── exclude-utils.js             # Host normalization and exclude-match helpers
│   ├── popup.html                   # Toolbar popup markup (TH/EN)
│   ├── popup.css                    # Toolbar popup styles (dark/light)
│   ├── popup.js                     # Global switch, current-site toggle, and exclude list
│   ├── content.js                   # Core bypass, interception, and cleanup logic
│   ├── styles.css                   # CSS hiding rules for ad overlays and banners
│   └── icons/                       # Extension icons (16, 48, 128)
├── scripts/
│   ├── release-notes.mjs            # Generates standardized GitHub Release bodies
│   ├── sync-userscript.mjs          # Builds userscript from extension sources
│   └── package-extension.mjs        # Builds reproducible zip and SHA256SUMS.txt
├── tests/
│   └── engine.test.mjs              # Unit, network mock, DOM simulation, site, and release tests
├── userscript/
│   └── video-ad-skipper.user.js     # Generated standalone userscript
├── AGENTS.md                        # Repository release and sanitization rules
├── RELEASE_NOTES.md                 # Curated Highlights for each GitHub Release
├── package.json                     # Zero-dependency npm scripts
├── LICENSE                          # MIT License
├── README.md                        # English documentation (default)
└── README.th.md                     # Thai documentation
```

## How it works

1. **Early `MAIN` world injection:** Both `styles.css` and `content.js` run at `document_start` inside the page JavaScript context and all frames before player scripts initialize.
2. **Global hooks:** Locks `mdpDeBlockerDestroyer`, `PLAYER_PRE_PLAYLIST_ENABLED`, `prPuShown`, and `puShown`, stubs `devtoolsDetector` and `BetterJsPop`, creates the `#mdp-deblocker-ads` bait element, sanitizes `flashvars`/`flashvars_*`, and wraps `window.jwplayer`, `window.fluidPlayer`, `window.kt_player`, `window.MGP.createPlayer`, `window.videojs`, and `window.Plyr` via `Proxy`.
3. **Network neutralization:** Patches `window.fetch` and `XMLHttpRequest` to return empty `200 OK` responses for ad-slot HTML fragments, anti-adblock probes, VAST/VMAP tags, known video ad APIs, and major ad-network delivery endpoints with `responseType`-aware bodies.
4. **Low-overhead pre-video and active-video cleanup:** Pauses while `document.hidden`, gates DOM scans with `MutationObserver`, tracks checked anchors via `WeakMap`/`WeakSet`, uses `getElementsByTagName('video')` and combined selector lists, dismisses `#banners` interstitial modals and close buttons, collapses ad-only wrappers safely, removes pause-ad overlays and ad-network iframes, detects camelCase ad containers while ignoring `ad-free`/`no-ads`, clicks non-seek skip buttons, and fast-forwards finite-duration ad videos.
5. **Smart popup and popunder blocking:** Uses a cached hostname matcher with a relative-URL fast path to block known ad/gambling hosts everywhere, plus video-page guards that block unsolicited `window.open`, detached synthetic `<a>.click()`, and invisible click-jack anchors on rotating domains without breaking buttons, downloads, same-origin links, or allowlisted auth/share/payment hosts.

## License

Licensed under the [MIT License](LICENSE).
