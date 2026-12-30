# Release Notes

Curated, version-specific release highlights are maintained in this file. Every GitHub Release reads its `## Highlights` section from the matching `### What's new in vX.Y.Z` heading below via `scripts/release-notes.mjs`.

Keep entries factual and omit specific third-party streaming website domains or URLs.

### What's new in v1.9.1

- **Prevent false-positive clicks on player seek and transport controls.** Require positive ad-skip context (ad/VAST/preroll/sponsor tokens on the button or its parent container, or explicit ad-skip text) before clicking generic `[class*="skip"]`/`[id*="skip"]`/`[aria-label*="skip"]`/`[title*="skip"]` controls, eliminating periodic `-10s`/`+10s` seek stutters on HTML5 video players while preserving icon-only ad skip buttons and pre-play unlock gates.
- **Stronger localized seek-control filtering and ancestor opacity checks.** Expand `SKIP_NON_AD_RE` to ignore non-adjacent English, Thai, Chinese, and Japanese seek/rewind/forward/episode controls and signed time offsets (`-10s`, `+10s`, `(-10)`), include `onclick` attributes in skip-control metadata checks, and evaluate ancestor `getComputedStyle` visibility/opacity in `isElementVisible()` so controls inside faded-out (`opacity: 0`) player bars are never clicked.

### What's new in v1.9.0

- **Safer video-player UI handling and strict skip-control checks.** Scope major video-player automation strictly to active ad playback (`.ad-showing`), require real visible layout and computed visibility in `isElementVisible()`, restrict icon-only skip scanning to interactive controls, ignore `ad-created` container tokens and hyphenated/Thai accessibility skip labels, and tighten bare skip-text matching so settings menus and normal playback are never disturbed.
- **Same-origin link protection and context-aware promo-link filtering.** Never hide or block same-origin links in `hideAdLinks()` or click/popup guards, stop matching unrelated messaging subdomains, and only hide cross-origin messaging promo links inside ad/banner contexts (image-only banners, ad wrappers, or invisible clickjack overlays) while still blocking promo popups.
- **Built-in Exclude Site & Global Pause controls.** Add a bilingual (TH/EN) MV3 extension toolbar popup backed by dynamic `chrome.scripting` `excludeMatches` and `chrome.storage.local` (1-click current-site toggle with auto-reload, exact/wildcard manual entries, global pause switch, and `OFF` toolbar badge), plus a `@grant none`-compatible userscript exclude toggle via `Alt+Shift+E` or `window.__universalAdSkipper` (`localStorage`) so iOS Safari and Firefox compatibility stay intact.
- **Exclude Site guides on the Install Wizard and READMEs.** Add a dedicated `#exclude-guide` section to the interactive web wizard and step-by-step instructions in both English and Thai READMEs covering the Extension popup, Userscript shortcut, Tampermonkey, Stay for Safari, and Userscripts for Safari.

### What's new in v1.8.3

- **Safari `unsafeWindow` / `@inject-into page` and late-injected JWPlayer fallback.** Target `unsafeWindow` when present and add `@inject-into page` in the generated userscript for Safari userscript managers, detect `.jw-flag-ads` ad containers and `.jw-skip` controls, and invoke `jwplayer().skipAd()` when a pre-roll ad is already active.
- **Additional banner cleanup and iOS Safari permissions guidance.** Hide `.watch-bnn`, `#head_ass`, `#adsR`, and floating side banner containers plus additional regional gambling hosts, and clarify in the Install Wizard and READMEs that iOS Safari requires `Settings → Safari → Extensions → All Websites → Allow` so cross-origin player iframes are covered.

### What's new in v1.8.2

- **iOS / iPadOS Safari playback and touch hardening.** Isolate `currentTime = duration` seeking from `playbackRate` with a `16x -> 4x -> 2x` fallback so WebKit rate limits never block ad skipping, and track passive `touchstart` gestures so legitimate taps are preserved on mobile video pages.
- **iOS / iPadOS (Safari) Install Wizard and bilingual docs.** Add iOS / iPadOS auto-detection and dedicated step-by-step Safari guides for free options (**Stay for Safari** and open-source **Userscripts**) plus clearly labeled paid **Tampermonkey for Safari** in the web Install Wizard and both READMEs.

### What's new in v1.8.1

- **Sequential JWPlayer ad-wrapper and playlist filtering.** Capture `on('complete')` and `once('complete')` callbacks before player setup (and detach them cleanly on `off('complete')`) so ad queues advance even when `trigger('complete')` is dropped or core modules fail to load, filter ad entries from `config.playlist` when main media remains, and keep custom `.skip-btn`/`div[id^="skip-"]` controls visible for auto-clicking.
- **Sponsored image-banner cleanup and expanded host blocking.** Trim trailing whitespace/newlines before hostname matching, expand regional gambling/redirect host tokens, detect ad-image CDNs and scoped image-only `rel="sponsored"` banners inside streaming layout containers without hiding text links or iframes, and collapse `.Anadvertisement*` banner grid cells safely.
- **Pre-video VAST overlay gates, subframe skip controls, and short pre-roll heuristic.** Bypass visible `#vast-ad-overlay`/`.vast-ad-overlay` gates and `#vast-skip-box` controls immediately without touching hidden overlays, scan embedded player subframes (`self !== top`) before `<video>` mounts, anchor icon-safe explicit skip-text matching to protect VIP and navigating links, dispatch `timeupdate`/`ended` fallbacks only for paused or stuck ad videos, preserve `rollover` player metadata, and fast-forward `< 90s` same-origin pre-roll clips when a visible ad-skip control is present.
- **Install Wizard updates for Firefox and Android.** Add Firefox platform selection, auto-detection, and Tampermonkey Add-ons link; add Google Play links for extension-capable Android browsers (Titanium Browser, Microsoft Edge Canary, Firefox, Quetta); and simplify end-user copy by removing technical checksum references.

### What's new in v1.8.0

- **Broader HTML5 player and popunder SDK hooks.** Wrap `window.fluidPlayer`, `window.kt_player`, `window.MGP.createPlayer`, `window.videojs`, and `window.Plyr`, sanitize `window.flashvars` and `window.flashvars_*` objects while preserving main media stream definitions, lock `window.prPuShown` and `window.puShown` to `true`, and stub `window.BetterJsPop`.
- **Expanded ad-network and regional banner neutralization.** Expand hostname blocking across major video ad, popunder, and regional gambling banner networks and neutralize ad-network `fetch` and `XMLHttpRequest` requests with response-type-aware empty `200 OK` XML (`<VAST>`), JSON (`{}`), HTML, or text payloads while letting binary `arraybuffer`/`blob` requests pass through.
- **Smart rotating-domain popup and popunder shield.** Block known ad-host popups everywhere, block unsolicited or video-click-hijacked `window.open` popups, detached synthetic `<a>.click()` popunders, and invisible click-jack anchors on video pages while keeping buttons, file downloads, same-origin links, and allowlisted auth/share/payment hosts working normally.
- **CamelCase ad-container detection and pause-ad cleanup.** Split camelCase class/id tokens (ignoring `ad-free`/`no-ads` phrases), hide and remove tube pause-ad overlays, generic under/above-player banner slots, and ad-network iframes without removing elements wrapping `<video>`, and click additional player skip buttons and Thai clip-site close labels.
- **Runtime performance optimizations.** Pause background scans when `document.hidden` is true, dirty-gate DOM scans with `MutationObserver`, cache hostname checks with a relative-URL fast path and precompiled regex, replace DOM `dataset` writes with `WeakMap`/`WeakSet`, switch to live `getElementsByTagName('video')`, bound `flashvars` rescans, and combine overlay and skip selectors into single `querySelectorAll` calls.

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
