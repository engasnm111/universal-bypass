# Universal Video Ad Skipper & Cleaner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 0-second video ad bypass, click-jacking overlay elimination, banner hiding, and popup blocking for suba-anime.com and generic Thai movie/anime/clip streaming platforms.

**Architecture:** Hook `jwplayer` on `window` to intercept player configurations, strip VAST ads, and fast-forward Kokora Player ads instantly (0s); enhance DOM mutation engine with expanded skip selectors and text patterns; update CSS stylesheets with floating popup and gambling banner rules; expand `window.open` popup domain filter.

**Tech Stack:** JavaScript (ES6+), Chrome Extension Manifest V3, Tampermonkey Userscript, CSS3, Node.js (for verification).

## Global Constraints
- Must run in `MAIN` world context at `document_start`.
- Must maintain 100% parity between Browser Extension (`extension/`) and Userscript (`userscript/`).
- Must not break normal video playback or legitimate site navigation.

---

### Task 1: Style Sheet Ad & Overlay Shield

**Files:**
- Modify: `extension/styles.css`
- Test: `scratch/test-styles.js`

**Interfaces:**
- Produces: CSS rules that hide `.overlay`, `div[id^="overlay-"]`, `div[id^="skip-"]`, `#light`, `.white_content*`, `.imgAnadvertisement`, and banner links pointing to gambling sites.

- [ ] **Step 1: Write test for stylesheet rules**
- [ ] **Step 2: Run test to verify it fails initially**
- [ ] **Step 3: Update `extension/styles.css`**
- [ ] **Step 4: Run test to verify it passes**
- [ ] **Step 5: Commit**

---

### Task 2: Core Player Hooking & Content Script

**Files:**
- Modify: `extension/content.js`
- Test: `scratch/test-content.js`

**Interfaces:**
- Produces: Global JWPlayer interceptor, Kokora bypass, expanded button skip clicker, expanded `window.open` blacklist.

- [ ] **Step 1: Write unit test simulating Kokora Player and JWPlayer setup**
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement JWPlayer hook and enhanced bypass in `extension/content.js`**
- [ ] **Step 4: Run test to verify all 4 ads skip instantly and player embeds real video**
- [ ] **Step 5: Commit**

---

### Task 3: Userscript Synchronization

**Files:**
- Modify: `userscript/video-ad-skipper.user.js`
- Test: `scratch/test-userscript.js`

**Interfaces:**
- Produces: Standalone Tampermonkey script containing updated CSS and logic matching `extension/content.js`.

- [ ] **Step 1: Write test to verify userscript syntax and exports**
- [ ] **Step 2: Update `userscript/video-ad-skipper.user.js`**
- [ ] **Step 3: Run test to verify syntax and execution**
- [ ] **Step 4: Commit**

---

### Task 4: Documentation & Version Bump

**Files:**
- Modify: `extension/manifest.json`
- Modify: `README.md`

- [ ] **Step 1: Bump version to 1.3.0 in `manifest.json` and userscript metadata**
- [ ] **Step 2: Update `README.md` with Kokora Player and suba-anime documentation**
- [ ] **Step 3: Commit**

---

### Task 5: End-to-End Simulation & Verification

**Files:**
- Test: `scratch/test-e2e.js`

- [ ] **Step 1: Run end-to-end simulation against real suba-anime HTML and Kokora scripts**
- [ ] **Step 2: Verify zero ads played, real iframe loaded, popups blocked**
- [ ] **Step 3: Clean up scratch artifacts and commit final verification**
