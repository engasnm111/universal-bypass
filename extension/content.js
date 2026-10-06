/**
 * Universal Video Ad Skipper & Cleaner - Content Script (MAIN World)
 */
(function () {
    'use strict';

    // ป้องกันการรันซ้ำซ้อนในเฟรมเดียวกัน
    if (window.__universalAdSkipperLoaded) return;
    window.__universalAdSkipperLoaded = true;

    // ========================================================
    // 1. PLAYER CONFIG HOOKS (ตัดคิวโฆษณาตั้งแต่ต้นทาง)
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

    // ========================================================
    // 2. NETWORK INTERCEPTOR (ดักจับ API โฆษณาวิดีโอ)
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
    // 3. AUTO-SKIP & GATE BYPASS ENGINE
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
    // 4. ANTI-POPUP (บล็อกหน้าต่างเว็บพนันเด้งกวนใจ)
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
