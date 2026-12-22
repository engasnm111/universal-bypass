/**
 * Universal Video Ad Skipper & Cleaner - Content Script (MAIN World)
 */
(function () {
    'use strict';

    // ป้องกันการรันซ้ำซ้อนในเฟรมเดียวกัน
    if (window.__universalAdSkipperLoaded) return;
    window.__universalAdSkipperLoaded = true;

    // ========================================================
    // 1. ANTI-ADBLOCK & ANTI-DEVTOOLS BYPASS ENGINE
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
    // 2. PLAYER CONFIG & GLOBAL JWPLAYER HOOKS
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
                        s && (s.label === 'AD' || (typeof s.file === 'string' && /(googles\.video|cdend\.com|cdnbm168|Ads_Video|linkads|jsonads|\/ads?\/)/i.test(s.file)))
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
    // 3. NETWORK INTERCEPTOR (ดักจับ API โฆษณาและ Anti-Adblock Probe)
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
        'exoclick', 'doubleclick', 'googles',
        'lottovip', 'paruay', 'miracle55', 'mammoth88', 'phet168', 'ufaatk',
        'nekoatk', 'javzaza', 'cdnbm168', 'cdend'
    ];
    // Short labels matched as complete hostname labels to avoid substring false positives
    const AD_HOST_EXACT_LABELS = ['me356', 'we356'];
    // Short or exact domains matched by full hostname (so 't.ly' does not match 't.co')
    const AD_HOST_EXACT_HOSTS = [
        'line.me', 't.ly', 'cutt.ly', 'rebrand.ly', 'ibit.ly', 'sxsx.world',
        'c301.cc', 's.gy', '888paruay.com', 'lottovipgo.com', 'xn--365-1kl1e3c8a5a9q.fan'
    ];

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

    function isEmptyOrHashHref(href) {
        return !href || href.charAt(0) === '#';
    }

    function hasNonAdTextOutside(node) {
        const stack = [node];
        while (stack.length > 0) {
            const current = stack.pop();
            const children = current.childNodes || current.children || [];
            for (let i = 0; i < children.length; i++) {
                const child = children[i];
                if (child.nodeType === 3) {
                    if ((child.textContent || child.nodeValue || '').trim().length > 0) {
                        return true;
                    }
                    continue;
                }
                if (child.nodeType !== 1) continue;
                if (child.dataset && child.dataset.universalAdHidden === '1') continue;
                const tag = (child.tagName || '').toUpperCase();
                if (tag === 'UL' || tag === 'OL') continue;
                if (tag === 'BUTTON' && typeof child.matches === 'function' && child.matches('button.terminate-banner, button.close-ad, button.au-ad__x')) {
                    continue;
                }
                stack.push(child);
            }
        }
        return false;
    }

    function collapseAdWrapper(anchor) {
        let node = anchor.parentElement;
        for (let depth = 0; depth < 3 && node; depth++, node = node.parentElement) {
            if (node === document.body || node === document.documentElement) break;
            if (node.querySelector && node.querySelector('video, iframe')) break;
            const isWrapperCandidate =
                (node.tagName || '').toUpperCase() === 'LI' ||
                hasAdNameToken(node) ||
                (typeof node.matches === 'function' && node.matches('.banner, .player-promo-box, .au-ad, [class^="rIdV-"]'));
            if (!isWrapperCandidate) continue;

            const links = node.querySelectorAll ? Array.from(node.querySelectorAll('a[href]')) : [];
            const allLinksSafeToCollapse = links.every(link => {
                const linkHref = link.getAttribute('href') || '';
                if (isEmptyOrHashHref(linkHref)) return true;
                return !!(link.dataset && link.dataset.universalAdHidden === '1');
            });
            if (!allLinksSafeToCollapse) continue;
            if (hasNonAdTextOutside(node)) continue;

            if (node.style) {
                node.style.setProperty('display', 'none', 'important');
                node.style.setProperty('pointer-events', 'none', 'important');
            }
        }
    }

    // Hide links pointing to ad/gambling hosts and re-apply when reused elements mutate href or display
    function hideAdLinks() {
        document.querySelectorAll('a[href]').forEach(a => {
            const href = a.getAttribute('href') || '';
            const prevHref = a.dataset ? a.dataset.universalAdHref : undefined;
            const wasHidden = !!(a.dataset && a.dataset.universalAdHidden === '1');

            if (prevHref === href) {
                if (wasHidden && a.style && a.style.display !== 'none') {
                    a.style.setProperty('display', 'none', 'important');
                    a.style.setProperty('pointer-events', 'none', 'important');
                    collapseAdWrapper(a);
                }
                return;
            }

            if (a.dataset) a.dataset.universalAdHref = href;
            if (isEmptyOrHashHref(href) || !isAdHost(href)) {
                if (a.dataset) delete a.dataset.universalAdHidden;
                return;
            }

            if (a.dataset) a.dataset.universalAdHidden = '1';
            if (a.style) {
                a.style.setProperty('display', 'none', 'important');
                a.style.setProperty('pointer-events', 'none', 'important');
            }
            collapseAdWrapper(a);
        });
    }

    function isAdFragmentEndpoint(url) {
        if (!url || typeof url !== 'string') return false;
        return /\/ads\/player-[a-z0-9_-]+\.html(\?|$)/i.test(url);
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
            if (isAdFragmentEndpoint(url)) {
                return new Response('', {
                    status: 200,
                    headers: { 'Content-Type': 'text/html; charset=utf-8' }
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
            } else if (isAdFragmentEndpoint(urlStr)) {
                this._mockAdType = 'html';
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
                const isHtml = this._mockAdType === 'html';
                const mockText = (this._mockAdType === 'probe' || isHtml)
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
                        mockResponse = isHtml
                            ? new DOMParser().parseFromString('<!doctype html><html><body></body></html>', 'text/html')
                            : new DOMParser().parseFromString(
                                mockText || '<VAST version="3.0"></VAST>', 'text/xml'
                            );
                    } catch (e) { }
                }

                const contentType = this._mockAdType === 'probe'
                    ? 'application/javascript'
                    : (isHtml ? 'text/html; charset=utf-8' : (isVast ? 'application/xml' : 'application/json'));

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
    // 4. AUTO-SKIP & GATE BYPASS ENGINE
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
        'exoclick', 'exdynsrv', 'exosrv', 'pemsrv', 'magsrv', 'doubleclick',
        'googles.video', 'cdend.com', 'cdnbm168', 'ads_video', 'linkads', 'jsonads'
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

    const SKIP_NON_AD_RE = /skip\s*(to)?\s*(content|main|navigation|nav|search|footer)|skip[-_\s]*(back|backward|forward|rewind|ahead|next|prev|previous|sec|second|10|15|30|intro|outro|recap|credits|opening|ending|chapter|episode|track)|(back|backward|forward|rewind|seek|next|prev|previous|intro|outro|recap|credits)[-_\s]*skip/i;
    const INTERSTITIAL_CLOSE_RE = /^(ปิดและดูหนัง|ปิดโฆษณา|ปิดและเล่น|เข้าสู่ตัวเล่น|Close\s+and\s+Watch|Close\s+Ad)/i;

    let _textScanTick = 0;
    let _quickRecheckTimer = null;

    function scheduleQuickRecheck() {
        if (_quickRecheckTimer !== null) return;
        _quickRecheckTimer = setTimeout(() => {
            _quickRecheckTimer = null;
            checkAndBypassAds();
        }, 80);
    }

    function clickControl(btn) {
        if (!btn) return false;
        try {
            if ((btn.hasAttribute && btn.hasAttribute('disabled')) || btn.disabled) {
                btn.disabled = false;
                if (btn.removeAttribute) btn.removeAttribute('disabled');
            }
            if (btn.style) {
                btn.style.pointerEvents = 'auto';
                btn.style.cursor = 'pointer';
            }
            btn.click();
            return true;
        } catch (e) {
            return false;
        }
    }

    function isSafeSkipControl(el) {
        if (!el || !isElementVisible(el)) return false;
        if (el.querySelector && el.querySelector('video, iframe')) return false;
        if ((el.tagName || '').toUpperCase() === 'A') {
            const href = (el.getAttribute && el.getAttribute('href')) || '';
            if (href.charAt(0) === '#') return false;
        }
        const className = typeof el.className === 'string'
            ? el.className
            : (el.getAttribute ? (el.getAttribute('class') || '') : '');
        const ariaLabel = (el.getAttribute && el.getAttribute('aria-label')) || '';
        const title = (el.getAttribute && el.getAttribute('title')) || '';
        const text = (el.textContent || '').trim();
        const metadata = `${el.id || ''} ${className} ${ariaLabel} ${title} ${text}`;
        return !SKIP_NON_AD_RE.test(metadata);
    }

    function bypassPreVideoAdInterstitials() {
        let clicked = false;
        const banners = document.getElementById('banners');
        if (banners && isElementVisible(banners)) {
            banners.querySelectorAll('button, [role="button"]').forEach(btn => {
                if (!isElementVisible(btn)) return;
                const text = (btn.textContent || '').trim();
                if (text.length > 0 && text.length <= 40 && INTERSTITIAL_CLOSE_RE.test(text)) {
                    if (clickControl(btn)) clicked = true;
                }
            });
        }

        document.querySelectorAll('button.au-ad__x, button.terminate-banner').forEach(btn => {
            if (isElementVisible(btn) && clickControl(btn)) {
                clicked = true;
            }
        });

        return clicked;
    }

    function checkAndBypassAds() {
        // --- 0. Clean anti-adblock overlays and blur states ---
        cleanupAntiAdblockOverlays();

        // --- 0.2 Hide links pointing to ad/gambling hosts ---
        hideAdLinks();

        // --- 0.3 Dismiss pre-video ad interstitials and banner close controls ---
        let acted = bypassPreVideoAdInterstitials();

        // Skip overlay removal and player button clicking when this document has no <video>
        if (!document.querySelector('video')) {
            if (acted) scheduleQuickRecheck();
            return;
        }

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

        // --- C. Click visible ad skip buttons ---
        const skipSelectors = [
            'button#skip',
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
                if (isSafeSkipControl(btn) && clickControl(btn)) {
                    acted = true;
                }
            });
        }

        // Throttled text and attribute scan (~1s) to avoid layout churn on mobile
        if (++_textScanTick % 3 === 0) {
            const allButtons = document.querySelectorAll('button, div[role="button"], a.btn');
            allButtons.forEach(btn => {
                const text = (btn.textContent || '').trim();
                if (text.length > 0 && text.length <= 40 && /^(ข้ามโฆษณา|ข้ามได้ใน|ข้าม|กดข้าม|Skip\s+Ad|Skip|Close\s+Ad)/i.test(text) && isSafeSkipControl(btn)) {
                    if (clickControl(btn)) acted = true;
                }
            });

            // Icon-only skip controls detected by class/id/aria/title
            const skipLike = document.querySelectorAll(
                '[class*="skip" i], [id*="skip" i], [aria-label*="skip" i], [title*="skip" i]'
            );
            skipLike.forEach(btn => {
                if (isSafeSkipControl(btn) && clickControl(btn)) {
                    acted = true;
                }
            });
        }

        // --- D. Fast-forward active ad videos ---
        const videos = document.querySelectorAll('video');
        videos.forEach(v => {
            if (!looksLikeAdVideo(v)) return;
            try {
                const hasFiniteDuration = Number.isFinite(v.duration) && v.duration > 0;
                const needsAction = !v.muted || v.playbackRate !== 16.0 || (hasFiniteDuration && v.currentTime < v.duration);
                v.muted = true;
                v.playbackRate = 16.0;
                if (hasFiniteDuration) {
                    v.currentTime = v.duration;
                }
                if (needsAction) acted = true;
            } catch (e) { }
        });

        if (acted) scheduleQuickRecheck();
    }

    // รันตรวจจับทุก 350ms
    setInterval(checkAndBypassAds, 350);

    // ========================================================
    // 5. ANTI-POPUP (บล็อกหน้าต่างเว็บพนันและเครือข่ายโฆษณาเด้งกวนใจ)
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
