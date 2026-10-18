/**
 * Universal Video Ad Skipper & Cleaner - Content Script (MAIN World)
 */
(function () {
    'use strict';

    // ป้องกันการรันซ้ำซ้อนในเฟรมเดียวกัน
    if (window.__universalAdSkipperLoaded) return;
    window.__universalAdSkipperLoaded = true;

    // ========================================================
    // 1. PLAYER CONFIG & GLOBAL JWPLAYER HOOKS
    // ========================================================

    // Hook ระบบตัวเล่น Preroll Playlist
    try {
        Object.defineProperty(window, 'PLAYER_PRE_PLAYLIST_ENABLED', {
            configurable: true,
            enumerable: true,
            get: () => false,
            set: () => { }
        });
    } catch (e) { }

    // Hook ระบบ JWPlayer สากล และระบบตัวเล่นโฆษณาหลายตัวซ้อน
    function wrapJwplayerInstance(playerInstance) {
        if (!playerInstance || typeof playerInstance !== 'object' || playerInstance.__universalHooked) {
            return playerInstance;
        }
        playerInstance.__universalHooked = true;

        if (typeof playerInstance.setup === 'function') {
            const originalSetup = playerInstance.setup;
            playerInstance.setup = function (config) {
                if (config && typeof config === 'object') {
                    // ตัด Ad Schedule ของ JWPlayer แบบปกติ
                    if (config.advertising) delete config.advertising;
                    if (config.adschedule) delete config.adschedule;
                    if (config.schedule) delete config.schedule;

                    // ตรวจจับโฆษณาของ Custom Player และระบบ JWPlayer Ads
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

        // ใช้ Proxy เพื่อให้การกำหนดค่าเช่น jwplayer.key = "..." ส่งผลถึงฟังก์ชันต้นฉบับโดยตรง
        const wrapper = new Proxy(originalJwplayer, {
            apply(target, thisArg, argumentsList) {
                const instance = Reflect.apply(target, thisArg, argumentsList);
                return wrapJwplayerInstance(instance);
            }
        });

        try {
            originalJwplayer.__wrappedByUniversal = true;
        } catch (e) { }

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
    // 2. NETWORK INTERCEPTOR (ดักจับ API โฆษณาวิดีโอ)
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
    // 3. AUTO-SKIP & GATE BYPASS ENGINE
    // ========================================================
    function isElementVisible(el) {
        if (!el) return false;
        return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    }

    function checkAndBypassAds() {
        // --- A. ปลดล็อก Preroll Gate ที่มี #first-gate และ #main-video-container ---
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

        // --- B. ล้างเลเยอร์ครอบดักคลิกเฉพาะของโฆษณา / ป๊อปอัปหน้าต่างลอย ---
        const blockingOverlays = document.querySelectorAll('div[id^="overlay-"], .overlay[onclick*="window.open"], #light, .white_content, .white_content2, .white_content3, .white_content02, .white_content03');
        blockingOverlays.forEach(el => {
            try {
                el.remove();
            } catch (e) {
                el.style.display = 'none';
                el.style.pointerEvents = 'none';
            }
        });

        // --- C. ตรวจจับและกดปุ่มข้ามโฆษณาเฉพาะตอนที่แสดงผลอยู่บนหน้าจอเท่านั้น (isElementVisible) ---
        const skipSelectors = [
            '#skipAdBtn',
            '#skip_btn',
            '#skip-ads-btn',
            '.skip-btn[onclick*="skipAd"]',
            'div[id^="skip-"][onclick*="skipAd"]',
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
                if (btn && isElementVisible(btn)) {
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

        // ค้นหาตามข้อความในปุ่มข้ามโฆษณาภาษาไทย/อังกฤษ (เฉพาะปุ่มที่มองเห็นได้จริงเท่านั้น)
        const allButtons = document.querySelectorAll('button, div[role="button"], a.btn');
        allButtons.forEach(btn => {
            const text = (btn.innerText || btn.textContent || '').trim();
            if (/^(ข้ามโฆษณา|ข้าม|กดข้าม|Skip Ad|Skip|Close Ad)/i.test(text) && isElementVisible(btn)) {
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
    // 4. ANTI-POPUP (บล็อกหน้าต่างเว็บพนันเด้งกวนใจ)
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
