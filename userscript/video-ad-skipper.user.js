// ==UserScript==
// @name         Universal Video Ad Skipper & Cleaner
// @namespace    https://github.com/tampermonkey/scripts
// @version      1.2.1
// @description  บล็อกและข้ามโฆษณาวิดีโออัตโนมัติ (inwporn, lumierecore, upnerd, play2porn, xn--12c1ezaww, เว็บดูหนัง/คลิปไทยทุกรูปแบบ) โหลดคลิปหลักทันที 0 วิ ซ่อนป้ายโฆษณาและป๊อปอัป
// @author       Antigravity
// @match        *://*/*
// @run-at       document-start
// @all-frames   true
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // ========================================================
    // 1. CSS INJECTION (ซ่อนป้าย, แบนเนอร์รอบตัวเล่น, และ Preroll Gate)
    // ========================================================
    const adStyles = `
        /* --- 1. ปุ่มสมัครสมาชิกและป้ายในตัวเล่น --- */
        #registerBtn,
        #register_btn,
        .regis,
        #x9q,

        /* --- 2. เลเยอร์ครอบดักคลิก / Preroll Gate (เช่น เว็บคลิปหลุด) --- */
        #first-gate,
        #play-overlay,
        #preroll-container,
        #click-website-btn,
        .gate-backdrop,

        /* --- 3. แบนเนอร์ข้างตัวเล่นวิดีโอ (ซ้าย-ขวา-บน-ล่าง) --- */
        .video-player-banners-left,
        .video-player-banners-right,
        .video-player-banner,
        .dac-section,
        .dac-grid,
        .dac-grid__item,
        aside[data-section*="banner"],
        #ads_02_top,
        #ads_02_bottom,

        /* --- 4. แบนเนอร์เว็บ inwporn และ rdads ทั่วไป --- */
        .rdads-zone,
        .rdads-zone-video_top,
        .rdads-zone-video_bottom,
        .rdads-slider,
        .rdads-slider-left,
        .rdads-slider-right,
        .rdads-slider-bottom,
        #slider-r,
        #slider-l,
        #spin-r {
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
    // 2. PLAYER CONFIG HOOKS (ตัดคิวโฆษณาตั้งแต่ต้นทาง)
    // ========================================================

    // Hook ระบบ Lumierecore (lumierecore.com / xn--12c1ezaww / xn--l3ca4b6dsc1b)
    try {
        Object.defineProperty(window, 'PLAYER_PRE_PLAYLIST_ENABLED', {
            configurable: true,
            enumerable: true,
            get: () => false,
            set: () => { }
        });
    } catch (e) { }

    // ========================================================
    // 3. NETWORK INTERCEPTOR (ดักจับ API โฆษณาวิดีโอ)
    // ========================================================
    function isVideoAdEndpoint(url) {
        if (!url || typeof url !== 'string') return false;
        return url.includes('linkads.darkadv.com') ||
               url.includes('jsonads.upnerd.net');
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
        const originalOpen = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function (method, url, ...rest) {
            if (isVideoAdEndpoint(url)) {
                this._isAdUrl = true;
            }
            return originalOpen.call(this, method, url, ...rest);
        };

        const originalSend = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.send = function (...args) {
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

        // --- B. ตรวจจับและกดปุ่มข้ามโฆษณาทุกประเภท ---
        const skipSelectors = [
            '#skipAdBtn',         // upnerd / inwporn
            '#skip_btn',          // lumierecore
            '#skip-ads-btn',      // เว็บคลิปหลุด / preroll
            '.skipads',
            '.videoAdUiSkipButton',
            '.ytp-ad-skip-button',
            '.fluid_button_skip',
            '.jw-skip'
        ];

        for (const selector of skipSelectors) {
            const btn = document.querySelector(selector);
            if (btn && isElementVisible(btn)) {
                if (btn.hasAttribute('disabled') || btn.disabled) {
                    btn.disabled = false;
                    btn.removeAttribute('disabled');
                }
                btn.style.pointerEvents = 'auto';
                btn.style.cursor = 'pointer';
                btn.click();
            }
        }

        // ค้นหาตามข้อความในปุ่มข้ามโฆษณาภาษาไทย/อังกฤษ
        const allButtons = document.querySelectorAll('button, div[role="button"], a.btn');
        allButtons.forEach(btn => {
            const text = (btn.innerText || btn.textContent || '').trim();
            if (/^(ข้ามโฆษณา|ข้าม|Skip Ad|Skip)/i.test(text) && isElementVisible(btn)) {
                btn.disabled = false;
                btn.removeAttribute('disabled');
                btn.style.pointerEvents = 'auto';
                btn.click();
            }
        });

        // --- C. เร่งความเร็วคลิปโฆษณาที่กำลังเล่นอยู่ (สั้นกว่า 90 วินาที) ---
        const videos = document.querySelectorAll('video');
        videos.forEach(v => {
            const isShortAd = v.duration && !isNaN(v.duration) && v.duration > 0 && v.duration < 90;
            // ตรวจว่ากำลังเล่นโฆษณาหรืออยู่ในกล่องโฆษณา
            const isInAdBox = v.closest('#player_content') ||
                              v.closest('#preroll-container') ||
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

    // รันตรวจจับทุก 400ms
    setInterval(checkAndBypassAds, 400);

    // ========================================================
    // 5. ANTI-POPUP (บล็อกหน้าต่างเว็บพนันเด้งกวนใจ)
    // ========================================================
    const originalOpen = window.open;
    window.open = function (url, target, features) {
        if (typeof url === 'string') {
            const isAd = /(ufa|bet|casino|slot|darkadv|lotto|line\.me|t\.ly|linkads|jsonads|me356|we356|cutt\.ly|rebrand\.ly|ibit\.ly|sxsx\.world)/i.test(url);
            if (isAd) {
                console.log('[AdBlocker] Blocked popup window:', url);
                return null;
            }
        }
        return originalOpen.call(this, url, target, features);
    };

})();
