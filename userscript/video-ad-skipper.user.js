// ==UserScript==
// @name         Universal Video Ad Skipper & Cleaner
// @namespace    https://github.com/tampermonkey/scripts
// @version      1.6.1
// @description  บล็อกและข้ามโฆษณาวิดีโออัตโนมัติ พร้อมบายพาสหน้าต่างแจ้งเตือนปิด AdBlock สำหรับเว็บดูหนัง อนิเมะ คลิป และสตรีมมิ่งทุกรูปแบบ โหลดคลิปหลักทันที 0 วิ ซ่อนป้ายโฆษณาและป๊อปอัป
// @author       Antigravity
// @match        *://*/*
// @run-at       document-start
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

        /* --- 2. เลเยอร์ครอบดักคลิก / Preroll Gate ของเครื่องเล่นวิดีโอ --- */
        #first-gate,
        #play-overlay,
        #preroll-container,
        #click-website-btn,
        .gate-backdrop,
        .play-fake,
        .fake-player,
        .ad-overlay,
        .player-overlay,

        /* --- 3. เลเยอร์ครอบดักคลิกตัวเล่นสตรีมมิ่ง, ป๊อปอัปตอนหยุดเล่น & ปุ่มนับเวลาถอยหลัง --- */
        .overlay[onclick*="window.open"],
        div[id^="overlay-"],
        div[id^="skip-"],
        .skip-btn,
        #adStop,
        div.rek:has(> .rek_close),
        .pppx,

        /* --- 4. หน้าต่างป๊อปอัปและแบนเนอร์ลอยรอบหน้าเว็บ --- */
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
        .ads-above-single,
        .ads-below-single,
        ins[data-zoneid][class^="eas"],

        /* --- 6. แบนเนอร์รูปภาพโฆษณาในโซนเนื้อหา --- */
        .imgAnadvertisement,
        div[class*="imgAnadvertisement"],
        div.img > a[target="_blank"],
        div.img01 > a[target="_blank"],

        /* --- 7. แบนเนอร์สไลด์และโซนโฆษณาเครือข่าย --- */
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
        a[target="_blank"][href*="ufa"],
        a[target="_blank"][href*="bet"],
        a[target="_blank"][href*="casino"],
        a[target="_blank"][href*="slot"],
        a[target="_blank"][href*="lotto"],
        a[target="_blank"][href*="huc66"],
        a[target="_blank"][href*="huc99"],
        a[target="_blank"][href*="chokbet"],
        a[target="_blank"][href*="lockdown168"],
        a[target="_blank"][href*="brazil999"],
        a[target="_blank"][href*="sagame"],
        a[target="_blank"][href*="sexygame"] {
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
    // 2. ANTI-ADBLOCK & ANTI-DEVTOOLS BYPASS ENGINE
    // ========================================================

    // Layer 1: ล็อกค่า mdpDeBlockerDestroyer ให้ระบบตรวจจับ AdBlock หยุดทำงานตั้งแต่ต้นทาง
    try {
        Object.defineProperty(window, 'mdpDeBlockerDestroyer', {
            configurable: true,
            enumerable: true,
            get: () => true,
            set: () => { }
        });
    } catch (e) {
        try { window.mdpDeBlockerDestroyer = true; } catch (e2) { }
    }

    // Layer 2: ดักจับคอนฟิก mdpDeBlocker และสร้าง Bait Element (#mdp-deblocker-ads)
    let _mdpDeBlockerRef = window.mdpDeBlocker;
    let _mdpDeBlockerPrefix = null;

    function isSafeCssToken(str) {
        return typeof str === 'string' && /^[a-zA-Z0-9_-]+$/.test(str);
    }

    function ensureDeBlockerBait() {
        if (document.body && !document.getElementById('mdp-deblocker-ads')) {
            const bait = document.createElement('div');
            bait.id = 'mdp-deblocker-ads';
            bait.style.display = 'none';
            document.body.appendChild(bait);
        }
    }

    function handleDeBlockerConfig(val) {
        _mdpDeBlockerRef = val;
        if (val && typeof val === 'object') {
            if (isSafeCssToken(val.prefix)) {
                _mdpDeBlockerPrefix = val.prefix;
            }
            ensureDeBlockerBait();
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', ensureDeBlockerBait, { once: true });
            }
        }
    }

    if (typeof window.mdpDeBlocker !== 'undefined') {
        handleDeBlockerConfig(window.mdpDeBlocker);
    }
    try {
        Object.defineProperty(window, 'mdpDeBlocker', {
            configurable: true,
            enumerable: true,
            get: () => _mdpDeBlockerRef,
            set: handleDeBlockerConfig
        });
    } catch (e) { }

    // Layer 3: ปิดการทำงานของสคริปต์ตรวจจับ DevTools ที่สั่งเด้งออกจากหน้าตัวเล่น
    try {
        const noopDevtoolsDetector = {
            addListener: () => { },
            removeListener: () => { },
            launch: () => { },
            stop: () => { },
            isLaunch: () => false,
            setDetectDelay: () => { }
        };
        Object.defineProperty(window, 'devtoolsDetector', {
            configurable: true,
            enumerable: true,
            get: () => noopDevtoolsDetector,
            set: () => { }
        });
    } catch (e) { }

    // ========================================================
    // 3. PLAYER CONFIG & GLOBAL JWPLAYER HOOKS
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
    // 4. NETWORK INTERCEPTOR (ดักจับ API โฆษณาและ Anti-Adblock Probe)
    // ========================================================
    function getRequestUrl(input) {
        if (typeof input === 'string') return input;
        if (input && typeof input.url === 'string') return input.url;
        if (input && typeof input.href === 'string') return input.href;
        return '';
    }

    // ชื่อโดเมนที่บ่งชี้ว่าเป็นโฆษณา/เว็บพนัน — เทียบที่ hostname เท่านั้น
    // (เดิมเทียบ substring ของ URL ทั้งเส้น ทำให้ลิงก์ปกติที่มีคำว่า bet/slot
    //  ในพาธหรือ query โดนบล็อก/ซ่อนไปด้วย)
    const AD_HOST_LABELS = [
        'ufa', 'ufabet', 'bet365', 'sbobet', 'casino', 'baccarat', 'pgslot', 'gclub',
        'chokbet', 'huc66', 'huc99', 'lockdown168', 'brazil999', 'sagame', 'sexygame',
        'darkadv', 'linkads', 'jsonads', 'magsrv', 'pemsrv', 'exosrv', 'exdynsrv',
        'exoclick', 'doubleclick', 'googles'
    ];
    // label สั้น ๆ ที่ต้องตรงทั้งก้อน ไม่งั้นจะไปโดนโดเมนอื่นที่แค่มีคำนี้อยู่ข้างใน
    const AD_HOST_EXACT_LABELS = ['me356', 'we356'];
    // โดเมนที่สั้นเกินกว่าจะใช้ label เดี่ยว ๆ ได้ (label 't' จะไปโดน t.co ของ Twitter)
    const AD_HOST_EXACT_HOSTS = ['line.me', 't.ly', 'cutt.ly', 'rebrand.ly', 'ibit.ly', 'sxsx.world'];

    function isAdHost(url) {
        if (typeof url !== 'string' || !url) return false;
        let host;
        try {
            host = new URL(url, location.href).hostname.toLowerCase();
        } catch (e) {
            return false;
        }
        if (!host) return false;
        if (AD_HOST_EXACT_HOSTS.some(h => host === h || host.endsWith('.' + h))) return true;
        return host.split('.').some(label => {
            if (!label) return false;
            if (AD_HOST_EXACT_LABELS.includes(label)) return true;
            return AD_HOST_LABELS.some(token => label.includes(token));
        });
    }

    // ซ่อนลิงก์ที่ชี้ไปเว็บโฆษณา/เว็บพนัน (ทำแทน CSS ที่ใช้ substring ของ href)
    function hideAdLinks() {
        document.querySelectorAll('a[href]').forEach(a => {
            if (a.dataset && a.dataset.universalAdChecked) return;
            if (a.dataset) a.dataset.universalAdChecked = '1';
            const href = a.getAttribute('href') || '';
            if (!href || href.charAt(0) === '#') return;
            if (!isAdHost(href)) return;
            a.style.setProperty('display', 'none', 'important');
            a.style.setProperty('pointer-events', 'none', 'important');
        });
    }

    function isVideoAdEndpoint(url) {
        if (!url || typeof url !== 'string') return false;
        return url.includes('linkads.darkadv.com') ||
               url.includes('jsonads.upnerd.net') ||
               url.includes('googles.video') ||
               url.includes('Ads_Video');
    }

    // VAST / VMAP เป็นมาตรฐานกลางของโฆษณาวิดีโอ — จับจาก token ใน URL ไม่ใช่ชื่อโดเมน
    // จึงใช้ได้กับทุก ad server โดยไม่ต้องรอเพิ่มชื่อเว็บทีละเจ้า
    const VAST_TAG_RE = /(^|[^a-z0-9])(vast[0-9]?|vmap|ad[_-]?tag)([^a-z0-9]|$)/i;
    const VAST_QUERY_RE = /(^|&)(vast[a-z0-9_-]*|vmap[a-z0-9_-]*|ad[_-]?tag[a-z0-9_-]*)(=|&|$)/i;

    function isVastAdEndpoint(url) {
        if (!url || typeof url !== 'string') return false;
        const queryStart = url.indexOf('?');
        const path = queryStart === -1 ? url : url.slice(0, queryStart);
        const query = queryStart === -1 ? '' : url.slice(queryStart + 1);
        if (VAST_TAG_RE.test(path)) return true;
        // ชื่อพารามิเตอร์โฆษณา (vastTag=..., adtag=...) ไม่ใช่ค่าที่บังเอิญมีคำว่า vast
        return VAST_QUERY_RE.test(query);
    }

    function isAntiAdblockProbe(url, input, init) {
        if (!url || typeof url !== 'string') return false;
        if (/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i.test(url)) {
            return true;
        }
        const method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        const mode = ((init && init.mode) || (input && input.mode) || '').toLowerCase();
        if (method === 'HEAD' || mode === 'no-cors') {
            return /(googlesyndication\.com\/pagead|doubleclick\.net\/|adservice\.google\.|\/js\/ads\.js(\?|$)|\/prebid-ads\.js(\?|$))/i.test(url);
        }
        return false;
    }

    if (window.fetch) {
        const originalFetch = window.fetch;
        window.fetch = async function (...args) {
            const input = args[0];
            const init = args[1];
            const url = getRequestUrl(input);
            if (isAntiAdblockProbe(url, input, init)) {
                return new Response('', {
                    status: 200,
                    headers: { 'Content-Type': 'application/javascript' }
                });
            }
            if (isVastAdEndpoint(url)) {
                return new Response('<VAST version="3.0"></VAST>', {
                    status: 200,
                    headers: { 'Content-Type': 'application/xml' }
                });
            }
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
            const urlStr = getRequestUrl(url);
            this._mockAdType = null;
            if (isAntiAdblockProbe(urlStr, { method })) {
                this._mockAdType = 'probe';
            } else if (isVastAdEndpoint(urlStr)) {
                this._mockAdType = 'vast';
            } else if (isVideoAdEndpoint(urlStr)) {
                this._mockAdType = 'json';
            }
            return originalOpen.call(this, method, url, ...rest);
        };

        const originalSend = window.XMLHttpRequest.prototype.send;
        window.XMLHttpRequest.prototype.send = function (...args) {
            if (this._mockAdType) {
                // ต้องคืนค่าตาม responseType ของผู้เรียก ไม่งั้นตัวเล่นที่อ่าน VAST เป็น
                // Document (หรือ JSON) จะ parse ไม่ได้แล้วเล่นโฆษณาต่อแทนที่จะข้าม
                const responseType = this.responseType || '';
                const isVast = this._mockAdType === 'vast';
                const mockText = this._mockAdType === 'probe'
                    ? ''
                    : (isVast ? '<VAST version="3.0"></VAST>' : '{}');

                // arraybuffer/blob จำลองไม่ได้แบบไม่โกหกข้อมูล ปล่อยให้ยิงจริง
                if (responseType === 'arraybuffer' || responseType === 'blob') {
                    return originalSend.apply(this, args);
                }

                let mockResponse = mockText;
                if (responseType === 'json') {
                    try { mockResponse = JSON.parse(mockText); } catch (e) { mockResponse = null; }
                } else if (responseType === 'document') {
                    mockResponse = null;
                    try {
                        mockResponse = new DOMParser().parseFromString(
                            mockText || '<VAST version="3.0"></VAST>', 'text/xml'
                        );
                    } catch (e) { }
                }

                const contentType = this._mockAdType === 'probe'
                    ? 'application/javascript'
                    : (isVast ? 'application/xml' : 'application/json');

                Object.defineProperty(this, 'readyState', { configurable: true, get: () => 4 });
                Object.defineProperty(this, 'status', { configurable: true, get: () => 200 });
                Object.defineProperty(this, 'statusText', { configurable: true, get: () => 'OK' });
                Object.defineProperty(this, 'responseURL', { configurable: true, get: () => '' });
                Object.defineProperty(this, 'responseText', { configurable: true, get: () => mockText });
                Object.defineProperty(this, 'response', { configurable: true, get: () => mockResponse });
                Object.defineProperty(this, 'getResponseHeader', {
                    configurable: true,
                    value: (name) => String(name).toLowerCase() === 'content-type' ? contentType : null
                });
                Object.defineProperty(this, 'getAllResponseHeaders', {
                    configurable: true,
                    value: () => `content-type: ${contentType}\r\n`
                });

                this.dispatchEvent(new Event('readystatechange'));
                this.dispatchEvent(new Event('load'));
                this.dispatchEvent(new Event('loadend'));
                return;
            }
            return originalSend.apply(this, args);
        };
    }

    // ========================================================
    // 5. AUTO-SKIP & GATE BYPASS ENGINE
    // ========================================================
    function isElementVisible(el) {
        if (!el) return false;
        return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    }

    function cleanupAntiAdblockOverlays() {
        const prefixes = new Set();

        if (isSafeCssToken(_mdpDeBlockerPrefix)) {
            prefixes.add(_mdpDeBlockerPrefix);
        }
        if (window.mdpDeBlocker && isSafeCssToken(window.mdpDeBlocker.prefix)) {
            prefixes.add(window.mdpDeBlocker.prefix);
        }

        if (document.body && document.body.classList) {
            Array.from(document.body.classList).forEach(cls => {
                const match = cls.match(/^(wp-[a-z0-9]+-[a-z0-9]+)-blur$/i);
                if (match && isSafeCssToken(match[1])) {
                    prefixes.add(match[1]);
                }
            });
        }

        document.querySelectorAll('div[class*="-modal"].active').forEach(el => {
            const text = el.textContent || '';
            if (/please\s+close\s+up\s+the\s+ad\s*blocker|disable\s+ad\s*block.*reload|ad\s*blocker\s+detected/i.test(text)) {
                const classList = el.classList
                    ? Array.from(el.classList)
                    : (typeof el.className === 'string' ? el.className.split(/\s+/) : []);
                classList.forEach(cls => {
                    const match = cls.match(/^([a-zA-Z0-9_-]+)-modal$/);
                    if (match && isSafeCssToken(match[1])) {
                        prefixes.add(match[1]);
                    }
                });
            }
        });

        let cleaned = false;
        prefixes.forEach(prefix => {
            document.querySelectorAll(`.${prefix}-blackout, .${prefix}-wrapper, .${prefix}-modal`).forEach(el => {
                cleaned = true;
                try {
                    el.remove();
                } catch (e) {
                    el.style.display = 'none';
                    el.style.pointerEvents = 'none';
                }
            });

            if (document.body && document.body.classList) {
                Array.from(document.body.classList).forEach(cls => {
                    if (cls.startsWith(`${prefix}-`)) {
                        document.body.classList.remove(cls);
                        cleaned = true;
                    }
                });
            }
        });

        if (cleaned) {
            if (document.body) {
                if (document.body.style) {
                    document.body.style.cursor = '';
                    document.body.style.overflow = '';
                }
                document.body.onselectstart = null;
                document.body.oncontextmenu = null;
            }
            document.oncontextmenu = null;
            document.ondragstart = null;
            document.onkeydown = null;
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', cleanupAntiAdblockOverlays, { once: true });
    } else {
        cleanupAntiAdblockOverlays();
    }

    // ชื่อ class/id ที่บอกว่าเป็นกล่องโฆษณา (ใช้แทนการ hardcode id ของแต่ละเว็บ)
    const AD_NAME_TOKENS = new Set([
        'ad', 'ads', 'adv', 'adbox', 'adslot', 'adunit', 'advert', 'adverts',
        'sponsor', 'sponsored', 'preroll', 'promo', 'commercial'
    ]);

    function hasAdNameToken(el) {
        if (!el) return false;
        const className = typeof el.className === 'string'
            ? el.className
            : (el.getAttribute ? (el.getAttribute('class') || '') : '');
        const raw = `${el.id || ''} ${className}`.toLowerCase();
        if (!raw.trim()) return false;
        return raw.split(/[^a-z0-9]+/).some(token => {
            if (!token) return false;
            if (AD_NAME_TOKENS.has(token)) return true;
            return token.startsWith('advert') || token.startsWith('preroll');
        });
    }

    // แหล่งวิดีโอที่ชี้ไปยัง ad server / CDN โฆษณา — ใช้กับกรณีที่ตัวเล่นเล่นโฆษณา
    // ใน <video> ตัวเดียวกับคลิป แล้วคอนเทนเนอร์ไม่มีชื่อบอกว่าเป็นโฆษณาเลย
    const AD_SOURCE_TOKENS = [
        'vast', 'vmap', 'preroll', 'pre-roll', 'midroll', 'adbreak', 'adserver',
        'exoclick', 'exdynsrv', 'exosrv', 'pemsrv', 'magsrv', 'doubleclick'
    ];
    const AD_SOURCE_PATH_RE = /(^|\/)ads?\//;
    const AD_SOURCE_NAME_RE = /[\/_.-]ads?(\.|\/|_|-)/;

    function looksLikeAdSource(src) {
        if (!src || typeof src !== 'string') return false;
        const lower = src.toLowerCase();
        if (AD_SOURCE_TOKENS.some(token => lower.includes(token))) return true;
        return AD_SOURCE_PATH_RE.test(lower) || AD_SOURCE_NAME_RE.test(lower);
    }

    function looksLikeAdVideo(v) {
        // โหลดมาจาก ad server / VAST tag ชัดเจน ไม่ต้องรอชื่อ class ของคอนเทนเนอร์
        if (looksLikeAdSource(v.currentSrc || v.src || '')) return true;

        const duration = v.duration;
        if (!duration || isNaN(duration) || duration <= 0 || duration >= 90) return false;

        // คอนเทนเนอร์ที่รู้จักจากของเดิม
        if (v.closest('#player_content') || v.closest('#preroll-container') ||
            v.closest('#kokora') || v.id === 'preroll-video') {
            return true;
        }

        // คอนเทนเนอร์ที่ชื่อสื่อว่าเป็นโฆษณา (ตรวจย้อนขึ้นไป 4 ชั้น)
        let node = v.parentElement;
        for (let depth = 0; depth < 4 && node; depth++, node = node.parentElement) {
            if (hasAdNameToken(node)) return true;
        }
        return false;
    }

    let _textScanTick = 0;

    function checkAndBypassAds() {
        // --- 0. ล้างหน้าต่างแจ้งเตือน Anti-Adblock และเอฟเฟกต์เบลอหน้าจอ ---
        cleanupAntiAdblockOverlays();

        // --- 0.2 ซ่อนลิงก์ที่ชี้ไปเว็บโฆษณา/เว็บพนัน (ตรวจที่ hostname) ---
        hideAdLinks();

        // ไม่มี <video> ในเอกสารนี้ = ไม่มีวิดีโอให้ข้าม ทุกอย่างที่เหลือ (กดปุ่ม,
        // ลบ overlay) คือการไปยุ่งกับ UI ของเว็บปกติล้วน ๆ (เช่นเมนู/ปุ่มของ GitHub)
        if (!document.querySelector('video')) return;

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
        const blockingOverlays = document.querySelectorAll('div[id^="overlay-"], .overlay[onclick*="window.open"], #light, .white_content, .white_content2, .white_content3, .white_content02, .white_content03, #adStop, .pppx');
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

        // ค้นหาปุ่มข้ามโฆษณาจากข้อความ (ทำทุก ~1 วินาที เพราะ getComputedStyle/innerText
        // บนทุกปุ่มในทุกเฟรมทุก 350ms ทำให้เกิด layout thrash บนมือถือ)
        if (++_textScanTick % 3 === 0) {
            const allButtons = document.querySelectorAll('button, div[role="button"], a.btn');
            allButtons.forEach(btn => {
                const text = (btn.textContent || '').trim();
                if (/^(ข้ามโฆษณา|ข้าม|กดข้าม|Skip Ad|Skip|Close Ad)/i.test(text) && isElementVisible(btn)) {
                    btn.disabled = false;
                    btn.removeAttribute('disabled');
                    btn.style.pointerEvents = 'auto';
                    try { btn.click(); } catch (e) { }
                }
            });

            // ปุ่มข้ามแบบไอคอน/ไม่มีข้อความ: ตรวจจาก class/id/aria แทนการ hardcode ต่อเว็บ
            const skipLike = document.querySelectorAll(
                '[class*="skip" i], [id*="skip" i], [aria-label*="skip" i], [title*="skip" i]'
            );
            skipLike.forEach(btn => {
                if (!isElementVisible(btn)) return;
                if (btn.tagName === 'A') {
                    const href = btn.getAttribute('href') || '';
                    if (href.startsWith('#')) return; // skip-link เพื่อ accessibility ไม่ใช่โฆษณา
                }
                const label = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''} ${btn.textContent || ''}`;
                if (/skip\s*(to)?\s*(content|main|navigation|search)/i.test(label)) return;
                if (btn.hasAttribute('disabled') || btn.disabled) {
                    btn.disabled = false;
                    btn.removeAttribute('disabled');
                }
                btn.style.pointerEvents = 'auto';
                try { btn.click(); } catch (e) { }
            });
        }

        // --- D. เร่งความเร็วคลิปโฆษณาที่กำลังเล่นอยู่ ---
        const videos = document.querySelectorAll('video');
        videos.forEach(v => {
            if (!looksLikeAdVideo(v)) return;
            try {
                v.muted = true;
                v.playbackRate = 16.0;
                v.currentTime = v.duration;
            } catch (e) { }
        });
    }

    // รันตรวจจับทุก 350ms
    setInterval(checkAndBypassAds, 350);

    // ========================================================
    // 6. ANTI-POPUP (บล็อกหน้าต่างเว็บพนันและเครือข่ายโฆษณาเด้งกวนใจ)
    // ========================================================
    const originalOpen = window.open;
    window.open = function (url, target, features) {
        if (typeof url === 'string' && isAdHost(url)) {
            console.log('[Universal AdBlocker] Blocked popup window:', url);
            return null;
        }
        return originalOpen.call(this, url, target, features);
    };

})();
