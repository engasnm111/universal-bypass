// ==UserScript==
// @name         Universal Video Ad Skipper & Cleaner
// @namespace    https://github.com/tampermonkey/scripts
// @version      1.3.0
// @description  บล็อกและข้ามโฆษณาวิดีโออัตโนมัติ (suba-anime, kokora, inwporn, lumierecore, upnerd, play2porn, xn--12c1ezaww, เว็บดูหนัง/อนิเมะ/คลิปไทยทุกรูปแบบ) โหลดคลิปหลักทันที 0 วิ ซ่อนป้ายโฆษณาและป๊อปอัป
// @author       Antigravity
// @match        *://*/*
// @run-at       document-start
// @all-frames   true
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // ป้องกันการรันซ้ำซ้อนในเฟรมเดียวกัน
    if (window.__universalAdSkipperLoaded) return;
    window.__universalAdSkipperLoaded = true;

    // ========================================================
    // 1. CSS INJECTION (ซ่อนป้าย, แบนเนอร์รอบตัวเล่น, และ Preroll Gate)
    // ========================================================
    const adStyles = `
        /* --- 1. ปุ่มสมัครสมาชิกและป้ายในตัวเล่น --- */
        #registerBtn,
        #register_btn,
        .regis,
        #x9q,

        /* --- 2. เลเยอร์ครอบดักคลิก / Preroll Gate (เช่น เว็บคลิปหลุด / เว็บดูหนัง) --- */
        #first-gate,
        #play-overlay,
        #preroll-container,
        #click-website-btn,
        .gate-backdrop,
        .play-fake,
        .fake-player,
        .ad-overlay,
        .player-overlay,

        /* --- 3. เลเยอร์ครอบดักคลิก Kokora Player & ปุ่มนับเวลา (เช่น suba-anime.com และเว็บอนิเมะ) --- */
        .overlay,
        div[id^="overlay-"],
        div[id^="skip-"],
        .skip-btn,

        /* --- 4. หน้าต่างป๊อปอัปและแบนเนอร์ลอย (เช่น suba-anime, เว็บดูหนัง/อนิเมะทั่วไป) --- */
        #light,
        .white_content,
        .white_content2,
        .white_content3,
        .white_content02,
        .white_content03,
        .black_overlay,
        .float-ads,
        .ads-popup,
        .popup-banner,
        .fixed-ads-bottom,
        .fixed-ads-top,
        .modal-ads,
        #modal-ads,

        /* --- 5. แบนเนอร์ข้างตัวเล่นวิดีโอ (ซ้าย-ขวา-บน-ล่าง) --- */
        .video-player-banners-left,
        .video-player-banners-right,
        .video-player-banner,
        .dac-section,
        .dac-grid,
        .dac-grid__item,
        aside[data-section*="banner"],
        #ads_02_top,
        #ads_02_bottom,
        .ads_top,
        .ads_bottom,
        .player-ads,
        #player-ads,

        /* --- 6. แบนเนอร์รูปภาพโฆษณาเว็บดูหนัง/อนิเมะ (Anime CMS Ad Zones) --- */
        .imgAnadvertisement,
        div[class*="imgAnadvertisement"],
        div.img > a[target="_blank"],
        div.img01 > a[target="_blank"],

        /* --- 7. แบนเนอร์เว็บ inwporn และ rdads ทั่วไป --- */
        .rdads-zone,
        .rdads-zone-video_top,
        .rdads-zone-video_bottom,
        .rdads-slider,
        .rdads-slider-left,
        .rdads-slider-right,
        .rdads-slider-bottom,
        #slider-r,
        #slider-l,
        #spin-r,

        /* --- 8. ลิงก์รูปภาพชี้ไปยังเว็บพนัน / Shortlink แปลกปลอมรอบตัวเล่น --- */
        a[href*="ufa"],
        a[href*="bet"],
        a[href*="casino"],
        a[href*="slot"],
        a[href*="lotto"],
        a[href*="huc66"],
        a[href*="huc99"],
        a[href*="chokbet"],
        a[href*="lockdown168"],
        a[href*="brazil999"],
        a[href*="sagame"],
        a[href*="sexygame"] {
            display: none !important;
            visibility: hidden !important;
            height: 0 !important;
            opacity: 0 !important;
            pointer-events: none !important;
        }

        /* บังคับให้ตัวเล่นหลักแสดงทันที ไม่ต้องรอ Preroll */
        #main-video-container {
            display: block !important;
        }
    `;

    function injectStyle() {
        if (document.head || document.documentElement) {
            let style = document.getElementById('universal-ad-skipper-style');
            if (!style) {
                style = document.createElement('style');
                style.id = 'universal-ad-skipper-style';
                style.textContent = adStyles;
                (document.head || document.documentElement).appendChild(style);
            }
        }
    }

    injectStyle();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectStyle);
    }

    // ========================================================
    // 2. PLAYER CONFIG & GLOBAL JWPLAYER HOOKS
    // ========================================================

    // Hook ระบบ Lumierecore (lumierecore.com / คลิปหลุด)
    try {
        Object.defineProperty(window, 'PLAYER_PRE_PLAYLIST_ENABLED', {
            configurable: true,
            enumerable: true,
            get: () => false,
            set: () => { }
        });
    } catch (e) { }

    // Hook ระบบ JWPlayer สากล (รองรับ Kokora Player ใน suba-anime.com และเว็บดูหนัง/อนิเมะทั่วไป)
    function wrapJwplayerInstance(playerInstance) {
        if (!playerInstance || playerInstance.__universalHooked) return playerInstance;
        playerInstance.__universalHooked = true;

        if (typeof playerInstance.setup === 'function') {
            const originalSetup = playerInstance.setup;
            playerInstance.setup = function (config) {
                if (config && typeof config === 'object') {
                    // ตัด Ad Schedule ของ JWPlayer แบบปกติ
                    if (config.advertising) delete config.advertising;
                    if (config.adschedule) delete config.adschedule;
                    if (config.schedule) delete config.schedule;

                    // ตรวจจับโฆษณาของ Kokora Player และระบบ Custom JWPlayer Ads
                    const sources = Array.isArray(config.sources) ? config.sources : (config.file ? [{ file: config.file }] : []);
                    const isAdSource = sources.some(s =>
                        s && (s.label === 'AD' || (typeof s.file === 'string' && /(googles\.video|Ads_Video|linkads|jsonads|\/ads?\/)/i.test(s.file)))
                    );

                    if (isAdSource) {
                        // เร่งให้จบและสั่งข้ามโฆษณาทันที (0 วินาที)
                        setTimeout(() => {
                            try {
                                if (typeof playerInstance.trigger === 'function') {
                                    playerInstance.trigger('complete');
                                } else if (typeof playerInstance.skipAd === 'function') {
                                    playerInstance.skipAd();
                                }
                            } catch (err) { }
                        }, 0);
                    }
                }
                return originalSetup.apply(this, arguments);
            };
        }

        if (typeof playerInstance.on === 'function') {
            const autoSkip = () => {
                if (typeof playerInstance.skipAd === 'function') {
                    try { playerInstance.skipAd(); } catch (e) { }
                }
            };
            try {
                playerInstance.on('adPlay', autoSkip);
                playerInstance.on('adStarted', autoSkip);
                playerInstance.on('adTime', autoSkip);
            } catch (e) { }
        }

        return playerInstance;
    }

    function createJwplayerWrapper(originalJwplayer) {
        if (typeof originalJwplayer !== 'function' || originalJwplayer.__wrappedByUniversal) {
            return originalJwplayer;
        }

        const wrapper = function (id) {
            const instance = originalJwplayer.apply(this, arguments);
            return wrapJwplayerInstance(instance);
        };

        try {
            Object.assign(wrapper, originalJwplayer);
        } catch (e) { }

        wrapper.__wrappedByUniversal = true;
        return wrapper;
    }

    if (typeof window.jwplayer === 'function') {
        window.jwplayer = createJwplayerWrapper(window.jwplayer);
    } else {
        let _jwplayerRef = window.jwplayer;
        try {
            Object.defineProperty(window, 'jwplayer', {
                configurable: true,
                enumerable: true,
                get: () => _jwplayerRef,
                set: (val) => {
                    _jwplayerRef = createJwplayerWrapper(val);
                }
            });
        } catch (e) { }
    }

    // ========================================================
    // 3. NETWORK INTERCEPTOR (ดักจับ API โฆษณาวิดีโอ)
    // ========================================================
    function isVideoAdEndpoint(url) {
        if (!url || typeof url !== 'string') return false;
        return url.includes('linkads.darkadv.com') ||
               url.includes('jsonads.upnerd.net') ||
               url.includes('googles.video') ||
               url.includes('Ads_Video');
    }

    if (window.fetch) {
        const originalFetch = window.fetch;
        window.fetch = async function (...args) {
            const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url ? args[0].url : '');
            if (isVideoAdEndpoint(url)) {
                return new Response(JSON.stringify({}), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' }
                });
            }
            return originalFetch.apply(this, args);
        };
    }

    if (window.XMLHttpRequest) {
        const originalOpen = window.XMLHttpRequest.prototype.open;
        window.XMLHttpRequest.prototype.open = function (method, url, ...rest) {
            if (isVideoAdEndpoint(url)) {
                this._isAdUrl = true;
            }
            return originalOpen.call(this, method, url, ...rest);
        };

        const originalSend = window.XMLHttpRequest.prototype.send;
        window.XMLHttpRequest.prototype.send = function (...args) {
            if (this._isAdUrl) {
                Object.defineProperty(this, 'status', { get: () => 200 });
                Object.defineProperty(this, 'responseText', { get: () => '{}' });
                Object.defineProperty(this, 'response', { get: () => '{}' });
                this.dispatchEvent(new Event('load'));
                return;
            }
            return originalSend.apply(this, args);
        };
    }

    // ========================================================
    // 4. AUTO-SKIP & GATE BYPASS ENGINE
    // ========================================================
    function isElementVisible(el) {
        if (!el) return false;
        return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    }

    function checkAndBypassAds() {
        // --- A. ปลดล็อก Preroll Gate (เว็บคลิปหลุดที่มี #first-gate และ #main-video-container) ---
        const mainContainer = document.getElementById('main-video-container');
        const prerollContainer = document.getElementById('preroll-container');
        const prerollVideo = document.getElementById('preroll-video');

        if (mainContainer && prerollContainer) {
            mainContainer.style.display = 'block';
            prerollContainer.style.display = 'none';

            const firstGate = document.getElementById('first-gate');
            if (firstGate) firstGate.style.display = 'none';

            const playOverlay = document.getElementById('play-overlay');
            if (playOverlay) playOverlay.style.display = 'none';

            if (prerollVideo && !prerollVideo.paused) {
                try {
                    prerollVideo.pause();
                    prerollVideo.removeAttribute('src');
                    prerollVideo.load();
                } catch (e) { }
            }
        }

        // --- B. ล้างเลเยอร์ครอบดักคลิก / ป๊อปอัปหน้าต่างลอย (suba-anime, kokora, modal-ads) ---
        const blockingOverlays = document.querySelectorAll('.overlay, [id^="overlay-"], #light, .white_content, .white_content2, .white_content3, .white_content02, .white_content03');
        blockingOverlays.forEach(el => {
            try {
                el.remove();
            } catch (e) {
                el.style.display = 'none';
                el.style.pointerEvents = 'none';
            }
        });

        // --- C. ตรวจจับและกดปุ่มข้ามโฆษณาทุกประเภท (รวมถึง Kokora Player skip) ---
        const skipSelectors = [
            '#skipAdBtn',         // upnerd / inwporn
            '#skip_btn',          // lumierecore
            '#skip-ads-btn',      // เว็บคลิปหลุด / preroll
            '.skip-btn',          // kokora player (suba-anime)
            'div[id^="skip-"]',   // kokora player (suba-anime)
            '.btn-skip',
            '.skipads',
            '.videoAdUiSkipButton',
            '.ytp-ad-skip-button',
            '.fluid_button_skip',
            '.jw-skip'
        ];

        for (const selector of skipSelectors) {
            const btns = document.querySelectorAll(selector);
            btns.forEach(btn => {
                if (btn && (isElementVisible(btn) || btn.classList.contains('skip-btn') || btn.id.startsWith('skip-'))) {
                    if (btn.hasAttribute('disabled') || btn.disabled) {
                        btn.disabled = false;
                        btn.removeAttribute('disabled');
                    }
                    btn.style.pointerEvents = 'auto';
                    btn.style.cursor = 'pointer';
                    try { btn.click(); } catch (e) { }
                }
            });
        }

        // ค้นหาตามข้อความในปุ่มข้ามโฆษณาภาษาไทย/อังกฤษ
        const allButtons = document.querySelectorAll('button, div[role="button"], a.btn, [class*="skip"]');
        allButtons.forEach(btn => {
            const text = (btn.innerText || btn.textContent || '').trim();
            if (/^(ข้ามโฆษณา|ข้าม|กดข้าม|กรุณารอสักครู่|กดข้ามได้ใน|Skip Ad|Skip|Close Ad)/i.test(text)) {
                btn.disabled = false;
                btn.removeAttribute('disabled');
                btn.style.pointerEvents = 'auto';
                try { btn.click(); } catch (e) { }
            }
        });

        // --- D. เร่งความเร็วคลิปโฆษณาที่กำลังเล่นอยู่ (สั้นกว่า 90 วินาที) ---
        const videos = document.querySelectorAll('video');
        videos.forEach(v => {
            const isShortAd = v.duration && !isNaN(v.duration) && v.duration > 0 && v.duration < 90;
            const isInAdBox = v.closest('#player_content') ||
                              v.closest('#preroll-container') ||
                              v.closest('#kokora') ||
                              v.id === 'preroll-video';

            if (isShortAd && isInAdBox) {
                try {
                    v.muted = true;
                    v.playbackRate = 16.0;
                    v.currentTime = v.duration;
                } catch (e) { }
            }
        });
    }

    // รันตรวจจับทุก 350ms
    setInterval(checkAndBypassAds, 350);

    // ========================================================
    // 5. ANTI-POPUP (บล็อกหน้าต่างเว็บพนันเด้งกวนใจ)
    // ========================================================
    const originalOpen = window.open;
    window.open = function (url, target, features) {
        if (typeof url === 'string') {
            const isAd = /(ufa|bet|casino|slot|darkadv|lotto|baccarat|pgslot|gclub|chokbet|huc66|huc99|lockdown168|brazil999|sagame|sexygame|line\.me|t\.ly|linkads|jsonads|me356|we356|cutt\.ly|rebrand\.ly|ibit\.ly|sxsx\.world|googles\.video)/i.test(url);
            if (isAd) {
                console.log('[Universal AdBlocker] Blocked popup window:', url);
                return null;
            }
        }
        return originalOpen.call(this, url, target, features);
    };

})();
