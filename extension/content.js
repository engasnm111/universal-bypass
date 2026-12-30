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
    // 2. PLAYER CONFIG & GLOBAL PLAYER HOOKS
    // ========================================================

    // Shared video ad source matcher used by player hooks and active <video> checks
    const AD_SOURCE_TOKENS = [
        'vast', 'vmap', 'preroll', 'pre-roll', 'midroll', 'adbreak', 'adserver',
        'exoclick', 'exdynsrv', 'exosrv', 'pemsrv', 'magsrv', 'realsrv',
        'trafficjunky', 'adtng', 'tsyndicate', 'trafficstars', 'juicyads', 'jads.co',
        'adspyglass', 'asg.vid', 'plugrush', 'eroadvertising', 'trafficfactory', 'twinrdsrv',
        'adsterra', 'adsterratraf', 'monetag', 'propellerads', 'clickadilla', 'galaksion',
        'adcash', 'rollerads', 'traffichunt', 'onclicka', 'trafficforce',
        'highrevenuegate', 'topcreativeformat', 'highperformanceformat',
        'doubleclick', 'googles.video', 'cdend.com', 'cdnbm168', 'ads_video', 'linkads', 'jsonads',
        'namdee.online', 'adsnung'
    ];
    const AD_SOURCE_PATH_RE = /(^|\/)ads?\//;
    const AD_SOURCE_NAME_RE = /[\/_.-]ads?(\.|\/|_|-)/;

    function looksLikeAdSource(src) {
        if (!src || typeof src !== 'string') return false;
        const lower = src.toLowerCase();
        if (AD_SOURCE_TOKENS.some(token => lower.includes(token))) return true;
        return AD_SOURCE_PATH_RE.test(lower) || AD_SOURCE_NAME_RE.test(lower);
    }

    // Hook ระบบตัวเล่น Preroll Playlist
    try {
        Object.defineProperty(window, 'PLAYER_PRE_PLAYLIST_ENABLED', {
            configurable: true,
            enumerable: true,
            get: () => false,
            set: () => { }
        });
    } catch (e) { }

    // Lock popunder-already-shown flags used by HTML5 tube players
    for (const flagName of ['prPuShown', 'puShown']) {
        try {
            Object.defineProperty(window, flagName, {
                configurable: true,
                enumerable: true,
                get: () => true,
                set: () => { }
            });
        } catch (e) {
            try { window[flagName] = true; } catch (e2) { }
        }
    }

    // Neutralize common popunder SDK globals without breaking callers
    try {
        const noopPopunderSdk = {
            add: () => { },
            config: () => { },
            fire: () => { },
            init: () => { },
            destroy: () => { },
            Browser: {}
        };
        Object.defineProperty(window, 'BetterJsPop', {
            configurable: true,
            enumerable: true,
            get: () => noopPopunderSdk,
            set: () => { }
        });
    } catch (e) { }

    const PLAYER_AD_CONFIG_KEYS = [
        'vast', 'vastUrl', 'vastTag', 'vast_url', 'vast_tag',
        'ad_roll', 'adRoll', 'adRolls', 'ad_rolls',
        'preroll', 'preRoll', 'postroll', 'postRoll', 'midroll', 'midRoll',
        'pause_ad', 'pauseAd', 'pauseAds', 'ad_pause', 'ad_start', 'ad_end',
        'advertising', 'adschedule', 'adSchedule', 'adConfig', 'ad_config', 'adList',
        'adv_pre_vast', 'adv_pre_vast_alt', 'adv_post_vast', 'adv_post_vast_alt',
        'adv_pre_src', 'adv_pre_url', 'adv_pre_duration',
        'adv_post_src', 'adv_post_url', 'adv_post_duration',
        'adv_pause_html', 'adv_pause_src', 'adv_pause_url',
        'adv_start_html', 'adv_start_src', 'adv_start_url',
        'adv_end_html', 'adv_end_src', 'adv_end_url',
        'video_click_url', 'popunder_url', 'popunder_url_mobile', 'popunder_duration'
    ];

    function isPlainConfigObject(val) {
        return !!(val && typeof val === 'object' && !Array.isArray(val) && !val.nodeType);
    }

    function stripPlayerAdConfig(config) {
        if (!isPlainConfigObject(config)) return config;
        if ('vastOptions' in config && config.vastOptions && typeof config.vastOptions === 'object') {
            config.vastOptions = { adList: [] };
        }
        for (let i = 0; i < PLAYER_AD_CONFIG_KEYS.length; i++) {
            const key = PLAYER_AD_CONFIG_KEYS[i];
            if (!(key in config)) continue;
            const val = config[key];
            if (Array.isArray(val)) {
                config[key] = [];
            } else if (typeof val === 'string') {
                config[key] = '';
            } else if (typeof val === 'boolean') {
                config[key] = false;
            } else {
                try { delete config[key]; } catch (e) { config[key] = null; }
            }
        }
        return config;
    }

    function sanitizeWindowFlashvars() {
        try {
            const keys = Object.keys(window);
            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                if (key !== 'flashvars' && !key.startsWith('flashvars_')) continue;
                const val = window[key];
                if (val && typeof val === 'object') {
                    stripPlayerAdConfig(val);
                }
            }
        } catch (e) { }
    }

    if (typeof window.flashvars !== 'undefined') {
        stripPlayerAdConfig(window.flashvars);
    }
    try {
        let _flashvarsRef = window.flashvars;
        Object.defineProperty(window, 'flashvars', {
            configurable: true,
            enumerable: true,
            get: () => _flashvarsRef,
            set: (val) => {
                _flashvarsRef = stripPlayerAdConfig(val);
            }
        });
    } catch (e) { }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', sanitizeWindowFlashvars, { once: true });
    } else {
        sanitizeWindowFlashvars();
    }

    // Hook ระบบ JWPlayer สากล และระบบตัวเล่นโฆษณาหลายตัวซ้อน
    function wrapJwplayerInstance(playerInstance) {
        if (!playerInstance || typeof playerInstance !== 'object' || playerInstance.__universalHooked) {
            return playerInstance;
        }
        playerInstance.__universalHooked = true;

        const completeCallbacks = [];
        let adSkipCount = 0;

        function recordCompleteCallback(cb, isOnce) {
            if (typeof cb !== 'function') return;
            for (let i = 0; i < completeCallbacks.length; i++) {
                if (completeCallbacks[i].fn === cb) {
                    completeCallbacks[i].once = Boolean(isOnce);
                    return;
                }
            }
            completeCallbacks.push({ fn: cb, once: Boolean(isOnce) });
        }

        if (typeof playerInstance.on === 'function') {
            const originalOn = playerInstance.on;
            playerInstance.on = function (eventName, cb) {
                if (eventName === 'complete') recordCompleteCallback(cb, false);
                return originalOn.apply(this, arguments);
            };
        }

        if (typeof playerInstance.once === 'function') {
            const originalOnce = playerInstance.once;
            playerInstance.once = function (eventName, cb) {
                if (eventName === 'complete') recordCompleteCallback(cb, true);
                return originalOnce.apply(this, arguments);
            };
        }

        if (typeof playerInstance.off === 'function') {
            const originalOff = playerInstance.off;
            playerInstance.off = function (eventName, cb) {
                if (!eventName) {
                    completeCallbacks.length = 0;
                } else if (eventName === 'complete') {
                    if (typeof cb !== 'function') {
                        completeCallbacks.length = 0;
                    } else {
                        for (let i = completeCallbacks.length - 1; i >= 0; i--) {
                            if (completeCallbacks[i].fn === cb) completeCallbacks.splice(i, 1);
                        }
                    }
                }
                return originalOff.apply(this, arguments);
            };
        }

        if (typeof playerInstance.setup === 'function') {
            const originalSetup = playerInstance.setup;
            playerInstance.setup = function (config) {
                if (config && typeof config === 'object') {
                    // ตัด Ad Schedule ของ JWPlayer แบบปกติ
                    if (config.advertising) delete config.advertising;
                    if (config.adschedule) delete config.adschedule;
                    if (config.schedule) delete config.schedule;

                    // กรองรายการโฆษณาออกจาก playlist เมื่อมีคลิปเนื้อหาหลักเหลืออยู่
                    if (Array.isArray(config.playlist) && config.playlist.length > 1) {
                        const filtered = config.playlist.filter(entry => {
                            if (!entry || typeof entry !== 'object') return true;
                            if (entry.label === 'AD' || entry.isAd === true) return false;
                            if (typeof entry.file === 'string' && looksLikeAdSource(entry.file)) return false;
                            if (Array.isArray(entry.sources) && entry.sources.some(s =>
                                s && (s.label === 'AD' || (typeof s.file === 'string' && looksLikeAdSource(s.file)))
                            )) {
                                return false;
                            }
                            return true;
                        });
                        if (filtered.length >= 1 && filtered.length < config.playlist.length) {
                            config.playlist = filtered;
                        }
                    }

                    // ตรวจจับโฆษณาของ Custom Player และระบบ JWPlayer Ads
                    const sources = Array.isArray(config.sources) ? config.sources : (config.file ? [{ file: config.file }] : []);
                    const isAdSource = sources.some(s =>
                        s && (s.label === 'AD' || (typeof s.file === 'string' && looksLikeAdSource(s.file)))
                    );

                    if (isAdSource && adSkipCount < 15) {
                        adSkipCount += 1;
                        // เร่งให้จบและสั่งข้ามโฆษณาทันที (0 วินาที) แม้ตัวเล่นจะละทิ้ง trigger('complete')
                        setTimeout(() => {
                            try {
                                if (completeCallbacks.length > 0) {
                                    const snapshot = completeCallbacks.slice();
                                    for (let i = completeCallbacks.length - 1; i >= 0; i--) {
                                        if (completeCallbacks[i].once) completeCallbacks.splice(i, 1);
                                    }
                                    for (let i = 0; i < snapshot.length; i++) {
                                        try { snapshot[i].fn.call(playerInstance); } catch (cbErr) { }
                                    }
                                } else if (typeof playerInstance.trigger === 'function') {
                                    playerInstance.trigger('complete');
                                } else if (typeof playerInstance.skipAd === 'function') {
                                    playerInstance.skipAd();
                                }
                            } catch (err) { }
                        }, 0);
                    } else if (!isAdSource) {
                        adSkipCount = 0;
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

    // Wrap Fluid Player constructor to neutralize vastOptions and adList
    function createFluidPlayerWrapper(originalFn) {
        if (typeof originalFn !== 'function' || originalFn.__wrappedByUniversal) {
            return originalFn;
        }
        const wrapper = new Proxy(originalFn, {
            apply(target, thisArg, argumentsList) {
                if (argumentsList.length > 1) {
                    stripPlayerAdConfig(argumentsList[1]);
                }
                return Reflect.apply(target, thisArg, argumentsList);
            }
        });
        try { originalFn.__wrappedByUniversal = true; } catch (e) { }
        return wrapper;
    }

    if (typeof window.fluidPlayer === 'function') {
        window.fluidPlayer = createFluidPlayerWrapper(window.fluidPlayer);
    } else {
        let _fluidPlayerRef = window.fluidPlayer;
        try {
            Object.defineProperty(window, 'fluidPlayer', {
                configurable: true,
                enumerable: true,
                get: () => _fluidPlayerRef,
                set: (val) => {
                    _fluidPlayerRef = createFluidPlayerWrapper(val);
                }
            });
        } catch (e) { }
    }

    // Wrap KVS/KT Player constructor to strip adv_* and popunder_* config keys
    function createKtPlayerWrapper(originalFn) {
        if (typeof originalFn !== 'function' || originalFn.__wrappedByUniversal) {
            return originalFn;
        }
        const wrapper = new Proxy(originalFn, {
            apply(target, thisArg, argumentsList) {
                for (let i = 0; i < argumentsList.length; i++) {
                    if (isPlainConfigObject(argumentsList[i])) {
                        stripPlayerAdConfig(argumentsList[i]);
                    }
                }
                return Reflect.apply(target, thisArg, argumentsList);
            }
        });
        try { originalFn.__wrappedByUniversal = true; } catch (e) { }
        return wrapper;
    }

    if (typeof window.kt_player === 'function') {
        window.kt_player = createKtPlayerWrapper(window.kt_player);
    } else {
        let _ktPlayerRef = window.kt_player;
        try {
            Object.defineProperty(window, 'kt_player', {
                configurable: true,
                enumerable: true,
                get: () => _ktPlayerRef,
                set: (val) => {
                    _ktPlayerRef = createKtPlayerWrapper(val);
                }
            });
        } catch (e) { }
    }

    // Wrap MGP namespace so createPlayer sanitizes flashvars_* and inline ad configs
    function createMgpCreatePlayerWrapper(originalFn) {
        if (typeof originalFn !== 'function' || originalFn.__wrappedByUniversal) {
            return originalFn;
        }
        const wrapper = new Proxy(originalFn, {
            apply(target, thisArg, argumentsList) {
                sanitizeWindowFlashvars();
                for (let i = 0; i < argumentsList.length; i++) {
                    if (isPlainConfigObject(argumentsList[i])) {
                        stripPlayerAdConfig(argumentsList[i]);
                    }
                }
                return Reflect.apply(target, thisArg, argumentsList);
            }
        });
        try { originalFn.__wrappedByUniversal = true; } catch (e) { }
        return wrapper;
    }

    function wrapMgpNamespace(obj) {
        if (!obj || typeof obj !== 'object' || obj.__universalMgpWrapped) {
            return obj;
        }
        try { obj.__universalMgpWrapped = true; } catch (e) { }
        try {
            if (typeof obj.createPlayer === 'function') {
                obj.createPlayer = createMgpCreatePlayerWrapper(obj.createPlayer);
            } else {
                let _createPlayerRef = obj.createPlayer;
                Object.defineProperty(obj, 'createPlayer', {
                    configurable: true,
                    enumerable: true,
                    get: () => _createPlayerRef,
                    set: (val) => {
                        _createPlayerRef = createMgpCreatePlayerWrapper(val);
                    }
                });
            }
        } catch (e) { }
        return obj;
    }

    if (window.MGP && typeof window.MGP === 'object') {
        wrapMgpNamespace(window.MGP);
    } else {
        let _mgpRef = window.MGP;
        try {
            Object.defineProperty(window, 'MGP', {
                configurable: true,
                enumerable: true,
                get: () => _mgpRef,
                set: (val) => {
                    _mgpRef = wrapMgpNamespace(val);
                }
            });
        } catch (e) { }
    }

    // Wrap Video.js constructor to strip ad plugin configs
    function createVideojsWrapper(originalFn) {
        if (typeof originalFn !== 'function' || originalFn.__wrappedByUniversal) {
            return originalFn;
        }
        const wrapper = new Proxy(originalFn, {
            apply(target, thisArg, argumentsList) {
                const opts = argumentsList.length > 1 ? argumentsList[1] : null;
                if (isPlainConfigObject(opts)) {
                    stripPlayerAdConfig(opts);
                    if (isPlainConfigObject(opts.plugins)) {
                        try { delete opts.plugins.vastClient; } catch (e) { opts.plugins.vastClient = undefined; }
                        try { delete opts.plugins.ima; } catch (e) { opts.plugins.ima = undefined; }
                        try { delete opts.plugins.preroll; } catch (e) { opts.plugins.preroll = undefined; }
                    }
                }
                return Reflect.apply(target, thisArg, argumentsList);
            }
        });
        try { originalFn.__wrappedByUniversal = true; } catch (e) { }
        return wrapper;
    }

    if (typeof window.videojs === 'function') {
        window.videojs = createVideojsWrapper(window.videojs);
    } else {
        let _videojsRef = window.videojs;
        try {
            Object.defineProperty(window, 'videojs', {
                configurable: true,
                enumerable: true,
                get: () => _videojsRef,
                set: (val) => {
                    _videojsRef = createVideojsWrapper(val);
                }
            });
        } catch (e) { }
    }

    // Wrap Plyr constructor to disable VAST/IMA ads option
    function createPlyrWrapper(OriginalCtor) {
        if (typeof OriginalCtor !== 'function' || OriginalCtor.__wrappedByUniversal) {
            return OriginalCtor;
        }
        const wrapper = new Proxy(OriginalCtor, {
            construct(target, argumentsList, newTarget) {
                const opts = argumentsList.length > 1 ? argumentsList[1] : null;
                if (isPlainConfigObject(opts) && 'ads' in opts) {
                    opts.ads = { enabled: false, tagUrl: '' };
                }
                return Reflect.construct(target, argumentsList, newTarget);
            }
        });
        try { OriginalCtor.__wrappedByUniversal = true; } catch (e) { }
        return wrapper;
    }

    if (typeof window.Plyr === 'function') {
        window.Plyr = createPlyrWrapper(window.Plyr);
    } else {
        let _plyrRef = window.Plyr;
        try {
            Object.defineProperty(window, 'Plyr', {
                configurable: true,
                enumerable: true,
                get: () => _plyrRef,
                set: (val) => {
                    _plyrRef = createPlyrWrapper(val);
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

    function escapeRegex(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // Fast hostname extractor avoiding new URL() allocations on common and relative URLs
    const FAST_HOST_RE = /^(?:https?:)?\/\/([^\/:?#@[\]]+)(?::\d+)?(?=[\/?#]|$)/i;
    const NON_HTTP_SCHEME_RE = /^(?:javascript|mailto|tel|data|about):/i;

    function extractHostname(url) {
        if (typeof url !== 'string' || !url) return '';
        const trimmed = url.trim();
        if (!trimmed) return '';
        if (trimmed.charCodeAt(0) === 35 || NON_HTTP_SCHEME_RE.test(trimmed)) return '';
        const ch0 = trimmed.charCodeAt(0);
        if ((ch0 === 47 && trimmed.charCodeAt(1) !== 47) || ch0 === 63) {
            return (location && location.hostname) ? location.hostname.toLowerCase() : '';
        }
        const match = FAST_HOST_RE.exec(trimmed);
        if (match) return match[1].toLowerCase();
        try {
            return new URL(trimmed, location.href).hostname.toLowerCase();
        } catch (e) {
            return '';
        }
    }

    // ชื่อโดเมนที่บ่งชี้ว่าเป็นโฆษณา/เว็บพนัน — เทียบที่ hostname เท่านั้น
    // (เดิมเทียบ substring ของ URL ทั้งเส้น ทำให้ลิงก์ปกติที่มีคำว่า bet/slot
    //  ในพาธหรือ query โดนบล็อก/ซ่อนไปด้วย)
    const AD_HOST_LABELS = [
        'ufa', 'ufabet', 'bet365', 'sbobet', 'casino', 'baccarat', 'pgslot', 'gclub',
        'chokbet', 'huc66', 'huc99', 'lockdown168', 'brazil999', 'sagame', 'sexygame',
        'darkadv', 'linkads', 'jsonads', 'magsrv', 'pemsrv', 'exosrv', 'exdynsrv',
        'exoclick', 'doubleclick', 'googles',
        'trafficjunky', 'realsrv', 'tsyndicate', 'trafficstars', 'juicyads', 'adspyglass',
        'plugrush', 'eroadvertising', 'popads', 'popcash', 'clickadu', 'hilltopads',
        'trafficfactory', 'twinrdsrv', 'crakrevenue', 'xlivrdr', 'rmhfrtnd',
        'adsterra', 'adsterratraf', 'highrevenuegate', 'profitablegatecpm', 'effectivegatecpm',
        'highcpmgate', 'topcreativeformat', 'highperformanceformat', 'monetag', 'propellerads',
        'propellerclick', 'alwingulla', 'onclkds', 'clickadilla', 'galaksion', 'adcash',
        'betterjspop', 'rollerads', 'traffichunt', 'onclicka', 'highwebmedia', 'traffdaq',
        'popunder', 'popmyads', 'admaven', 'ad-maven', 'trafficforce',
        'betflik', 'slotxo', 'joker123', 'ambbet', 'spinix', 'superslot', 'slotpg', 'pg888',
        'ufa888', 'ufa168', 'sagaming', 'sexybaccarat', '1xbet', 'dafabet', 'kubet',
        'huaylike', 'ruay99', 'heng99', 'thailotto', 'jilislot',
        'df-play', 'happyluke', 'income88', 'ssgame', 'ricco289', 'sbfplay', 'x-venus', 'namdee',
        'boston777', 'mahagame', 'hydra888', 'juad888', 'panama888', 'jinda888', 'ufazeed', 'lotto432',
        'lottovip', 'paruay', 'miracle55', 'mammoth88', 'phet168', 'ufaatk',
        'dooball168', 'funky99',
        'nekoatk', 'javzaza', 'cdnbm168', 'cdend'
    ];
    // Short labels matched as complete hostname labels to avoid substring false positives
    const AD_HOST_EXACT_LABELS = ['me356', 'we356', 'adtng', 'tsdtocl', 'xlirdr', 'mnaspm', 'a-ads', 'w88', 'fun88'];
    // Short or exact domains matched by full hostname (so 't.ly' does not match 't.co')
    const AD_HOST_EXACT_HOSTS = [
        't.ly', 'cutt.ly', 'rebrand.ly', 'ibit.ly', 'sxsx.world',
        'c301.cc', 'ctmx.pro', 's.gy', '888paruay.com', 'lottovipgo.com', 'xn--365-1kl1e3c8a5a9q.fan',
        'jads.co', 'asg.vid', 'ts-ad.net', 'bngpt.com',
        'propu.sh', 'yldbt.com', 'go.onclasrv.com', 's.optnx.com'
    ];

    const AD_HOST_LABEL_RE = new RegExp(AD_HOST_LABELS.map(escapeRegex).join('|'));
    const AD_HOST_EXACT_LABEL_SET = new Set(AD_HOST_EXACT_LABELS);
    const _adHostCache = new Map();

    // Strict ad-delivery network hosts eligible for fetch/XHR response neutralization
    const AD_NETWORK_API_LABELS = [
        'trafficjunky', 'exoclick', 'exdynsrv', 'exosrv', 'magsrv', 'pemsrv',
        'realsrv', 'tsyndicate', 'trafficstars', 'juicyads', 'adspyglass',
        'plugrush', 'eroadvertising', 'popads', 'popcash', 'clickadu',
        'hilltopads', 'trafficfactory', 'twinrdsrv',
        'adsterra', 'adsterratraf', 'highrevenuegate', 'profitablegatecpm', 'effectivegatecpm',
        'highcpmgate', 'topcreativeformat', 'highperformanceformat', 'monetag', 'propellerads',
        'propellerclick', 'alwingulla', 'onclkds', 'clickadilla', 'galaksion', 'adcash',
        'betterjspop', 'rollerads', 'traffichunt', 'onclicka', 'traffdaq',
        'popunder', 'popmyads', 'admaven', 'ad-maven', 'trafficforce'
    ];
    const AD_NETWORK_API_EXACT_LABELS = ['adtng', 'tsdtocl'];
    const AD_NETWORK_API_EXACT_HOSTS = [
        'jads.co', 'asg.vid', 'ts-ad.net',
        'propu.sh', 'yldbt.com', 'go.onclasrv.com', 's.optnx.com'
    ];

    const AD_NETWORK_API_LABEL_RE = new RegExp(AD_NETWORK_API_LABELS.map(escapeRegex).join('|'));
    const AD_NETWORK_API_EXACT_LABEL_SET = new Set(AD_NETWORK_API_EXACT_LABELS);
    const _adNetworkHostCache = new Map();

    function matchHostLists(host, exactHosts, exactLabelSet, labelRe, cache) {
        if (!host) return false;
        const cached = cache.get(host);
        if (cached !== undefined) return cached;
        let matched = exactHosts.some(h => host === h || host.endsWith('.' + h));
        if (!matched) {
            const labels = host.split('.');
            for (let i = 0; i < labels.length; i++) {
                const label = labels[i];
                if (!label) continue;
                if (exactLabelSet.has(label) || labelRe.test(label)) {
                    matched = true;
                    break;
                }
            }
        }
        if (cache.size >= 512) cache.clear();
        cache.set(host, matched);
        return matched;
    }

    function isAdNetworkHost(url) {
        return matchHostLists(
            extractHostname(url),
            AD_NETWORK_API_EXACT_HOSTS,
            AD_NETWORK_API_EXACT_LABEL_SET,
            AD_NETWORK_API_LABEL_RE,
            _adNetworkHostCache
        );
    }

    function getAcceptHeader(input, init) {
        const sources = [init && init.headers, input && input.headers];
        for (let i = 0; i < sources.length; i++) {
            const headers = sources[i];
            if (!headers) continue;
            if (typeof headers.get === 'function') {
                const val = headers.get('accept');
                if (val) return String(val);
            } else if (typeof headers === 'object') {
                const keys = Object.keys(headers);
                for (let j = 0; j < keys.length; j++) {
                    if (keys[j].toLowerCase() === 'accept') {
                        return String(headers[keys[j]]);
                    }
                }
            }
        }
        return '';
    }

    function classifyAdNetworkMockType(url, acceptHeader, responseType) {
        const urlStr = typeof url === 'string' ? url : '';
        const accept = typeof acceptHeader === 'string' ? acceptHeader : '';
        if (responseType === 'json' || /\.json(\?|$)|[?&]format=json|\/api\//i.test(urlStr) || /application\/json/i.test(accept)) {
            return 'json';
        }
        if (/\.html?(\?|$)/i.test(urlStr)) {
            return 'html';
        }
        if (responseType === 'document' || /(tj_ads_video|splash\.php|video\.php|vast|vmap|preroll|\.xml(\?|$)|[?&]format=(xml|vast))/i.test(urlStr) || /application\/xml|text\/xml/i.test(accept)) {
            return 'vast';
        }
        return 'empty';
    }

    function isAdHost(url) {
        return matchHostLists(
            extractHostname(url),
            AD_HOST_EXACT_HOSTS,
            AD_HOST_EXACT_LABEL_SET,
            AD_HOST_LABEL_RE,
            _adHostCache
        );
    }

    function isSameOriginUrl(url) {
        if (typeof url !== 'string' || !url) return false;
        const trimmed = url.trim();
        if (!trimmed) return false;
        const ch0 = trimmed.charCodeAt(0);
        if (ch0 === 35 || ch0 === 63 || (ch0 === 47 && trimmed.charCodeAt(1) !== 47)) {
            return true;
        }
        try {
            const parsed = new URL(trimmed, location.href);
            if (location && location.origin && location.origin !== 'null') {
                return parsed.origin === location.origin;
            }
            const curHost = (location && location.hostname) ? location.hostname.toLowerCase() : '';
            return Boolean(curHost && parsed.hostname.toLowerCase() === curHost);
        } catch (e) {
            const curHost = (location && location.hostname) ? location.hostname.toLowerCase() : '';
            const targetHost = extractHostname(trimmed);
            return Boolean(curHost && targetHost && targetHost === curHost);
        }
    }

    function isLinePromoUrl(url) {
        const host = extractHostname(url);
        if (!host) return false;
        if (host === 'lin.ee' || host === 'page.line.me') return true;
        if (host === 'line.me') {
            try {
                const pathname = new URL(url.trim(), location.href).pathname;
                return /^\/(?:r\/)?ti\/p(?:\/|$)/i.test(pathname);
            } catch (e) {
                return /(?:^|\/\/)line\.me\/(?:r\/)?ti\/p(?:\/|[?#]|$)/i.test(String(url));
            }
        }
        return false;
    }

    function isBannerContextForPromoLink(a, imgs) {
        if (imgs && imgs.length > 0 && (a.textContent || '').trim() === '') return true;
        if (hasAdNameToken(a) || hasAdNameToken(a.parentElement)) return true;
        if (a.closest && a.closest('.banner, .ads, .player-ads, .watch-bnn, .player-promo-box, .au-ad, .rdads-zone, .video-player-banner, .video-player-banners-left, .video-player-banners-right, .img, .img01, .film-details, .film-icerik, .film-iframe-alt, .film-iframe, .white_content, .white_content2, .white_content3, .white_content02, .white_content03, #light, #banners')) {
            return true;
        }
        const href = (a.getAttribute && a.getAttribute('href')) || a.href || '';
        return isInvisibleClickjackAnchor(a, href);
    }

    function isBlockedPopupUrl(url) {
        return typeof url === 'string' && Boolean(url) && !isSameOriginUrl(url) && (isAdHost(url) || isLinePromoUrl(url));
    }

    const _checkedAnchorHref = new WeakMap();
    const _hiddenAnchors = new WeakSet();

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
                if (_hiddenAnchors.has(child)) continue;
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
                (typeof node.matches === 'function' && node.matches('.banner, .player-promo-box, .au-ad, .watch-bnn, .Anadvertisement0, [class*="Anadvertisement"], [class^="rIdV-"]'));
            if (!isWrapperCandidate) continue;

            const links = node.querySelectorAll ? Array.from(node.querySelectorAll('a[href]')) : [];
            const allLinksSafeToCollapse = links.every(link => {
                const linkHref = link.getAttribute('href') || '';
                if (isEmptyOrHashHref(linkHref)) return true;
                return _hiddenAnchors.has(link);
            });
            if (!allLinksSafeToCollapse) continue;
            if (hasNonAdTextOutside(node)) continue;

            if (node.style) {
                node.style.setProperty('display', 'none', 'important');
                node.style.setProperty('pointer-events', 'none', 'important');
            }
        }
    }

    function isAdBannerAnchor(a, href, imgs) {
        if (!isEmptyOrHashHref(href) && !isSameOriginUrl(href)) {
            if (isAdHost(href)) return true;
            if (isLinePromoUrl(href) && isBannerContextForPromoLink(a, imgs)) return true;
        }
        if (imgs && imgs.length > 0) {
            for (let i = 0; i < imgs.length; i++) {
                const img = imgs[i];
                const imgSrc = (img.getAttribute && (img.getAttribute('src') || img.getAttribute('data-src'))) || img.src || '';
                if (!imgSrc) continue;
                if (isAdHost(imgSrc) || /imgAnadvertisement/i.test(imgSrc)) return true;
            }
            const rel = (a.getAttribute && a.getAttribute('rel')) || '';
            const target = ((a.getAttribute && a.getAttribute('target')) || '').toLowerCase();
            if (/\bsponsored\b/i.test(rel) && target === '_blank' && (a.textContent || '').trim() === '') {
                if (a.closest && a.closest('.film-details, .film-icerik, .film-iframe-alt, .film-iframe, .banner, .ads, .player-ads')) {
                    return true;
                }
            }
        }
        return false;
    }

    // Hide links pointing to ad/gambling hosts or ad-image banners via WeakMap/WeakSet with zero DOM attribute writes on clean links
    function hideAdLinks() {
        document.querySelectorAll('a[href]').forEach(a => {
            const href = a.getAttribute('href') || '';
            const imgs = a.querySelectorAll ? a.querySelectorAll('img') : [];
            let imgKey = '';
            for (let i = 0; i < imgs.length; i++) {
                const img = imgs[i];
                const src = (img.getAttribute && (img.getAttribute('src') || img.getAttribute('data-src'))) || img.src || '';
                if (src) imgKey += src + ';';
            }
            const cacheKey = `${href}|${imgKey}`;
            const prevKey = _checkedAnchorHref.get(a);
            const wasHidden = _hiddenAnchors.has(a);

            if (prevKey === cacheKey) {
                if (wasHidden && a.style && a.style.display !== 'none') {
                    a.style.setProperty('display', 'none', 'important');
                    a.style.setProperty('pointer-events', 'none', 'important');
                    collapseAdWrapper(a);
                }
                return;
            }

            _checkedAnchorHref.set(a, cacheKey);
            if (!isAdBannerAnchor(a, href, imgs)) {
                if (wasHidden) _hiddenAnchors.delete(a);
                return;
            }

            _hiddenAnchors.add(a);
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
            if (isAdNetworkHost(url)) {
                const mockType = classifyAdNetworkMockType(url, getAcceptHeader(input, init), '');
                if (mockType === 'json') {
                    return new Response('{}', {
                        status: 200,
                        headers: { 'Content-Type': 'application/json' }
                    });
                }
                if (mockType === 'html') {
                    return new Response('', {
                        status: 200,
                        headers: { 'Content-Type': 'text/html; charset=utf-8' }
                    });
                }
                if (mockType === 'vast') {
                    return new Response('<VAST version="3.0"></VAST>', {
                        status: 200,
                        headers: { 'Content-Type': 'application/xml' }
                    });
                }
                return new Response('', {
                    status: 200,
                    headers: { 'Content-Type': 'text/plain' }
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
            this._mockAdUrl = urlStr;
            if (isAntiAdblockProbe(urlStr, { method })) {
                this._mockAdType = 'probe';
            } else if (isAdFragmentEndpoint(urlStr)) {
                this._mockAdType = 'html';
            } else if (isVastAdEndpoint(urlStr)) {
                this._mockAdType = 'vast';
            } else if (isVideoAdEndpoint(urlStr)) {
                this._mockAdType = 'json';
            } else if (isAdNetworkHost(urlStr)) {
                this._mockAdType = 'adnet';
            }
            return originalOpen.call(this, method, url, ...rest);
        };

        const originalSend = window.XMLHttpRequest.prototype.send;
        window.XMLHttpRequest.prototype.send = function (...args) {
            if (this._mockAdType) {
                const responseType = this.responseType || '';
                // arraybuffer/blob จำลองไม่ได้แบบไม่โกหกข้อมูล ปล่อยให้ยิงจริง
                if (responseType === 'arraybuffer' || responseType === 'blob') {
                    return originalSend.apply(this, args);
                }

                // ต้องคืนค่าตาม responseType ของผู้เรียก ไม่งั้นตัวเล่นที่อ่าน VAST เป็น
                // Document (หรือ JSON) จะ parse ไม่ได้แล้วเล่นโฆษณาต่อแทนที่จะข้าม
                const resolvedType = this._mockAdType === 'adnet'
                    ? classifyAdNetworkMockType(this._mockAdUrl || '', '', responseType)
                    : this._mockAdType;
                const isVast = resolvedType === 'vast';
                const isHtml = resolvedType === 'html';
                const isJson = resolvedType === 'json';
                const mockText = isVast
                    ? '<VAST version="3.0"></VAST>'
                    : (isJson ? '{}' : '');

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

                const contentType = resolvedType === 'probe'
                    ? 'application/javascript'
                    : (isHtml
                        ? 'text/html; charset=utf-8'
                        : (isVast
                            ? 'application/xml'
                            : (isJson ? 'application/json' : 'text/plain')));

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
        if (!el || el.hidden === true) return false;
        const hasComputedStyle = typeof window.getComputedStyle === 'function';
        let cur = el;
        while (cur && cur !== document.body && cur !== document.documentElement) {
            if (cur.hidden === true) return false;
            if (cur.style && (cur.style.display === 'none' || cur.style.visibility === 'hidden' || cur.style.opacity === '0')) {
                return false;
            }
            if (hasComputedStyle && cur.nodeType === 1) {
                try {
                    const cs = window.getComputedStyle(cur);
                    if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse' || parseFloat(cs.opacity) === 0)) {
                        return false;
                    }
                } catch (e) { }
            }
            cur = cur.parentElement;
        }
        if (el.offsetWidth > 0 || el.offsetHeight > 0) return true;
        if (typeof el.getClientRects === 'function') {
            const rects = el.getClientRects();
            for (let i = 0; i < rects.length; i++) {
                const r = rects[i];
                if (r && r.width > 0 && r.height > 0) return true;
            }
        }
        return false;
    }

    function cleanupAntiAdblockOverlays(shouldScanModals = true) {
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

        if (shouldScanModals) {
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
        }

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
        const raw = `${el.id || ''} ${className}`
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .toLowerCase()
            .replace(/\b(ad[-_\s]?free|no[-_\s]?ads?|ad[-_\s]?created)\b/g, ' ');
        if (!raw.trim()) return false;
        return raw.split(/[^a-z0-9]+/).some(token => {
            if (!token) return false;
            if (AD_NAME_TOKENS.has(token)) return true;
            return token.startsWith('advert') || token.startsWith('preroll');
        });
    }

    function looksLikeAdVideo(v, hasVisibleAdSkip = false) {
        // โหลดมาจาก ad server / VAST tag ชัดเจน ไม่ต้องรอชื่อ class ของคอนเทนเนอร์
        if (looksLikeAdSource(v.currentSrc || v.src || '')) return true;

        const duration = v.duration;
        if (!duration || isNaN(duration) || duration <= 0 || duration >= 90) return false;

        // Short clip playing while an ad-skip control is visible (same-origin custom pre-roll wrappers)
        if (hasVisibleAdSkip) return true;

        // คอนเทนเนอร์ที่รู้จักจากของเดิมและตัวเล่น HTML5 ยอดนิยม
        if (v.closest('#player_content') || v.closest('#preroll-container') ||
            v.closest('#kokora') || v.id === 'preroll-video' ||
            v.closest('.jw-flag-ads, .mgp_ad, .mgp_adWrapper, .mgp_adContainer, .vast-container, .fluid_ad_container, .kt_adv')) {
            return true;
        }

        // คอนเทนเนอร์ที่ชื่อสื่อว่าเป็นโฆษณา (ตรวจย้อนขึ้นไป 6 ชั้น)
        let node = v.parentElement;
        for (let depth = 0; depth < 6 && node && node !== document.body && node !== document.documentElement; depth++, node = node.parentElement) {
            if (hasAdNameToken(node)) return true;
        }
        return false;
    }

    const SKIP_NON_AD_RE = /skip[-_\s]*(to[-_\s]*)?(content|main|navigation|nav|search|footer)|skip[-_\s]*(back|backward|forward|rewind|ahead|next|prev|previous|sec|second|10|15|30|intro|outro|recap|credits|opening|ending|chapter|episode|track)|\b(back|backward|forward|rewind|seek|next|prev|previous|intro|outro|recap|credits)[-_\s]*skip|\b(rewind|fast[-_\s]?forward|seek[-_\s]?(back|backward|forward|ahead)|(?:back|backward|forward|replay|jump[-_\s]?(?:back|backward|forward|ahead))\s+\d+\s*(?:s|sec|secs|seconds?)?|(?:next|prev|previous)\s+(?:episode|chapter|track|video|part))\b|(?:^|[\s(])[+-]\s*\d+\s*(?:s|sec|secs|seconds?|วิ|วินาที|秒)?(?=$|[\s)])|ข้าม(การนำทาง|ไป(ยัง)?(เนื้อหา|หน้าหลัก|เมนู|ส่วนหลัก|ข้างหน้า)|ย้อนกลับ|บทนำ|อินโทร|เครดิต|ตอน|เพลง)|ย้อน(กลับ|หลัง)|ถอยหลัง|ไปข้างหน้า|เดินหน้า|กรอ(กลับ|ไปข้างหน้า)|ตอน(ก่อนหน้า|ถัดไป)|后退|前进|快退|快进|上一集|下一集|巻き戻し|早送り/i;
    const INTERSTITIAL_CLOSE_RE = /^(ปิดและดูหนัง|ปิดโฆษณา|ปิดและเล่น|เข้าสู่ตัวเล่น|ปิดเพื่อดูคลิป|ปิดและดูคลิป|ดูคลิปต่อ|ข้ามโฆษณานี้|กดเพื่อข้าม|ปิดป้ายโฆษณา|Close\s+and\s+Watch|Close\s+Ad)/i;
    const SKIP_BUTTON_TEXT_RE = /^(ข้ามโฆษณา|ข้ามโฆษณานี้|กดข้ามโฆษณา|กดข้ามได้ใน|ข้ามได้ใน|กดเพื่อข้าม|ปิดเพื่อดูคลิป|ปิดและดูคลิป|ดูคลิปต่อ|ปิดป้ายโฆษณา|Skip\s+Ad|Skip\s+in\b|Close\s+Ad|Close\s+Advertisement|(?:ข้าม|กดข้าม|Skip)(?:\s*[\d▶►▸⏭⏩»›>→⇒×✕✖]+|\s*(?:ใน|in)\s*\d+\s*(?:วิ|วินาที|s|sec|seconds?)?)?\s*$)/i;
    const EXPLICIT_SKIP_ICON_LIGATURE_RE = /\b(skip_next|fast_forward|play_arrow|close|clear|chevron_right|arrow_forward|navigate_next)\b/gi;
    const EXPLICIT_SKIP_DECORATIVE_RE = /[▶►▸⏭⏩»›>→⇒×✕✖✗•|[\]()\uFE0F]+/g;
    const EXPLICIT_AD_SKIP_CLEAN_RE = /^(ข้ามโฆษณานี้|ข้ามโฆษณา(\s*(ใน)?\s*\d*\s*(วิ|วินาที|s)?)?|กดข้ามโฆษณา|กดข้ามได้ใน\s*\d*\s*(วิ|วินาที|s)?|ข้ามได้ใน\s*\d*\s*(วิ|วินาที|s)?|ข้ามใน\s*\d+\s*(วิ|วินาที|s)?|ปิดโฆษณา|ปิดและดูหนัง|ปิดเพื่อดูคลิป|ปิดและดูคลิป|skip\s+ads?(\s+in\s+\d+\s*(s|sec|seconds?)?)?|skip\s+in\s+\d+\s*(s|sec|seconds?)?|close\s+ads?|close\s+advertisement)$/i;

    function isExplicitAdSkipText(rawText) {
        if (!rawText || rawText.length > 45) return false;
        const cleaned = rawText
            .replace(EXPLICIT_SKIP_ICON_LIGATURE_RE, ' ')
            .replace(EXPLICIT_SKIP_DECORATIVE_RE, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        if (!cleaned) return false;
        return EXPLICIT_AD_SKIP_CLEAN_RE.test(cleaned);
    }

    function isNavigatingAnchor(el) {
        if (!el || (el.tagName || '').toUpperCase() !== 'A') return false;
        const href = ((el.getAttribute && el.getAttribute('href')) || '').trim();
        if (!href || href.charAt(0) === '#' || /^javascript:/i.test(href)) return false;
        return true;
    }
    const EXPLICIT_SKIP_FAST_SELECTORS = 'button, [role="button"], [onclick], [class*="skip" i], [id*="skip" i], [class*="btn" i]';
    const EXPLICIT_SKIP_BROAD_SELECTORS = 'button, a, [role="button"], [onclick], [class*="skip" i], [id*="skip" i], [class*="ad" i], [id*="ad" i], [class*="btn" i], [class*="close" i]';
    const ACTIVE_AD_SKIP_CONTROLS = '#skipAdBtn, #skip-ads-btn, .skipads, .videoAdUiSkipButton, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button, .jw-skip, .mgp_skip, .fluid_ad_skip_button, .kt_imgrc_skip, .skip-btn[onclick*="skipAd"], div[id^="skip-"][onclick*="skipAd"]';
    const SKIP_LIKE_INTERACTIVE_SELECTORS = [
        'button[class*="skip" i]', 'button[id*="skip" i]', 'button[aria-label*="skip" i]', 'button[title*="skip" i]',
        '[role="button"][class*="skip" i]', '[role="button"][id*="skip" i]', '[role="button"][aria-label*="skip" i]', '[role="button"][title*="skip" i]',
        '[onclick][class*="skip" i]', '[onclick][id*="skip" i]'
    ].join(', ');
    const YT_HOSTS = ['youtube.com', 'youtu.be', 'youtube-nocookie.com'];
    const YT_AD_SKIP_SELECTORS = '.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button';
    const _dispatchedAdEndedAt = new WeakMap();

    const BLOCKING_OVERLAY_SELECTORS = [
        'div[id^="overlay-"]',
        '.overlay[onclick*="window.open"]',
        '#light',
        '.white_content',
        '.white_content2',
        '.white_content3',
        '.white_content02',
        '.white_content03',
        '#adStop',
        '.pppx',
        '.mgp_pauseAd',
        '.mgp_pauseOverlay',
        '.player_ad',
        '.fluid_nonLinear_ad',
        '.kt_adv',
        '.adsbytrafficjunky',
        '.trafficjunky-float-right',
        '.overlay-advertising',
        '.exo-native-widget',
        'ins.eas6a97888e',
        '.xplayer-ads',
        '.plyr__ads',
        '.vast-player',
        '.vjs-ima-ad-container',
        '.video-ad-overlay',
        '.happy-under-player',
        '.happy-inside-player',
        '.wpst-ad',
        '.wps-ad',
        '.sponsor-banner',
        '.under-player-ad',
        '.above-player-ad',
        '.player-ad-overlay',
        'div[id^="exo_"]',
        'div[id^="ts_ad_"]',
        'iframe[src*="trafficjunky"]',
        'iframe[src*="adtng.com"]',
        'iframe[src*="adtng.net"]',
        'iframe[src*="realsrv.com"]',
        'iframe[src*="tsyndicate.com"]',
        'iframe[src*="exdynsrv.com"]',
        'iframe[src*="juicyads.com"]',
        'iframe[src*="jads.co"]',
        'iframe[src*="adspyglass"]',
        'iframe[src*="trafficfactory.biz"]',
        'iframe[src*="adsterra"]',
        'iframe[src*="propellerads"]',
        'iframe[src*="monetag"]',
        'iframe[src*="clickadilla"]',
        'iframe[src*="galaksion"]',
        'iframe[src*="adcash"]',
        'iframe[src*="trafficstars"]',
        'iframe[src*="highrevenuegate"]',
        'iframe[src*="topcreativeformat"]',
        'iframe[src*="highperformanceformat"]'
    ].join(', ');

    const SKIP_SELECTORS_COMBINED = [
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
        '.ytp-ad-skip-button-modern',
        '.ytp-skip-ad-button',
        '.fluid_button_skip',
        '.jw-skip',
        '.mgp_skip',
        '.mgp-skip-button',
        '.mgp_skipAd',
        '.mgp_adSkip',
        '.mgplayer-skip',
        '.vast-skip-button',
        '#vast-skip-box',
        '.vast-skip-box',
        '.fp-skip-btn',
        '.fluid_ad_skip_button',
        '.kt_imgrc_skip',
        '.ad-skip-button',
        '.skip-ad-btn',
        '.vjs-skip-ad-button',
        '.ima-skip-button',
        '.xplayer-ads-skip',
        '.ad-skip',
        '.skip_ad',
        '.skip-advertising',
        '.close-ad-btn',
        '#close-ad',
        '.vast-blocker-skip',
        'div[onclick*="skip" i]',
        'span[onclick*="skip" i]',
        'a[onclick*="skip" i]',
        '[data-tracking="track-close-btn-ad"]'
    ].join(', ');

    function getVideos() {
        return typeof document.getElementsByTagName === 'function'
            ? document.getElementsByTagName('video')
            : document.querySelectorAll('video');
    }

    const _hasMutationObserver = typeof MutationObserver === 'function';
    let _domDirty = true;
    let _isMutatingDom = false;
    let _idleTick = 0;
    let _flashvarsScanCount = 0;
    let _textScanTick = 0;
    let _quickRecheckTimer = null;

    function startDomObserver() {
        if (!_hasMutationObserver || !document.documentElement) return;
        try {
            const observer = new MutationObserver(() => {
                if (!_isMutatingDom) _domDirty = true;
            });
            observer.observe(document.documentElement, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['href', 'src', 'class', 'style', 'disabled', 'aria-disabled']
            });
        } catch (e) { }
    }

    if (document.documentElement) {
        startDomObserver();
    } else if (typeof document.addEventListener === 'function') {
        document.addEventListener('DOMContentLoaded', startDomObserver, { once: true });
    }

    if (typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                _domDirty = true;
                scheduleQuickRecheck();
            }
        });
    }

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
            if (btn.hasAttribute && btn.hasAttribute('aria-disabled') && btn.removeAttribute) {
                btn.removeAttribute('aria-disabled');
            }
            if (btn.style) {
                btn.style.pointerEvents = 'auto';
                btn.style.cursor = 'pointer';
            }
            if (typeof btn.dispatchEvent === 'function') {
                try {
                    if (typeof PointerEvent === 'function') {
                        btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
                        btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true }));
                    }
                    if (typeof MouseEvent === 'function') {
                        btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
                        btn.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
                    }
                } catch (evErr) { }
            }
            btn.click();
            return true;
        } catch (e) {
            return false;
        }
    }

    const AD_SKIP_ATTR_RE = /(^|[^a-z0-9])(vast|vmap|ima|preroll|midroll|skipads?|adskip|skip[-_\s]?ads?|ads?[-_\s]?skip|advert[a-z0-9]*|sponsor[a-z0-9]*|commercial)([^a-z0-9]|$)|โฆษณา/i;
    const AD_CONTAINER_ATTR_RE = /(^|[^a-z0-9])(vast|vmap|ima|preroll|midroll)([^a-z0-9]|$)/i;

    function hasAdSkipContext(el) {
        if (!el) return false;
        const text = (el.textContent || '').trim();
        if (isExplicitAdSkipText(text)) return true;

        const ariaLabel = (el.getAttribute && el.getAttribute('aria-label')) || '';
        const title = (el.getAttribute && el.getAttribute('title')) || '';
        const onclick = (el.getAttribute && el.getAttribute('onclick')) || '';
        if (isExplicitAdSkipText(ariaLabel.trim()) || isExplicitAdSkipText(title.trim())) {
            return true;
        }

        const className = typeof el.className === 'string'
            ? el.className
            : (el.getAttribute ? (el.getAttribute('class') || '') : '');
        const ownAttrs = `${el.id || ''} ${className} ${ariaLabel} ${title} ${onclick}`
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .replace(/\b(ad[-_\s]?free|no[-_\s]?ads?|ad[-_\s]?created)\b/gi, ' ');
        if (hasAdNameToken(el) || AD_SKIP_ATTR_RE.test(ownAttrs)) {
            return true;
        }

        let node = el.parentElement;
        for (let depth = 0; depth < 6 && node && node !== document.body && node !== document.documentElement; depth++, node = node.parentElement) {
            if (hasAdNameToken(node)) return true;
            const nodeClass = typeof node.className === 'string'
                ? node.className
                : (node.getAttribute ? (node.getAttribute('class') || '') : '');
            const nodeAttrs = `${node.id || ''} ${nodeClass}`.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
            if (AD_CONTAINER_ATTR_RE.test(nodeAttrs)) return true;
        }
        return false;
    }

    function isSafeSkipControl(el) {
        if (!el) return false;
        if (el.style && el.style.display === 'none') return false;
        if (el.querySelector && el.querySelector('video, iframe')) return false;
        if (isNavigatingAnchor(el)) return false;
        const text = (el.textContent || '').trim();
        if (isExplicitAdSkipText(text)) {
            return isElementVisible(el);
        }
        if ((el.tagName || '').toUpperCase() === 'A') {
            const href = (el.getAttribute && el.getAttribute('href')) || '';
            if (href.charAt(0) === '#') return false;
        }
        const className = typeof el.className === 'string'
            ? el.className
            : (el.getAttribute ? (el.getAttribute('class') || '') : '');
        const ariaLabel = (el.getAttribute && el.getAttribute('aria-label')) || '';
        const title = (el.getAttribute && el.getAttribute('title')) || '';
        const onclick = (el.getAttribute && el.getAttribute('onclick')) || '';
        const metadata = `${el.id || ''} ${className} ${ariaLabel} ${title} ${onclick} ${text}`;
        if (SKIP_NON_AD_RE.test(metadata)) return false;
        return isElementVisible(el);
    }

    function findInnermostExplicitSkip(el) {
        let cur = el;
        let safety = 0;
        while (cur && safety++ < 8) {
            const tag = (cur.tagName || '').toUpperCase();
            if (tag === 'BUTTON' || tag === 'A') break;
            const kids = cur.children || [];
            let matchingChild = null;
            for (let i = 0; i < kids.length; i++) {
                const kid = kids[i];
                if (kid.querySelector && kid.querySelector('video, iframe')) continue;
                const kidText = (kid.textContent || '').trim();
                if (isExplicitAdSkipText(kidText)) {
                    matchingChild = kid;
                    break;
                }
            }
            if (!matchingChild) break;
            cur = matchingChild;
        }
        return cur;
    }

    function clickExplicitAdSkipControls(hasVideo, broadScan, clickedSet) {
        const selector = (hasVideo && broadScan) ? EXPLICIT_SKIP_BROAD_SELECTORS : EXPLICIT_SKIP_FAST_SELECTORS;
        const candidates = document.querySelectorAll(selector);
        const seen = clickedSet || new Set();
        let clicked = false;
        let foundVisible = false;

        for (let i = 0; i < candidates.length; i++) {
            const el = candidates[i];
            if (!el || (el.querySelector && el.querySelector('video, iframe'))) continue;
            const text = (el.textContent || '').trim();
            if (!isExplicitAdSkipText(text)) continue;

            const inner = findInnermostExplicitSkip(el);
            const closestInteractive = (inner && typeof inner.closest === 'function')
                ? inner.closest('button, a, [role="button"], [onclick]')
                : null;
            const target = (closestInteractive && !(closestInteractive.querySelector && closestInteractive.querySelector('video, iframe')))
                ? closestInteractive
                : inner;
            if (!target || seen.has(target)) continue;
            if (isNavigatingAnchor(target)) continue;
            if (target !== inner && !isExplicitAdSkipText((target.textContent || '').trim())) continue;
            if (target.style && target.style.display === 'none') continue;
            if (!isElementVisible(target)) continue;

            seen.add(target);
            foundVisible = true;
            if (clickControl(target)) clicked = true;
        }

        return { clicked, foundVisible };
    }

    function bypassPreVideoAdInterstitials(clickedSet, allowExplicitSkip) {
        const seen = clickedSet || new Set();
        let clicked = false;
        const banners = document.getElementById('banners');
        if (banners && isElementVisible(banners)) {
            banners.querySelectorAll('button, [role="button"]').forEach(btn => {
                if (seen.has(btn) || !isElementVisible(btn)) return;
                const text = (btn.textContent || '').trim();
                if (text.length > 0 && text.length <= 40 && INTERSTITIAL_CLOSE_RE.test(text)) {
                    seen.add(btn);
                    if (clickControl(btn)) clicked = true;
                }
            });
        }

        document.querySelectorAll('button.au-ad__x, button.terminate-banner').forEach(btn => {
            if (!seen.has(btn) && isElementVisible(btn) && clickControl(btn)) {
                seen.add(btn);
                clicked = true;
            }
        });

        document.querySelectorAll('#vast-ad-overlay, .vast-ad-overlay').forEach(overlay => {
            if (!overlay || (overlay.style && overlay.style.display === 'none')) return;
            if (overlay.classList && overlay.classList.contains('vast-fade-out')) return;
            if (!isElementVisible(overlay)) return;

            if (typeof window.closeVastAndPlay === 'function') {
                try {
                    window.closeVastAndPlay();
                    clicked = true;
                    return;
                } catch (e) { }
            }

            const skipBox = overlay.querySelector
                ? overlay.querySelector('#vast-skip-box, .vast-skip-box, [onclick*="skip" i]')
                : null;
            if (skipBox && !seen.has(skipBox) && isElementVisible(skipBox)) {
                try {
                    if (typeof window.vastCountdown === 'number' && window.vastCountdown > 0) {
                        window.vastCountdown = 0;
                    }
                } catch (e) { }
                seen.add(skipBox);
                if (clickControl(skipBox)) clicked = true;
            }
        });

        if (allowExplicitSkip) {
            const explicitRes = clickExplicitAdSkipControls(false, false, seen);
            if (explicitRes.clicked) clicked = true;
        }

        return clicked;
    }

    function hasIframeElements() {
        return typeof document.getElementsByTagName === 'function'
            ? document.getElementsByTagName('iframe').length > 0
            : !!document.querySelector('iframe');
    }

    function isSubframe() {
        try {
            return Boolean(window.top && window.self !== window.top);
        } catch (e) {
            return true;
        }
    }

    function setMaxAdPlaybackRate(v) {
        const rates = [16.0, 4.0, 2.0];
        for (let r = 0; r < rates.length; r++) {
            try {
                v.playbackRate = rates[r];
                if (v.playbackRate >= 2.0) return;
            } catch (e) { }
        }
    }

    function isYouTubeHost() {
        const host = (location && location.hostname) ? location.hostname.toLowerCase() : '';
        if (!host) return false;
        return YT_HOSTS.some(h => host === h || host.endsWith('.' + h));
    }

    function handleYouTubePlayerAds(clickedThisTick) {
        const adPlayer = document.querySelector('.html5-video-player.ad-showing, #movie_player.ad-showing');
        if (!adPlayer) return false;
        let acted = false;
        const skipBtns = adPlayer.querySelectorAll(YT_AD_SKIP_SELECTORS);
        for (let i = 0; i < skipBtns.length; i++) {
            const btn = skipBtns[i];
            if (!clickedThisTick.has(btn) && isElementVisible(btn) && clickControl(btn)) {
                clickedThisTick.add(btn);
                acted = true;
            }
        }
        const adVideos = adPlayer.querySelectorAll('video');
        for (let i = 0; i < adVideos.length; i++) {
            const v = adVideos[i];
            try {
                const hasFiniteDuration = Number.isFinite(v.duration) && v.duration > 0;
                const needsAction = !v.muted || v.playbackRate < 2.0 || (hasFiniteDuration && v.currentTime < v.duration);
                try { v.muted = true; } catch (e) { }
                if (hasFiniteDuration) {
                    try { v.currentTime = v.duration; } catch (e) { }
                }
                setMaxAdPlaybackRate(v);
                if (needsAction) acted = true;
            } catch (e) { }
        }
        return acted;
    }

    function checkAndBypassAds() {
        if (typeof document.hidden === 'boolean' && document.hidden) return;

        const videos = getVideos();
        const hasVideo = videos.length > 0;
        const shouldScanDom = !_hasMutationObserver || _domDirty || (++_idleTick % 12 === 0);

        // Zero-cost fast exit on idle non-video pages when DOM has not mutated
        if (!hasVideo && !shouldScanDom) return;

        let acted = false;
        const clickedThisTick = new Set();
        _isMutatingDom = true;
        try {
            if (isYouTubeHost()) {
                if (hasVideo) {
                    acted = handleYouTubePlayerAds(clickedThisTick);
                }
                if (shouldScanDom) _domDirty = false;
                return;
            }

            // --- 0. Clean anti-adblock overlays and blur states ---
            cleanupAntiAdblockOverlays(shouldScanDom);

            // --- 0.1 Bounded sanitization of late-defined flashvars / flashvars_* configs ---
            if (_flashvarsScanCount < 3 || (shouldScanDom && _textScanTick % 3 === 0)) {
                _flashvarsScanCount += 1;
                sanitizeWindowFlashvars();
            }

            // --- 0.2 Hide links pointing to ad/gambling hosts ---
            if (shouldScanDom) {
                hideAdLinks();
                // --- 0.3 Dismiss pre-video ad interstitials and banner close controls ---
                acted = bypassPreVideoAdInterstitials(clickedThisTick, !hasVideo && (hasIframeElements() || isSubframe()));
            }

            // Skip overlay removal and player button clicking when this document has no <video>
            if (!hasVideo) {
                if (shouldScanDom) _domDirty = false;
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
            if (shouldScanDom || acted) {
                const blockingOverlays = document.querySelectorAll(BLOCKING_OVERLAY_SELECTORS);
                blockingOverlays.forEach(el => {
                    if (el.querySelector && el.querySelector('video')) return;
                    try {
                        el.remove();
                    } catch (e) {
                        el.style.display = 'none';
                        el.style.pointerEvents = 'none';
                    }
                });
            }

            // --- C. Click visible ad skip buttons (single combined DOM query + explicit text scan) ---
            const skipBtns = document.querySelectorAll(SKIP_SELECTORS_COMBINED);
            skipBtns.forEach(btn => {
                if (!clickedThisTick.has(btn) && isSafeSkipControl(btn) && clickControl(btn)) {
                    clickedThisTick.add(btn);
                    acted = true;
                }
            });

            const explicitSkip = clickExplicitAdSkipControls(true, shouldScanDom || (_textScanTick % 2 === 0), clickedThisTick);
            if (explicitSkip.clicked) acted = true;

            if (typeof window.jwplayer === 'function' && document.querySelector('.jw-flag-ads')) {
                try {
                    const jw = window.jwplayer();
                    if (jw && typeof jw.skipAd === 'function') {
                        jw.skipAd();
                        acted = true;
                    }
                } catch (e) { }
            }

            // Throttled text and attribute scan (~1s) to avoid layout churn on mobile
            if (++_textScanTick % 3 === 0) {
                const allButtons = document.querySelectorAll('button, div[role="button"], a.btn');
                allButtons.forEach(btn => {
                    if (clickedThisTick.has(btn)) return;
                    const text = (btn.textContent || '').trim();
                    if (text.length > 0 && text.length <= 40 && SKIP_BUTTON_TEXT_RE.test(text) && isSafeSkipControl(btn)) {
                        if (clickControl(btn)) {
                            clickedThisTick.add(btn);
                            acted = true;
                        }
                    }
                });

                // Icon-only skip controls detected by class/id/aria/title (interactive controls only)
                const skipLike = document.querySelectorAll(SKIP_LIKE_INTERACTIVE_SELECTORS);
                skipLike.forEach(btn => {
                    if (!clickedThisTick.has(btn) && hasAdSkipContext(btn) && isSafeSkipControl(btn) && clickControl(btn)) {
                        clickedThisTick.add(btn);
                        acted = true;
                    }
                });
            }

            // --- D. Fast-forward active ad videos ---
            const visibleAdSkips = [];
            let shortVideoCount = 0;
            if (videos.length > 0) {
                const activeAdSkips = document.querySelectorAll(ACTIVE_AD_SKIP_CONTROLS);
                for (let j = 0; j < activeAdSkips.length; j++) {
                    if (isSafeSkipControl(activeAdSkips[j])) visibleAdSkips.push(activeAdSkips[j]);
                }
                if (visibleAdSkips.length > 0 || explicitSkip.foundVisible) {
                    for (let j = 0; j < videos.length; j++) {
                        const d = videos[j].duration;
                        if (d && !isNaN(d) && d > 0 && d < 90) shortVideoCount += 1;
                    }
                }
            }

            for (let i = 0; i < videos.length; i++) {
                const v = videos[i];
                let hasScopedAdSkip = false;
                if (visibleAdSkips.length > 0 || explicitSkip.foundVisible) {
                    if (shortVideoCount === 1) {
                        hasScopedAdSkip = true;
                    } else if (visibleAdSkips.length > 0) {
                        const container = v.parentElement;
                        if (container && container !== document.body && container !== document.documentElement && typeof container.contains === 'function') {
                            for (let j = 0; j < visibleAdSkips.length; j++) {
                                if (container.contains(visibleAdSkips[j])) {
                                    hasScopedAdSkip = true;
                                    break;
                                }
                            }
                        }
                    }
                }
                if (!looksLikeAdVideo(v, hasScopedAdSkip)) continue;
                try {
                    const hasFiniteDuration = Number.isFinite(v.duration) && v.duration > 0;
                    const wasPaused = Boolean(v.paused);
                    const wasAtEnd = hasFiniteDuration && v.currentTime >= v.duration - 0.25;
                    const needsAction = !v.muted || v.playbackRate < 2.0 || (hasFiniteDuration && v.currentTime < v.duration);
                    try { v.muted = true; } catch (e) { }
                    if (hasFiniteDuration) {
                        try { v.currentTime = v.duration; } catch (e) { }
                    }
                    setMaxAdPlaybackRate(v);
                    if (hasFiniteDuration) {
                        if (wasPaused && typeof v.play === 'function') {
                            try {
                                const playPromise = v.play();
                                if (playPromise && typeof playPromise.catch === 'function') {
                                    playPromise.catch(() => { });
                                }
                            } catch (playErr) { }
                        }
                        if ((wasPaused || wasAtEnd) && typeof v.dispatchEvent === 'function' && typeof Event === 'function') {
                            const now = Date.now();
                            if (now - (_dispatchedAdEndedAt.get(v) || 0) > 800) {
                                _dispatchedAdEndedAt.set(v, now);
                                try { v.dispatchEvent(new Event('timeupdate')); } catch (evErr) { }
                                try { v.dispatchEvent(new Event('ended')); } catch (evErr) { }
                            }
                        }
                    }
                    if (needsAction) acted = true;
                } catch (e) { }
            }

            if (shouldScanDom) _domDirty = false;
        } finally {
            _isMutatingDom = false;
        }

        if (acted) scheduleQuickRecheck();
    }

    // รันตรวจจับทุก 350ms
    setInterval(checkAndBypassAds, 350);

    // ========================================================
    // 5. ANTI-POPUP (บล็อกหน้าต่างเว็บพนัน เครือข่ายโฆษณา และป๊อปอันเดอร์โดเมนหมุนเวียน)
    // ========================================================
    const SAFE_POPUP_EXACT_HOSTS = [
        'google.com', 'gstatic.com', 'youtube.com', 'youtu.be', 'apple.com',
        'microsoft.com', 'microsoftonline.com', 'live.com', 'github.com', 'githubusercontent.com',
        'facebook.com', 'fb.com', 'twitter.com', 'x.com', 'reddit.com',
        'discord.com', 'discord.gg', 'telegram.org', 't.me', 'paypal.com',
        'stripe.com', 'vimeo.com', 'twitch.tv', 'cloudflare.com', 'hcaptcha.com', 'recaptcha.net'
    ];

    function isSafePopupHost(url) {
        const host = extractHostname(url);
        if (!host) return false;
        return SAFE_POPUP_EXACT_HOSTS.some(h => host === h || host.endsWith('.' + h));
    }

    function isCrossOriginHttpUrl(url) {
        if (typeof url !== 'string' || !url) return false;
        try {
            const parsed = new URL(url, location.href);
            return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin !== location.origin;
        } catch (e) {
            return false;
        }
    }

    function isInvisibleClickjackAnchor(anchor, href) {
        if (!anchor) return false;
        const targetAttr = ((anchor.getAttribute && anchor.getAttribute('target')) || anchor.target || '').toLowerCase();
        if (targetAttr !== '_blank' && targetAttr !== '_new') return false;
        if (!isCrossOriginHttpUrl(href) || isSafePopupHost(href)) return false;
        if ((anchor.textContent || '').trim() !== '') return false;
        if (anchor.querySelector && anchor.querySelector('img, svg, i, picture, canvas')) return false;
        if (anchor.getAttribute && (anchor.getAttribute('aria-label') || anchor.getAttribute('title'))) return false;
        const inlinePos = anchor.style ? String(anchor.style.position || '').toLowerCase() : '';
        if (inlinePos === 'absolute' || inlinePos === 'fixed') return true;
        if (typeof window.getComputedStyle === 'function') {
            try {
                const pos = String(window.getComputedStyle(anchor).position || '').toLowerCase();
                return pos === 'absolute' || pos === 'fixed';
            } catch (e) { }
        }
        return false;
    }

    const _lastUserGesture = { time: 0, onInteractive: false };

    function recordUserGesture(e) {
        if (e && e.isTrusted === false) return;
        const target = e && e.target;
        const interactiveEl = target && typeof target.closest === 'function'
            ? target.closest('a[href], button, input, select, textarea, summary, [role="button"], [role="link"]')
            : null;
        let isBlockedInteractive = false;
        if (interactiveEl && (interactiveEl.tagName || '').toUpperCase() === 'A') {
            const href = interactiveEl.getAttribute('href') || interactiveEl.href || '';
            if (href && !isSameOriginUrl(href)) {
                const imgs = interactiveEl.querySelectorAll ? interactiveEl.querySelectorAll('img') : [];
                if (isAdHost(href) || (isLinePromoUrl(href) && isBannerContextForPromoLink(interactiveEl, imgs)) || isInvisibleClickjackAnchor(interactiveEl, href)) {
                    isBlockedInteractive = true;
                }
            }
        }
        _lastUserGesture.time = Date.now();
        _lastUserGesture.onInteractive = Boolean(interactiveEl && !isBlockedInteractive);
    }

    if (typeof document.addEventListener === 'function') {
        document.addEventListener('pointerdown', recordUserGesture, true);
        document.addEventListener('mousedown', recordUserGesture, true);
        document.addEventListener('touchstart', recordUserGesture, { capture: true, passive: true });
    }

    const originalOpen = window.open;
    window.open = function (url, target, features) {
        if (isBlockedPopupUrl(url)) {
            console.log('[Universal AdBlocker] Blocked popup window:', url);
            return null;
        }
        if (getVideos().length > 0) {
            const urlStr = typeof url === 'string' ? url.trim() : '';
            const isSuspiciousPopup = urlStr === '' ||
                urlStr.toLowerCase() === 'about:blank' ||
                (isCrossOriginHttpUrl(urlStr) && !isSafePopupHost(urlStr));
            const fromInteractiveControl = _lastUserGesture.onInteractive && (Date.now() - _lastUserGesture.time) < 1200;
            if (isSuspiciousPopup && !fromInteractiveControl) {
                console.log('[Universal AdBlocker] Blocked unsolicited video-page popup:', urlStr || '(empty)');
                return null;
            }
        }
        return originalOpen.call(this, url, target, features);
    };

    // Block synthetic popunder clicks created via detached <a href="..."> elements
    if (window.HTMLAnchorElement && window.HTMLAnchorElement.prototype && typeof window.HTMLAnchorElement.prototype.click === 'function') {
        const originalAnchorClick = window.HTMLAnchorElement.prototype.click;
        window.HTMLAnchorElement.prototype.click = function () {
            const href = (this && (this.href || (this.getAttribute && this.getAttribute('href')))) || '';
            if (isBlockedPopupUrl(href)) {
                console.log('[Universal AdBlocker] Blocked ad anchor click:', href);
                return;
            }
            if (getVideos().length > 0 && this && this.isConnected === false) {
                const targetAttr = ((this.getAttribute && this.getAttribute('target')) || this.target || '').toLowerCase();
                const hasDownload = Boolean(this.hasAttribute && this.hasAttribute('download'));
                if ((targetAttr === '_blank' || targetAttr === '_new') && !hasDownload && isCrossOriginHttpUrl(href) && !isSafePopupHost(href)) {
                    console.log('[Universal AdBlocker] Blocked detached popunder anchor click:', href);
                    return;
                }
            }
            return originalAnchorClick.apply(this, arguments);
        };
    }

    // Intercept click-jacking ad links and invisible rotating-domain overlays in the capture phase
    if (typeof document.addEventListener === 'function') {
        document.addEventListener('click', function (e) {
            const target = e && e.target;
            const anchor = target && typeof target.closest === 'function' ? target.closest('a[href]') : null;
            if (anchor) {
                const href = anchor.getAttribute('href') || anchor.href || '';
                if (href && !isSameOriginUrl(href)) {
                    const imgs = anchor.querySelectorAll ? anchor.querySelectorAll('img') : [];
                    if (isAdHost(href) || (isLinePromoUrl(href) && isBannerContextForPromoLink(anchor, imgs)) || (getVideos().length > 0 && isInvisibleClickjackAnchor(anchor, href))) {
                        if (typeof e.preventDefault === 'function') e.preventDefault();
                        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
                        if (anchor.style) {
                            anchor.style.setProperty('display', 'none', 'important');
                            anchor.style.setProperty('pointer-events', 'none', 'important');
                        }
                        return;
                    }
                }
            }
            recordUserGesture(e);
        }, true);
    }

})();
