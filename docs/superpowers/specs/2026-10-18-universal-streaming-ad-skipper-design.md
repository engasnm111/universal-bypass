# Universal Video Ad Skipper & Cleaner - Design Specification

## Overview
Enhance Universal Video Ad Skipper & Cleaner (both Manifest V3 Browser Extension and Tampermonkey Userscript) to provide instant 0-second video ad bypass, click-jacking overlay removal, popup blocking, and clean UI (gambling banner removal) for **suba-anime.com** and across Thai movie, anime, and clip streaming websites (`ดูหนัง`, `ดูอนิเมะ`, `ดูคลิปหลุด`).

---

## 1. Background & Target Analysis

### 1.1 Suba-Anime & Anime CMS Architecture
- **Page Structure (`suba-anime.com` / `anime-suba.co`):**
  - Uses `load_video_http(server)` to inject player iframe (`https://suba-anime.com/player/523052`).
  - Contains floating gambling modal popups `#light` with classes `.white_content02`, `.white_content2`, `.white_content03`, `.white_content3`.
  - Displays top and bottom gambling banners around the player inside `.img` and `.img01` containers with links to gambling/shortlinks (`huc66`, `ufa11k`, `chokbet`, `we356`, `me356`).
- **Player Structure (Kokora Player / JWPlayer):**
  - Nested iframe uses JWPlayer with a custom wrapper `kokora.js`.
  - Runs `kokora.setup({ ad: [ ... 4 video ads ... ], files: { type: 'iframe', url: ... } })`.
  - Each ad has an overlay `<div id="overlay-N" class="overlay" onclick="window.open(...)">` and skip countdown `<div id="skip-N" class="skip-btn"><span id="skip-time-N">กรุณารอสักครู่</span></div>`.
  - Clicking anywhere on the player triggers `window.open` with gambling links (`ibit.ly/lotto432`, `ibit.ly/ufazeed`, `t.ly/...`).
  - After all 4 ads complete, `kokora` injects the main episode iframe (`anim-esun.com/st1/player/...`).

### 1.2 Generic Thai Movie & Clip Sites Architecture
- **JWPlayer VAST/Preroll Ads:**
  - Common setup: `jwplayer(id).setup({ advertising: { client: 'vast', tag: ... }, adschedule: ... })`.
- **Lumierecore & Upnerd:**
  - `PLAYER_PRE_PLAYLIST_ENABLED` flag.
  - Video ad endpoints (`linkads.darkadv.com`, `jsonads.upnerd.net`).
- **Preroll Gate Systems:**
  - `#first-gate`, `#play-overlay`, `#preroll-container`, `#click-website-btn`, `.gate-backdrop`.
- **Popunders & Fake Play Buttons:**
  - Transparent overlays on top of `<video>` or `<iframe>` capturing initial clicks to trigger `window.open`.

---

## 2. Technical Architecture & Implementation

### 2.1 Global JWPlayer Interceptor (`content.js` & Userscript)
- Intercept `window.jwplayer`:
  - When `jwplayer()` instance is created and `setup(config)` is invoked:
    1. **VAST/Preroll Ad Stripping:** Strip `config.advertising`, `config.adschedule`, `config.schedule`.
    2. **Kokora Player Fast-Skip:** When `config.sources` contains `label: "AD"` or matches known ad file patterns (`googles.video`, `Ads_Video`, `/ads/`), immediately trigger the `'complete'` event or call `skipAd()` in a microtask. This causes `kokora.skipAd()` to iterate through all pre-roll ads in milliseconds until the main video iframe is mounted.
    3. **Event Listener Hooking:** Auto-attach `player.on('adPlay', () => player.skipAd?.())` and `player.on('adStarted', () => player.skipAd?.())`.

### 2.2 DOM & Overlay Buster (`content.js`, `styles.css`, Userscript)
- **Overlay Elimination:**
  - Hide and neutralize pointer events on:
    - `.overlay`, `div[id^="overlay-"]`, `div[id^="skip-"]`, `.skip-btn`
    - `#light`, `.white_content`, `.white_content2`, `.white_content3`, `.white_content02`, `.white_content03`, `.black_overlay`
    - `#first-gate`, `#play-overlay`, `#preroll-container`, `#click-website-btn`, `.gate-backdrop`
    - `.modal-ads`, `#modal-ads`, `.fixed-ads-bottom`, `.fixed-ads-top`, `.popup-banner`, `.float-ads`
- **Smart Auto-Skip Button Clicker:**
  - Target selectors: `[id^="skip-"]`, `.skip-btn`, `.btn-skip`, `#skipAdBtn`, `#skip_btn`, `#skip-ads-btn`, `.skipads`, `.jw-skip`, `.fluid_button_skip`, `.videoAdUiSkipButton`.
  - Scan button text:
    - Thai: `"ข้ามโฆษณา"`, `"ข้าม"`, `"กดข้าม"`, `"กดข้ามได้ใน"`, `"กรุณารอสักครู่"`
    - English: `"Skip Ad"`, `"Skip"`, `"Close Ad"`
  - Automatically remove `disabled` attribute, set `disabled = false`, set `pointerEvents = 'auto'`, and invoke `.click()`.
- **Short Ad Fast-Forward:**
  - For `<video>` elements with duration < 90 seconds in ad boxes or playing ad sources: mute, set `playbackRate = 16`, set `currentTime = duration`.

### 2.3 Clean UI: Gambling & Banner Shield
- Hide floating and inline gambling banners:
  - Selectors for links pointing to gambling domains or url shorteners:
    - `a[href*="ufa"], a[href*="bet"], a[href*="casino"], a[href*="slot"], a[href*="lotto"], a[href*="huc66"], a[href*="huc99"], a[href*="chokbet"], a[href*="lockdown168"], a[href*="brazil999"], a[href*="sagame"], a[href*="sexygame"], a[href*="line.me"], a[href*="t.ly"], a[href*="cutt.ly"], a[href*="ibit.ly"]`
  - Container classes: `.imgAnadvertisement`, `div.img > a[target="_blank"]`, `div.img01 > a[target="_blank"]`, `.video-player-banners-*`, `.rdads-*`, `aside[data-section*="banner"]`.

### 2.4 Anti-Popup & Tab Hijack Protection
- Intercept `window.open`:
  - Block if URL matches gambling, slot, casino, bet, shortlink domains or ad query patterns.
- Hook element click listeners on transparent overlay elements to prevent popunders.

---

## 3. Deliverables
1. `extension/content.js`: Updated with JWPlayer hook, Kokora bypass, expanded auto-skip, and anti-popup regex.
2. `extension/styles.css`: Updated with suba-anime overlays, gambling banner selectors, and floating ad modals.
3. `userscript/video-ad-skipper.user.js`: Updated to keep 100% feature parity with the extension.
4. `README.md`: Updated supported players and sites documentation.
