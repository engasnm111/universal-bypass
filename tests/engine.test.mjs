import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { buildUserscript } from '../scripts/sync-userscript.mjs';
import { packageArtifacts } from '../scripts/package-extension.mjs';
import { extractHighlights, classifyCommits, buildReleaseBody } from '../scripts/release-notes.mjs';
import {
  normalizeSiteEntry,
  extractInspectableHost,
  entryToMatchPatterns,
  buildExcludeMatches,
  isHostExcluded,
  addExcludedEntry,
  removeExcludedEntry,
} from '../extension/exclude-utils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const extensionManifestPath = path.join(rootDir, 'extension', 'manifest.json');
const extensionStylesPath = path.join(rootDir, 'extension', 'styles.css');
const extensionContentPath = path.join(rootDir, 'extension', 'content.js');
const userscriptPath = path.join(rootDir, 'userscript', 'video-ad-skipper.user.js');
const packageJsonPath = path.join(rootDir, 'package.json');

const TARGETS = [
  { name: 'extension/content.js', filePath: extensionContentPath },
  { name: 'userscript/video-ad-skipper.user.js', filePath: userscriptPath },
];

function normalizeLf(text) {
  return text.replace(/\r\n/g, '\n');
}

function createStyle() {
  const map = new Map();
  const proxy = new Proxy(map, {
    get(target, prop) {
      if (prop === 'setProperty') {
        return (k, v) => target.set(String(k).toLowerCase(), String(v));
      }
      if (prop === 'getPropertyValue') {
        return (k) => target.get(String(k).toLowerCase()) || '';
      }
      if (prop === 'removeProperty') {
        return (k) => target.delete(String(k).toLowerCase());
      }
      if (prop === 'cssText') {
        return Array.from(target.entries()).map(([k, v]) => `${k}: ${v}`).join('; ');
      }
      if (typeof prop === 'string') {
        const key = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`).toLowerCase();
        return target.get(key) ?? '';
      }
      return undefined;
    },
    set(target, prop, value) {
      if (typeof prop === 'string') {
        const key = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`).toLowerCase();
        if (value === '' || value === null || value === undefined) {
          target.delete(key);
        } else {
          target.set(key, String(value));
        }
      }
      return true;
    },
  });
  return proxy;
}

function camelToDataAttr(name) {
  return 'data-' + name.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function matchesSimple(el, rawSelector) {
  const selector = rawSelector.trim();
  if (!selector || el.nodeType !== 1) return false;

  let rest = selector;
  const tagMatch = rest.match(/^[a-zA-Z][a-zA-Z0-9-]*/);
  if (tagMatch) {
    if (el.tagName !== tagMatch[0].toUpperCase()) return false;
    rest = rest.slice(tagMatch[0].length);
  }

  while (rest.length > 0) {
    if (rest[0] === '#') {
      const m = rest.match(/^#([a-zA-Z0-9_-]+)/);
      if (!m || el.id !== m[1]) return false;
      rest = rest.slice(m[0].length);
      continue;
    }
    if (rest[0] === '.') {
      const m = rest.match(/^\.([a-zA-Z0-9_-]+)/);
      if (!m || !el.classList.contains(m[1])) return false;
      rest = rest.slice(m[0].length);
      continue;
    }
    if (rest[0] === '[') {
      const end = rest.indexOf(']');
      if (end === -1) return false;
      const expr = rest.slice(1, end).trim();
      rest = rest.slice(end + 1);
      const attrMatch = expr.match(/^([a-zA-Z0-9_-]+)(?:(\^=|\*=|=)(["'])(.*?)\3(?:\s+(i))?)?$/);
      if (!attrMatch) return false;
      const [, attrName, op, , rawVal, flag] = attrMatch;
      if (!el.hasAttribute(attrName)) return false;
      if (!op) continue;
      let actual = el.getAttribute(attrName) || '';
      let expected = rawVal;
      if (flag === 'i') {
        actual = actual.toLowerCase();
        expected = expected.toLowerCase();
      }
      if (op === '=' && actual !== expected) return false;
      if (op === '^=' && !actual.startsWith(expected)) return false;
      if (op === '*=' && !actual.includes(expected)) return false;
      continue;
    }
    return false;
  }

  return true;
}

function splitSelectorList(selectorList) {
  const parts = [];
  let buf = '';
  let inQuotes = null;
  let bracketDepth = 0;
  for (let i = 0; i < selectorList.length; i++) {
    const ch = selectorList[i];
    if (inQuotes) {
      buf += ch;
      if (ch === inQuotes) inQuotes = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inQuotes = ch;
      buf += ch;
      continue;
    }
    if (ch === '[') bracketDepth++;
    if (ch === ']') bracketDepth--;
    if (ch === ',' && bracketDepth === 0) {
      parts.push(buf.trim());
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}

class TextNode {
  constructor(value) {
    this.nodeType = 3;
    this.nodeValue = String(value);
    this.textContent = String(value);
    this.parentElement = null;
  }
}

class Element {
  constructor(tagName, attrs = {}, children = []) {
    this.nodeType = 1;
    this.tagName = tagName.toUpperCase();
    this.attributes = new Map();
    this.childNodes = [];
    this.parentElement = null;
    this.style = createStyle();
    this.offsetWidth = 100;
    this.offsetHeight = 40;
    this.disabled = false;
    this.clickCount = 0;
    this.removed = false;
    this.muted = false;
    this.playbackRate = 1;
    this.currentTime = 0;
    this.duration = NaN;
    this.paused = true;
    this.src = '';
    this.currentSrc = '';
    this.onClick = null;

    this.classList = {
      _list: () => (this.getAttribute('class') || '').split(/\s+/).filter(Boolean),
      contains: (c) => this.classList._list().includes(c),
      add: (...cs) => {
        const set = new Set(this.classList._list());
        cs.forEach((c) => set.add(c));
        this.setAttribute('class', Array.from(set).join(' '));
      },
      remove: (...cs) => {
        const removeSet = new Set(cs);
        this.setAttribute('class', this.classList._list().filter((c) => !removeSet.has(c)).join(' '));
      },
      [Symbol.iterator]: () => this.classList._list()[Symbol.iterator](),
    };

    this.dataset = new Proxy({}, {
      get: (_, prop) => {
        if (typeof prop !== 'string') return undefined;
        const val = this.getAttribute(camelToDataAttr(prop));
        return val === null ? undefined : val;
      },
      set: (_, prop, value) => {
        if (typeof prop === 'string') {
          this.setAttribute(camelToDataAttr(prop), String(value));
        }
        return true;
      },
      deleteProperty: (_, prop) => {
        if (typeof prop === 'string') {
          this.removeAttribute(camelToDataAttr(prop));
        }
        return true;
      },
    });

    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'disabled') {
        this.disabled = Boolean(value);
        if (value) this.attributes.set('disabled', '');
      } else if (key === 'offsetWidth' || key === 'offsetHeight' || key === 'duration' || key === 'currentTime' || key === 'muted' || key === 'playbackRate' || key === 'src' || key === 'currentSrc' || key === 'paused' || key === 'onClick') {
        this[key] = value;
      } else if (key === 'style' && typeof value === 'object') {
        for (const [sk, sv] of Object.entries(value)) {
          this.style.setProperty(sk, sv);
        }
      } else {
        this.setAttribute(key, String(value));
      }
    }

    children.forEach((child) => this.appendChild(child));
  }

  get id() { return this.getAttribute('id') || ''; }
  set id(v) { this.setAttribute('id', String(v)); }

  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', String(v)); }

  get children() { return this.childNodes.filter((c) => c.nodeType === 1); }

  get textContent() {
    return this.childNodes.map((c) => c.textContent || '').join('');
  }
  set textContent(v) {
    this.childNodes = [];
    if (v !== '' && v !== null && v !== undefined) {
      this.appendChild(new TextNode(v));
    }
  }

  getAttribute(name) {
    const val = this.attributes.get(String(name).toLowerCase());
    return val === undefined ? null : val;
  }

  setAttribute(name, value) {
    const key = String(name).toLowerCase();
    this.attributes.set(key, String(value));
    if (key === 'disabled') this.disabled = true;
  }

  hasAttribute(name) {
    return this.attributes.has(String(name).toLowerCase());
  }

  removeAttribute(name) {
    const key = String(name).toLowerCase();
    this.attributes.delete(key);
    if (key === 'disabled') this.disabled = false;
  }

  appendChild(child) {
    const node = typeof child === 'string' ? new TextNode(child) : child;
    if (node.parentElement) {
      const idx = node.parentElement.childNodes.indexOf(node);
      if (idx !== -1) node.parentElement.childNodes.splice(idx, 1);
    }
    node.parentElement = this;
    this.childNodes.push(node);
    return node;
  }

  remove() {
    this.removed = true;
    if (this.parentElement) {
      const idx = this.parentElement.childNodes.indexOf(this);
      if (idx !== -1) this.parentElement.childNodes.splice(idx, 1);
      this.parentElement = null;
    }
  }

  getClientRects() {
    return (this.offsetWidth > 0 || this.offsetHeight > 0) ? [{}] : [];
  }

  matches(selectorList) {
    return splitSelectorList(selectorList).some((sel) => matchesSimple(this, sel));
  }

  closest(selectorList) {
    let cur = this;
    while (cur && cur.nodeType === 1) {
      if (cur.matches(selectorList)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  querySelectorAll(selectorList) {
    const results = [];
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType !== 1) continue;
        if (child.matches(selectorList)) results.push(child);
        walk(child);
      }
    };
    walk(this);
    return results;
  }

  querySelector(selectorList) {
    return this.querySelectorAll(selectorList)[0] || null;
  }

  click() {
    this.clickCount += 1;
    if (typeof this.onClick === 'function') this.onClick(this);
  }

  load() {}
  pause() { this.paused = true; }

  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur.tagName === 'HTML') return true;
      cur = cur.parentElement;
    }
    return false;
  }
}

class AnchorElement extends Element {
  constructor(tagName = 'a', attrs = {}, children = []) {
    super(tagName, attrs, children);
  }
  get href() { return this.getAttribute('href') || ''; }
  set href(v) { this.setAttribute('href', String(v)); }
  get target() { return this.getAttribute('target') || ''; }
  set target(v) { this.setAttribute('target', String(v)); }
}

class FakeResponse {
  constructor(body, init = {}) {
    this.body = body;
    this.status = init.status ?? 200;
    this.headers = new Headers(init.headers || {});
  }
  async text() { return String(this.body); }
  async json() { return JSON.parse(String(this.body)); }
}

class FakeXHR {
  constructor() {
    this.responseType = '';
    this.readyState = 0;
    this.status = 0;
    this.statusText = '';
    this.responseURL = '';
    this.responseText = '';
    this.response = null;
    this._events = [];
    this._sentToNetwork = false;
  }
  open(method, url) {
    this._method = method;
    this._url = url;
  }
  send() {
    this._sentToNetwork = true;
  }
  dispatchEvent(ev) {
    this._events.push(ev.type);
  }
  getResponseHeader() { return null; }
  getAllResponseHeaders() { return ''; }
}

function loadScriptInSandbox(scriptPath, initialChildren = [], href = 'https://www.037hd4k.com/watch/1') {
  const code = fs.readFileSync(scriptPath, 'utf8');
  const htmlEl = new Element('html');
  const headEl = new Element('head');
  const bodyEl = new Element('body');
  htmlEl.appendChild(headEl);
  htmlEl.appendChild(bodyEl);
  initialChildren.forEach((child) => bodyEl.appendChild(child));

  const docListeners = new Map();

  const document = {
    readyState: 'complete',
    hidden: false,
    documentElement: htmlEl,
    head: headEl,
    body: bodyEl,
    createElement: (tag) => (String(tag).toLowerCase() === 'a' ? new AnchorElement('a') : new Element(tag)),
    getElementById: (id) => htmlEl.querySelector(`#${id}`),
    getElementsByTagName: (tag) => htmlEl.querySelectorAll(tag),
    querySelector: (sel) => htmlEl.querySelector(sel),
    querySelectorAll: (sel) => htmlEl.querySelectorAll(sel),
    addEventListener: (type, fn, capture) => {
      const list = docListeners.get(type) || [];
      list.push({ fn, capture: Boolean(capture) });
      docListeners.set(type, list);
    },
  };

  const intervals = [];
  const timeouts = [];
  const networkCalls = [];
  const openedPopups = [];

  class FakeDOMParser {
    parseFromString(text, type) {
      return { parsedType: type, rawText: text, body: new Element('body') };
    }
  }

  class FakeEvent {
    constructor(type) { this.type = type; }
  }

  const windowObj = {
    location: new URL(href),
    document,
    fetch: async (input, init) => {
      const url = typeof input === 'string' ? input : (input?.url || '');
      networkCalls.push({ url, init });
      return new FakeResponse('NETWORK_OK', { status: 200, headers: { 'Content-Type': 'text/plain' } });
    },
    XMLHttpRequest: FakeXHR,
    HTMLAnchorElement: AnchorElement,
    DOMParser: FakeDOMParser,
    Response: FakeResponse,
    Event: FakeEvent,
    URL,
    Headers,
    open: (url) => {
      openedPopups.push(url);
      return { url };
    },
    setInterval: (fn, ms) => {
      const entry = { fn, ms };
      intervals.push(entry);
      return intervals.length;
    },
    setTimeout: (fn, ms) => {
      const entry = { fn, ms, cancelled: false };
      timeouts.push(entry);
      return timeouts.length;
    },
    clearTimeout: (id) => {
      const item = timeouts[id - 1];
      if (item) item.cancelled = true;
    },
    console: { log: () => {}, warn: () => {}, error: () => {} },
  };
  windowObj.window = windowObj;
  windowObj.self = windowObj;
  windowObj.top = windowObj;

  vm.runInNewContext(code, windowObj, { filename: scriptPath });

  const runTick = () => {
    for (const item of intervals) item.fn();
  };

  const flushTimeouts = () => {
    const pending = timeouts.splice(0, timeouts.length);
    for (const t of pending) {
      if (!t.cancelled) t.fn();
    }
  };

  const dispatchMouseDown = (target, isTrusted = true) => {
    const event = {
      target,
      isTrusted,
      defaultPrevented: false,
      stopped: false,
      preventDefault() { this.defaultPrevented = true; },
      stopImmediatePropagation() { this.stopped = true; },
    };
    const listeners = docListeners.get('mousedown') || [];
    for (const entry of listeners) {
      if (event.stopped) break;
      entry.fn(event);
    }
    return event;
  };

  const dispatchClick = (target, isTrusted = true) => {
    const event = {
      target,
      isTrusted,
      defaultPrevented: false,
      stopped: false,
      preventDefault() { this.defaultPrevented = true; },
      stopImmediatePropagation() { this.stopped = true; },
    };
    const listeners = docListeners.get('click') || [];
    for (const entry of listeners) {
      if (event.stopped) break;
      entry.fn(event);
    }
    return event;
  };

  const dispatchTouchStart = (target, isTrusted = true) => {
    const event = {
      target,
      isTrusted,
      defaultPrevented: false,
      stopped: false,
      preventDefault() { this.defaultPrevented = true; },
      stopImmediatePropagation() { this.stopped = true; },
    };
    const listeners = docListeners.get('touchstart') || [];
    for (const entry of listeners) {
      if (event.stopped) break;
      entry.fn(event);
    }
    return event;
  };

  return {
    window: windowObj,
    document,
    body: bodyEl,
    head: headEl,
    networkCalls,
    openedPopups,
    runTick,
    flushTimeouts,
    dispatchMouseDown,
    dispatchTouchStart,
    dispatchClick,
    timeouts,
  };
}

test('manifest, package.json, userscript version parity and sync', () => {
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(extensionManifestPath, 'utf8'));
  const userscript = normalizeLf(fs.readFileSync(userscriptPath, 'utf8'));

  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, pkg.version);
  assert.match(userscript, new RegExp(`^// @version\\s+${manifest.version.replace(/\./g, '\\.')}$`, 'm'));
  assert.match(userscript, /^\/\/ @icon\s+https:\/\/raw\.githubusercontent\.com\//m);
  const releaseUserscriptUrl = 'https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js';
  assert.match(userscript, new RegExp(`^// @downloadURL\\s+${releaseUserscriptUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'));
  assert.match(userscript, new RegExp(`^// @updateURL\\s+${releaseUserscriptUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'));
  assert.match(userscript, /^\/\/ @inject-into\s+page$/m);
  assert.ok(userscript.trimEnd().endsWith('})();'));

  const logoPath = path.join(rootDir, 'assets', 'logo.png');
  assert.ok(fs.existsSync(logoPath), 'missing assets/logo.png');
  const logoHeader = fs.readFileSync(logoPath).subarray(0, 4);
  assert.deepEqual(Array.from(logoHeader), [0x89, 0x50, 0x4e, 0x47], 'assets/logo.png must be a PNG');

  for (const iconPath of Object.values(manifest.icons)) {
    assert.ok(fs.existsSync(path.join(rootDir, 'extension', iconPath)), `missing icon ${iconPath}`);
  }
  assert.deepEqual(manifest.permissions, ['storage', 'scripting', 'activeTab']);
  assert.deepEqual(manifest.host_permissions, ['<all_urls>']);
  assert.equal(manifest.background.service_worker, 'background.js');
  assert.equal(manifest.background.type, 'module');
  assert.equal(manifest.action.default_popup, 'popup.html');
  assert.equal(manifest.content_scripts, undefined, 'static content_scripts must be replaced by dynamic registration');
  for (const extFile of ['styles.css', 'content.js', 'background.js', 'exclude-utils.js', 'popup.html', 'popup.css', 'popup.js']) {
    assert.ok(fs.existsSync(path.join(rootDir, 'extension', extFile)), `missing extension/${extFile}`);
  }

  assert.equal(userscript, buildUserscript(), 'userscript is out of sync with extension/');
});

test('extension stylesheet rules and balanced braces', () => {
  const css = normalizeLf(fs.readFileSync(extensionStylesPath, 'utf8'));
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const openCount = (stripped.match(/\{/g) || []).length;
  const closeCount = (stripped.match(/\}/g) || []).length;
  assert.equal(openCount, closeCount);
  assert.ok(openCount >= 2);

  for (const required of [
    '.au-ad[data-ad]',
    '[class*="au-ad--player"]',
    '.banner.baner-left',
    '.banner.baner-center',
    '.banner.banner-content-center',
    '.banner.banner-f-left-1',
    '.banner.banner-f-right-1',
    '.banner.banner-float',
    '.sidebar-banner-left',
    '.sidebar-banner-right',
    '.player-promo-box',
    '.ad-float-bottom',
    '.main-banner:has(> .banner.baner-left)',
    '.main-banner:has(> .banner.baner-center)',
    'div[class^="rIdV-"]',
    '.mgp_pauseAd',
    '.mgp_pauseOverlay',
    '.player_ad',
    '.adsbytrafficjunky',
    '.fluid_nonLinear_ad',
    '.kt_adv',
    '.exo-native-widget',
    'ins.eas6a97888e',
    'iframe[src*="trafficjunky"]',
    'iframe[src*="adtng.com"]',
    'iframe[src*="realsrv.com"]',
    'iframe[src*="tsyndicate.com"]',
    'iframe[src*="juicyads.com"]',
    '.xplayer-ads',
    '.plyr__ads',
    '.vjs-ima-ad-container',
    '.wpst-ad',
    'iframe[src*="adsterra"]',
    'iframe[src*="propellerads"]',
    'iframe[src*="monetag"]',
    'div[class*="Anadvertisement"]',
    'div.film-details > a[rel~="sponsored"][target="_blank"]',
    'div.film-icerik > a[rel~="sponsored"][target="_blank"]',
    'div.film-iframe-alt > a[rel~="sponsored"][target="_blank"]',
    'img[src*="namdee.online"]',
  ]) {
    assert.ok(stripped.includes(required), `missing selector ${required}`);
  }

  assert.ok(!stripped.includes('[href*="bet"]'), 'must not contain legacy substring href selector');
  assert.ok(!stripped.includes('.fake-player-container'), 'must not hide player facade');

  const selectorTokens = stripped
    .split('{')[0]
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  assert.ok(!selectorTokens.includes('.main-banner'), 'must not hide bare .main-banner');
  assert.ok(!selectorTokens.includes('.banner'), 'must not hide bare .banner');
  assert.ok(!selectorTokens.includes('div[id^="skip-"]'), 'must not hide div[id^="skip-"] skip button');
  assert.ok(!selectorTokens.includes('.skip-btn'), 'must not hide .skip-btn skip button');
  assert.ok(!selectorTokens.includes('.mgp_pause'), 'must not hide .mgp_pause');
  assert.ok(!selectorTokens.includes('.mgp_skip'), 'must not hide .mgp_skip');
  assert.ok(!selectorTokens.includes('.mgp_adWrapper'), 'must not hide .mgp_adWrapper');
  assert.ok(!selectorTokens.includes('.fluid_ad_skip_button'), 'must not hide .fluid_ad_skip_button');
});

for (const target of TARGETS) {
  test(`[${target.name}] host matching blocks ad/gambling hosts and preserves normal sites`, () => {
    const adUrls = [
      'https://cutt.ly/ufc4',
      'https://t.ly/pgw44a',
      'https://ibit.ly/ufajuad',
      'https://c301.cc/indext24/',
      'https://7ifieu.s.gy/abc',
      'https://phet168.top/',
      'https://nekoatk.com/',
      'https://ufaatk.com/',
      'https://m.miracle55v1.net/',
      'https://m.miracle55.net/',
      'https://888paruay.com/',
      'https://lottovipgo.com/',
      'https://aff5.mammoth88.cc/',
      'https://javzaza.com/',
      'https://image.cdend.com/wp-content/uploads/banner.gif',
      'https://sv1.cdnbm168.xyz/ads/PGW44.mp4',
      'https://googles.video/ads/sbogool.mp4',
      'https://www.xn--365-1kl1e3c8a5a9q.fan/',
      'https://ufabet.com/register',
    ];
    const cleanUrls = [
      'https://github.com/engasnm111/universal-bypass',
      'https://t.co/abc123',
      'https://alphabet.example/bet/slot',
      'https://example.com/?u=https://ufabet.com',
      'https://456-hd.com/movie/the-cat-in-the-hat-2026',
      'https://player.456-hd.com/embed/abc',
      'https://25-hdd.com/dune-2021/',
      'https://zmdb.net/embed?id=438631&type=movie',
      'https://www.nung2-hdd.com/',
      'https://playlist.streamhls1688.com/embed/1',
      'https://www.037hd4k.com/',
      'https://play.mv18k.com/play/bi4vIlaR-I48YujO',
      'https://www.google.com/search?q=movie',
    ];

    const adAnchors = adUrls.map((href) => new Element('a', { href }, ['Ad']));
    const cleanAnchors = cleanUrls.map((href) => new Element('a', { href }, ['Clean']));
    const env = loadScriptInSandbox(target.filePath, [...adAnchors, ...cleanAnchors]);

    env.runTick();

    for (const url of adUrls) {
      assert.equal(env.window.open(url), null, `window.open should block ${url}`);
    }
    for (const url of cleanUrls) {
      assert.notEqual(env.window.open(url), null, `window.open should allow ${url}`);
    }
    assert.equal(env.openedPopups.length, cleanUrls.length);

    adAnchors.forEach((a, i) => {
      assert.equal(a.style.display, 'none', `ad link should be hidden: ${adUrls[i]}`);
    });
    cleanAnchors.forEach((a, i) => {
      assert.equal(a.style.display, '', `clean link should stay visible: ${cleanUrls[i]}`);
    });
  });

  test(`[${target.name}] fetch and XHR intercept ad fragments, VAST, and probes while passing normal APIs`, async () => {
    const env = loadScriptInSandbox(target.filePath);

    const fragRes = await env.window.fetch('https://www.037hd4k.com/ads/player-header.html?t=123');
    assert.equal(fragRes.status, 200);
    assert.match(fragRes.headers.get('content-type') || '', /text\/html/i);
    assert.equal(await fragRes.text(), '');

    const vastRes = await env.window.fetch('https://ad.example/v1/vast3.xml');
    assert.equal(vastRes.status, 200);
    assert.match(vastRes.headers.get('content-type') || '', /xml/i);
    assert.match(await vastRes.text(), /<VAST/i);

    const probeRes = await env.window.fetch('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
    assert.equal(probeRes.status, 200);
    assert.equal(await probeRes.text(), '');

    for (const url of [
      'https://example.com/search?title=vast',
      'https://www.037hd4k.com/wp-admin/admin-ajax.php?action=mk_player&id=24198',
      'https://zmdb.net/api/embed/links?id=438631&type=movie',
      'https://player.456-hd.com/v1/sync/status',
    ]) {
      const res = await env.window.fetch(url);
      assert.equal(await res.text(), 'NETWORK_OK', `should pass through ${url}`);
    }
    assert.equal(env.networkCalls.length, 4);

    // XHR empty HTML fragment (document responseType)
    const xhrHtml = new env.window.XMLHttpRequest();
    xhrHtml.responseType = 'document';
    xhrHtml.open('GET', 'https://www.037hd4k.com/ads/player-left.html?t=456');
    xhrHtml.send();
    assert.equal(xhrHtml._sentToNetwork, false);
    assert.equal(xhrHtml.status, 200);
    assert.equal(xhrHtml.responseText, '');
    assert.equal(xhrHtml.response.parsedType, 'text/html');
    assert.match(xhrHtml.getResponseHeader('Content-Type') || '', /text\/html/i);

    // XHR VAST document responseType
    const xhrVast = new env.window.XMLHttpRequest();
    xhrVast.responseType = 'document';
    xhrVast.open('GET', 'https://ads.example/?vastTag=1');
    xhrVast.send();
    assert.equal(xhrVast._sentToNetwork, false);
    assert.equal(xhrVast.response.parsedType, 'text/xml');
    assert.match(xhrVast.responseText, /<VAST/i);

    // XHR arraybuffer / blob pass-through
    for (const rt of ['arraybuffer', 'blob']) {
      const xhrBin = new env.window.XMLHttpRequest();
      xhrBin.responseType = rt;
      xhrBin.open('GET', 'https://ads.example/v1/vast.xml');
      xhrBin.send();
      assert.equal(xhrBin._sentToNetwork, true, `should pass through ${rt}`);
    }
  });

  test(`[${target.name}] pre-video #banners modal closes even without <video> and schedules quick recheck`, () => {
    const closeBtn = new Element('button', { class: 'btn', type: 'button' }, ['ปิดและดูหนัง']);
    const banners = new Element('div', { id: 'banners' }, [
      new Element('a', { href: 'https://cutt.ly/ufgool' }, ['Banner']),
      closeBtn,
    ]);
    const floatingClose = new Element('button', { class: 'au-ad__x', type: 'button' });
    const otherBtn = new Element('button', { id: 'skipAdBtn' }, ['Skip Ad']);
    const skipClassBtn = new Element('button', { class: 'skip-btn' }, ['Skip']);
    const lightModal = new Element('div', { id: 'light' }, ['Modal']);

    const env = loadScriptInSandbox(target.filePath, [banners, floatingClose, otherBtn, skipClassBtn, lightModal]);
    env.runTick();

    assert.equal(closeBtn.clickCount, 1);
    assert.equal(floatingClose.clickCount, 1);
    assert.equal(otherBtn.clickCount, 0, 'must not click #skipAdBtn when no <video>');
    assert.equal(skipClassBtn.clickCount, 0, 'must not click .skip-btn when no <video>');
    assert.equal(lightModal.removed, false, 'must not remove #light when no <video>');
    assert.ok(env.timeouts.some((t) => t.ms === 80), 'should schedule 80ms quick recheck');
  });

  test(`[${target.name}] reused click overlay, disabled #skip, ad video sources, and finite duration guard`, () => {
    const clickOverlay = new Element('a', { id: 'click', href: '#', style: { display: 'block' } });
    const adVideo = new Element('video', {
      src: 'https://googles.video/ads/sbogool.mp4',
      duration: Infinity,
      currentTime: 0,
    });
    const cleanVideo = new Element('video', {
      src: 'blob:https://456-hd.com/stream-id',
      duration: 50,
      currentTime: 5,
    });
    const skipBtn = new Element('button', { id: 'skip', disabled: true }, ['ข้ามได้ใน 1']);
    const stage = new Element('div', { id: 'stage' }, [adVideo, cleanVideo, clickOverlay, skipBtn]);

    const env = loadScriptInSandbox(target.filePath, [stage]);
    env.runTick();

    assert.equal(stage.style.display, '', '#stage containing <video> must not collapse');
    assert.equal(skipBtn.disabled, false);
    assert.equal(skipBtn.clickCount, 1);
    assert.equal(adVideo.muted, true);
    assert.equal(adVideo.playbackRate, 16);
    assert.equal(adVideo.currentTime, 0, 'Infinity duration must not overwrite currentTime');
    assert.equal(cleanVideo.muted, false, 'blob video must not be treated as ad');
    assert.equal(cleanVideo.playbackRate, 1);

    // First pre-roll sets href to cutt.ly
    clickOverlay.setAttribute('href', 'https://cutt.ly/sbgool');
    clickOverlay.style.setProperty('display', 'block');
    env.runTick();
    assert.equal(clickOverlay.style.display, 'none');
    assert.equal(stage.style.display, '');

    // Second pre-roll mutates href to t.ly and resets display to block
    clickOverlay.setAttribute('href', 'https://t.ly/pgw44a');
    clickOverlay.style.setProperty('display', 'block');
    env.runTick();
    assert.equal(clickOverlay.style.display, 'none');
    assert.equal(stage.style.display, '');

    // Resetting display with same href still re-hides
    clickOverlay.style.setProperty('display', 'block');
    env.runTick();
    assert.equal(clickOverlay.style.display, 'none');

    // Known ad CDNs with finite duration fast-forward to duration
    for (const src of [
      'https://cdend.com/video/spot.mp4',
      'https://sv1.cdnbm168.xyz/ads/PGW44.mp4',
      'https://cdn.example/ads/pre.mp4',
    ]) {
      const v = new Element('video', { src, duration: 15, currentTime: 0 });
      env.body.appendChild(v);
      env.runTick();
      assert.equal(v.muted, true, `should mute ${src}`);
      assert.equal(v.playbackRate, 16, `should fast-forward ${src}`);
      assert.equal(v.currentTime, 15, `should seek ${src} to end`);
      v.remove();
    }

    // Negative video source cases must remain untouched
    for (const src of [
      'https://cdn.example/movie/12345.mp4',
      'https://cdn.example/head.mp4',
      'https://cdn.example/admin/panel.mp4',
    ]) {
      const v = new Element('video', { src, duration: 60, currentTime: 2 });
      env.body.appendChild(v);
      env.runTick();
      assert.equal(v.muted, false, `must not mute ${src}`);
      assert.equal(v.playbackRate, 1, `must not fast-forward ${src}`);
      assert.equal(v.currentTime, 2, `must not seek ${src}`);
      v.remove();
    }
  });

  test(`[${target.name}] ad wrappers collapse only when devoid of non-ad text and non-ad links`, () => {
    const promoBox = new Element('div', { class: 'player-promo-box' }, [
      new Element('ul', {}, [
        new Element('li', {}, [new Element('a', { href: 'https://t.ly/pgk44' })]),
      ]),
      new Element('button', { class: 'terminate-banner', type: 'button' }, ['ปิดป้าย']),
    ]);
    const ridvWrapper = new Element('div', { class: 'rIdV-mid' }, [
      new Element('a', { href: 'https://c301.cc/indext24/' }),
    ]);
    const proseLi = new Element('li', {}, [
      'Related reading: ',
      new Element('a', { href: 'https://cutt.ly/promo' }, ['Sponsor']),
    ]);

    const env = loadScriptInSandbox(target.filePath, [promoBox, ridvWrapper, proseLi]);
    env.runTick();

    assert.equal(promoBox.style.display, 'none');
    assert.equal(ridvWrapper.style.display, 'none');
    assert.equal(proseLi.style.display, '', '<li> with prose text must not collapse');
  });

  test(`[${target.name}] accessibility and media seek/chapter skip controls are never clicked`, () => {
    const video = new Element('video', { src: 'blob:https://456-hd.com/main', duration: 6000 });
    const skipToContent = new Element('a', { href: '#main', class: 'skip-link' }, ['Skip to content']);
    const skipForward = new Element('button', { class: 'skip-btn', 'aria-label': 'Skip forward 10 seconds' }, ['+10s']);
    const skipBack = new Element('button', { 'aria-label': 'Skip backward 10s' }, ['-10s']);
    const skipIntro = new Element('button', { class: 'btn-skip-intro' }, ['Skip Intro']);
    const realAdSkip = new Element('button', { class: 'btn-skip' }, ['Skip Ad']);

    const env = loadScriptInSandbox(target.filePath, [video, skipToContent, skipForward, skipBack, skipIntro, realAdSkip]);
    // Run 3 ticks so throttled text/skipLike scan executes
    env.runTick();
    env.runTick();
    env.runTick();

    assert.equal(skipToContent.clickCount, 0);
    assert.equal(skipForward.clickCount, 0);
    assert.equal(skipBack.clickCount, 0);
    assert.equal(skipIntro.clickCount, 0);
    assert.ok(realAdSkip.clickCount >= 3, 'real ad skip button should be clicked');
  });

  test(`[${target.name}] JWPlayer wrapper strips advertising and triggers complete on ad sources`, () => {
    const env = loadScriptInSandbox(target.filePath);
    let capturedConfig = null;
    const triggered = [];
    const instance = {
      setup(cfg) { capturedConfig = cfg; },
      trigger(ev) { triggered.push(ev); },
      on() {},
    };
    env.window.jwplayer = () => instance;
    env.window.jwplayer('player').setup({
      advertising: { client: 'vast', tag: 'https://ad.example/vast' },
      adschedule: {},
      schedule: {},
      sources: [{ file: 'https://sv1.cdnbm168.xyz/ads/PGW44.mp4' }],
    });

    assert.equal('advertising' in capturedConfig, false);
    assert.equal('adschedule' in capturedConfig, false);
    assert.equal('schedule' in capturedConfig, false);

    env.flushTimeouts();
    assert.deepEqual(triggered, ['complete']);
  });

  test(`[${target.name}] tube player hooks lock prPuShown and strip ad configs while preserving streams`, () => {
    const env = loadScriptInSandbox(target.filePath, [], 'https://tube.example/watch/1');

    assert.equal(env.window.prPuShown, true);
    env.window.prPuShown = false;
    assert.equal(env.window.prPuShown, true, 'prPuShown must stay locked to true');

    // Fluid Player hook
    let fluidConfig = null;
    env.window.fluidPlayer = (_id, opts) => { fluidConfig = opts; };
    env.window.fluidPlayer('player-el', {
      layoutControls: { autoPlay: true },
      vastOptions: { adList: [{ roll: 'preRoll', vastTag: 'https://ad.example/vast.xml' }] },
    });
    assert.deepEqual(JSON.parse(JSON.stringify(fluidConfig.vastOptions)), { adList: [] });
    assert.equal(fluidConfig.layoutControls.autoPlay, true);

    // KVS/KT Player hook
    let ktConfig = null;
    env.window.kt_player = (_id, _host, _w, _h, cfg) => { ktConfig = cfg; };
    env.window.kt_player('kt', '/player', 640, 360, {
      video_url: 'https://media.example/video.mp4',
      adv_pre_vast: 'https://ad.example/pre.xml',
      adv_pause_html: '<div>ad</div>',
      popunder_url: 'https://pop.example/go',
    });
    assert.equal(ktConfig.video_url, 'https://media.example/video.mp4');
    assert.equal(ktConfig.adv_pre_vast, '');
    assert.equal(ktConfig.adv_pause_html, '');
    assert.equal(ktConfig.popunder_url, '');

    // flashvars setter hook
    env.window.flashvars = {
      video_alt_url: 'https://media.example/alt.mp4',
      adv_pre_src: 'https://ad.example/pre.mp4',
      pauseAd: true,
    };
    assert.equal(env.window.flashvars.video_alt_url, 'https://media.example/alt.mp4');
    assert.equal(env.window.flashvars.adv_pre_src, '');
    assert.equal(env.window.flashvars.pauseAd, false);

    // MGP.createPlayer and flashvars_* sanitization
    env.window.flashvars_123456 = {
      mediaDefinitions: [{ videoUrl: 'https://media.example/main.mp4' }],
      vast: [{ url: 'https://ad.example/vast' }],
      ad_roll: { pre: true },
      pause_ad: '<div>pause</div>',
    };
    let capturedMgp = null;
    env.window.MGP = {};
    env.window.MGP.createPlayer = (cfg) => { capturedMgp = cfg; };
    env.window.MGP.createPlayer({
      video_url: 'https://media.example/m2.mp4',
      adRoll: [{ id: 1 }],
      pauseAd: true,
    });
    assert.deepEqual(JSON.parse(JSON.stringify(env.window.flashvars_123456.mediaDefinitions)), [{ videoUrl: 'https://media.example/main.mp4' }]);
    assert.deepEqual(JSON.parse(JSON.stringify(env.window.flashvars_123456.vast)), []);
    assert.equal('ad_roll' in env.window.flashvars_123456, false);
    assert.equal(env.window.flashvars_123456.pause_ad, '');
    assert.equal(capturedMgp.video_url, 'https://media.example/m2.mp4');
    assert.deepEqual(JSON.parse(JSON.stringify(capturedMgp.adRoll)), []);
    assert.equal(capturedMgp.pauseAd, false);
  });

  test(`[${target.name}] ad-network hosts, synthetic anchor popunders, and capture click-jack guard`, () => {
    const env = loadScriptInSandbox(target.filePath, [], 'https://tube.example/watch/2');
    const adUrls = [
      'https://ads.trafficjunky.net/delivery',
      'https://a.adtng.com/click?z=1',
      'https://a.realsrv.com/go',
      'https://tsyndicate.com/pop',
      'https://poweredby.jads.co/ad',
      'https://ad.juicyads.com/c',
      'https://cdn.adspyglass.com/p',
      'https://s.asg.vid/click',
      'https://go.popads.net/pop',
      'https://a.trafficfactory.biz/go',
      'https://x.twinrdsrv.com/c',
      'https://xlirdr.com/track',
      'https://mnaspm.com/track',
      'https://tsdtocl.com/r',
      'https://bngpt.com/r',
    ];
    const cleanUrls = [
      'https://media.example/video/1',
      'https://github.com/engasnm111/universal-bypass',
    ];

    for (const url of adUrls) {
      assert.equal(env.window.open(url), null, `window.open should block ${url}`);
      const a = env.document.createElement('a');
      a.href = url;
      a.click();
      assert.equal(a.clickCount, 0, `synthetic anchor click should block ${url}`);

      const child = env.document.createElement('span');
      a.appendChild(child);
      const ev = env.dispatchClick(child);
      assert.equal(ev.defaultPrevented, true, `capture click should preventDefault for ${url}`);
      assert.equal(ev.stopped, true, `capture click should stopImmediatePropagation for ${url}`);
      assert.equal(a.style.display, 'none', `capture click should hide ad anchor for ${url}`);
    }

    for (const url of cleanUrls) {
      assert.notEqual(env.window.open(url), null, `window.open should allow ${url}`);
      const a = env.document.createElement('a');
      a.href = url;
      a.click();
      assert.equal(a.clickCount, 1, `synthetic anchor click should allow ${url}`);

      const child = env.document.createElement('span');
      a.appendChild(child);
      const ev = env.dispatchClick(child);
      assert.equal(ev.defaultPrevented, false, `capture click should allow ${url}`);
      assert.equal(ev.stopped, false, `capture click should not stop ${url}`);
    }
  });

  test(`[${target.name}] ad-network fetch and XHR endpoints neutralize by response type`, async () => {
    const env = loadScriptInSandbox(target.filePath, [], 'https://tube.example/watch/3');

    for (const url of [
      'https://ads.trafficjunky.net/tj_ads_video?z=1',
      'https://syndication.exdynsrv.com/splash.php?idzone=1',
      'https://a.realsrv.com/video.php?idzone=1',
    ]) {
      const res = await env.window.fetch(url);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type') || '', /xml/i);
      assert.match(await res.text(), /<VAST/i);
    }

    const jsonApi = await env.window.fetch('https://tsyndicate.com/api/v1/direct/1');
    assert.equal(jsonApi.status, 200);
    assert.match(jsonApi.headers.get('content-type') || '', /json/i);
    assert.equal(await jsonApi.text(), '{}');

    const emptyRes = await env.window.fetch('https://a.adtng.com/get/ad?zone=1');
    assert.equal(emptyRes.status, 200);
    assert.equal(await emptyRes.text(), '');

    const acceptJsonRes = await env.window.fetch('https://a.adtng.com/get/ad?zone=1', {
      headers: { Accept: 'application/json' },
    });
    assert.equal(acceptJsonRes.status, 200);
    assert.match(acceptJsonRes.headers.get('content-type') || '', /json/i);
    assert.equal(await acceptJsonRes.text(), '{}');

    for (const url of [
      'https://media.example/hls/master.m3u8',
      'https://github.com/engasnm111/universal-bypass',
    ]) {
      const res = await env.window.fetch(url);
      assert.equal(await res.text(), 'NETWORK_OK', `should pass through ${url}`);
    }
    assert.equal(env.networkCalls.length, 2);

    const xhrDoc = new env.window.XMLHttpRequest();
    xhrDoc.responseType = 'document';
    xhrDoc.open('GET', 'https://a.adtng.com/get/ad?zone=1');
    xhrDoc.send();
    assert.equal(xhrDoc._sentToNetwork, false);
    assert.equal(xhrDoc.response.parsedType, 'text/xml');
    assert.match(xhrDoc.responseText, /<VAST/i);

    const xhrPlain = new env.window.XMLHttpRequest();
    xhrPlain.responseType = '';
    xhrPlain.open('GET', 'https://a.adtng.com/get/ad?zone=1');
    xhrPlain.send();
    assert.equal(xhrPlain._sentToNetwork, false);
    assert.equal(xhrPlain.status, 200);
    assert.equal(xhrPlain.responseText, '');
    assert.match(xhrPlain.getResponseHeader('Content-Type') || '', /text\/plain/i);

    const xhrJson = new env.window.XMLHttpRequest();
    xhrJson.responseType = 'json';
    xhrJson.open('GET', 'https://tsyndicate.com/api/v1/direct/1');
    xhrJson.send();
    assert.equal(xhrJson._sentToNetwork, false);
    assert.deepEqual(JSON.parse(JSON.stringify(xhrJson.response)), {});

    for (const rt of ['arraybuffer', 'blob']) {
      const xhrBin = new env.window.XMLHttpRequest();
      xhrBin.responseType = rt;
      xhrBin.open('GET', 'https://a.realsrv.com/video.php?idzone=1');
      xhrBin.send();
      assert.equal(xhrBin._sentToNetwork, true, `should pass through ${rt}`);
    }
  });

  test(`[${target.name}] camelCase ad containers, tube skip buttons, pause overlays, and negative guards`, () => {
    const mgpAdVideo = new Element('video', { src: 'https://media.example/a.mp4', duration: 15, currentTime: 0 });
    const mgpPlayingVideo = new Element('video', { src: 'https://media.example/b.mp4', duration: 20, currentTime: 0 });
    const adFreeVideo = new Element('video', { src: 'https://media.example/c.mp4', duration: 20, currentTime: 1 });
    const adminVideo = new Element('video', { src: 'https://media.example/d.mp4', duration: 20, currentTime: 1 });
    const adaptiveVideo = new Element('video', { src: 'https://media.example/e.mp4', duration: 20, currentTime: 1 });
    const wrappedMainVideo = new Element('video', { src: 'https://media.example/wrap.mp4', duration: 120, currentTime: 2 });

    const mgpSkip = new Element('button', { class: 'mgp_skip' }, ['Skip']);
    const fluidSkip = new Element('button', { class: 'fluid_ad_skip_button' }, ['Skip']);
    const ktSkip = new Element('button', { class: 'kt_imgrc_skip' }, ['Skip']);
    const trackClose = new Element('button', { 'data-tracking': 'track-close-btn-ad' }, ['Close']);
    const skipInBtn = new Element('button', { type: 'button' }, ['Skip in 3']);

    const pauseAd = new Element('div', { class: 'mgp_pauseAd' }, ['Pause Ad']);
    const playerAd = new Element('div', { class: 'player_ad' }, ['Banner Ad']);
    const tjBox = new Element('div', { class: 'adsbytrafficjunky' }, ['TJ']);
    const tjIframe = new Element('iframe');
    tjIframe.setAttribute('src', 'https://ads.trafficjunky.net/frame');
    const playerAdWrappingVideo = new Element('div', { class: 'player_ad' }, [wrappedMainVideo]);

    const env = loadScriptInSandbox(target.filePath, [
      new Element('div', { class: 'mgp_adWrapper' }, [mgpAdVideo]),
      new Element('div', { class: 'mgp_adPlaying' }, [mgpPlayingVideo]),
      new Element('div', { class: 'ad-free-player' }, [adFreeVideo]),
      new Element('div', { class: 'adminPanel' }, [adminVideo]),
      new Element('div', { class: 'adaptivePlayer' }, [adaptiveVideo]),
      mgpSkip,
      fluidSkip,
      ktSkip,
      trackClose,
      skipInBtn,
      pauseAd,
      playerAd,
      tjBox,
      tjIframe,
      playerAdWrappingVideo,
    ], 'https://tube.example/watch/4');

    env.runTick();
    env.runTick();
    env.runTick();

    assert.equal(mgpAdVideo.muted, true);
    assert.equal(mgpAdVideo.playbackRate, 16);
    assert.equal(mgpAdVideo.currentTime, 15);
    assert.equal(mgpPlayingVideo.muted, true);
    assert.equal(mgpPlayingVideo.playbackRate, 16);
    assert.equal(mgpPlayingVideo.currentTime, 20);

    for (const [label, v] of [
      ['ad-free-player', adFreeVideo],
      ['adminPanel', adminVideo],
      ['adaptivePlayer', adaptiveVideo],
      ['wrappedMainVideo', wrappedMainVideo],
    ]) {
      assert.equal(v.muted, false, `${label} must not be muted`);
      assert.equal(v.playbackRate, 1, `${label} must not be fast-forwarded`);
    }

    assert.ok(mgpSkip.clickCount >= 1, '.mgp_skip should be clicked');
    assert.ok(fluidSkip.clickCount >= 1, '.fluid_ad_skip_button should be clicked');
    assert.ok(ktSkip.clickCount >= 1, '.kt_imgrc_skip should be clicked');
    assert.ok(trackClose.clickCount >= 1, '[data-tracking="track-close-btn-ad"] should be clicked');
    assert.ok(skipInBtn.clickCount >= 1, 'Skip in 3 button should be clicked on throttled tick');

    assert.equal(pauseAd.removed, true, '.mgp_pauseAd should be removed');
    assert.equal(playerAd.removed, true, '.player_ad should be removed');
    assert.equal(tjBox.removed, true, '.adsbytrafficjunky should be removed');
    assert.equal(tjIframe.removed, true, 'trafficjunky iframe should be removed');
    assert.equal(playerAdWrappingVideo.removed, false, '.player_ad wrapping <video> must not be removed');
  });

  test(`[${target.name}] videojs, Plyr, BetterJsPop, puShown, and expanded ad/gambling hosts`, () => {
    const env = loadScriptInSandbox(target.filePath, [], 'https://tube.example/watch/5');

    assert.equal(env.window.puShown, true);
    env.window.puShown = false;
    assert.equal(env.window.puShown, true, 'puShown must remain locked to true');

    // BetterJsPop stub is harmless
    assert.doesNotThrow(() => {
      env.window.BetterJsPop.config({});
      env.window.BetterJsPop.add('https://pop.example');
      env.window.BetterJsPop.fire();
    });

    // Video.js hook strips plugins.vastClient / ima / preroll
    let vjsOpts = null;
    env.window.videojs = (_id, opts) => { vjsOpts = opts; return {}; };
    env.window.videojs('vid', {
      controls: true,
      plugins: {
        vastClient: { adTagUrl: 'https://ad.example/vast' },
        ima: { adTagUrl: 'https://ad.example/ima' },
        preroll: { src: 'https://ad.example/pre.mp4' },
        hlsQualitySelector: { displayCurrentQuality: true },
      },
    });
    assert.equal(vjsOpts.controls, true);
    assert.equal('vastClient' in vjsOpts.plugins, false);
    assert.equal('ima' in vjsOpts.plugins, false);
    assert.equal('preroll' in vjsOpts.plugins, false);
    assert.deepEqual(vjsOpts.plugins.hlsQualitySelector, { displayCurrentQuality: true });

    // Plyr constructor hook disables ads
    let plyrOpts = null;
    class FakePlyr {
      constructor(_el, opts) { plyrOpts = opts; }
    }
    env.window.Plyr = FakePlyr;
    new env.window.Plyr('#player', {
      autoplay: true,
      ads: { enabled: true, tagUrl: 'https://ad.example/vast.xml' },
    });
    assert.equal(plyrOpts.autoplay, true);
    assert.deepEqual(JSON.parse(JSON.stringify(plyrOpts.ads)), { enabled: false, tagUrl: '' });

    // Expanded global popunder and Thai gambling banner hosts
    const blockedHosts = [
      'https://ads.adsterra.com/pop',
      'https://www.highrevenuegate.com/abc',
      'https://monetag.com/tag',
      'https://propellerads.com/r',
      'https://alwingulla.com/88/tag.min.js',
      'https://cdn.clickadilla.com/p',
      'https://galaksion.com/go',
      'https://adcash.com/script',
      'https://betflik.vip/',
      'https://slotxo.game/',
      'https://lin.ee/promo123',
      'https://propu.sh/123',
      'https://yldbt.com/x',
      'https://www.w88.com/',
      'https://www.fun88.com/',
    ];
    for (const url of blockedHosts) {
      assert.equal(env.window.open(url), null, `should block ${url}`);
    }

    const allowedHosts = [
      'https://new8800.org/article',
      'https://github.com/engasnm111/universal-bypass',
      'https://online.ee/page',
    ];
    for (const url of allowedHosts) {
      assert.notEqual(env.window.open(url), null, `should allow ${url}`);
    }
  });

  test(`[${target.name}] smart rotating-domain popup and popunder blocking preserves legitimate actions`, () => {
    const video = new Element('video', { src: 'https://media.example/main.mp4', duration: 600 });
    const btn = new Element('button', { type: 'button' }, ['Help']);
    const clickjack = new AnchorElement('a', {
      href: 'https://rotating-xyz-991.top/offer',
      target: '_blank',
      style: { position: 'absolute' },
    });
    const thumbLink = new AnchorElement('a', {
      href: 'https://partner.example/page',
      target: '_blank',
    }, [new Element('img', { src: 'https://partner.example/x.jpg' })]);

    const env = loadScriptInSandbox(
      target.filePath,
      [video, btn, clickjack, thumbLink],
      'https://tube.example/watch/6'
    );

    // Unsolicited popup on video page -> blocked
    assert.equal(env.window.open('https://rotating-xyz-991.top/offer'), null);

    // Click on <video> followed by rotating-domain popup -> blocked
    env.dispatchMouseDown(video, true);
    assert.equal(env.window.open('https://rotating-xyz-991.top/offer'), null);

    // Detached synthetic _blank anchor -> blocked
    const detachedAd = env.document.createElement('a');
    detachedAd.href = 'https://rotating-xyz-991.top/offer';
    detachedAd.target = '_blank';
    detachedAd.click();
    assert.equal(detachedAd.clickCount, 0);

    // Invisible position:absolute empty _blank click-jack anchor -> prevented, stopped, hidden
    const cjEvent = env.dispatchClick(clickjack, true);
    assert.equal(cjEvent.defaultPrevented, true);
    assert.equal(cjEvent.stopped, true);
    assert.equal(clickjack.style.display, 'none');

    // Safety check 1: click on <button> followed by popup -> allowed
    env.dispatchMouseDown(btn, true);
    assert.notEqual(env.window.open('https://docs.example.com/help'), null);

    // Safety check 2: allowlisted auth/share/payment host -> allowed
    assert.notEqual(env.window.open('https://accounts.google.com/o/oauth2/auth'), null);

    // Safety check 3: same-origin popup -> allowed
    assert.notEqual(env.window.open('https://tube.example/next'), null);

    // Safety check 4: detached download anchor -> allowed
    const downloadAnchor = env.document.createElement('a');
    downloadAnchor.href = 'https://cdn.example/clip.mp4';
    downloadAnchor.target = '_blank';
    downloadAnchor.setAttribute('download', 'clip.mp4');
    downloadAnchor.click();
    assert.equal(downloadAnchor.clickCount, 1);

    // Safety check 5: connected thumbnail anchor with <img> -> NOT prevented
    const thumbEvent = env.dispatchClick(thumbLink, true);
    assert.equal(thumbEvent.defaultPrevented, false);
    assert.equal(thumbEvent.stopped, false);
  });

  test(`[${target.name}] background tab pause and WeakMap clean-link tracking avoid DOM pollution`, () => {
    const cleanLink = new AnchorElement('a', { href: 'https://github.com/engasnm111/universal-bypass' }, ['Repo']);
    const adLink = new AnchorElement('a', { href: 'https://ads.adsterra.com/banner' }, ['Ad']);
    const env = loadScriptInSandbox(target.filePath, [cleanLink, adLink], 'https://tube.example/watch/7');

    // Hidden tab skips scan work
    env.document.hidden = true;
    env.runTick();
    assert.equal(adLink.style.display, '', 'hidden tab must skip ad scan');

    // Visible tab resumes scan work and does not write data-* attributes to clean links
    env.document.hidden = false;
    env.runTick();
    assert.equal(adLink.style.display, 'none', 'visible tab must hide ad link');
    assert.equal(cleanLink.style.display, '');
    assert.equal(cleanLink.hasAttribute('data-universal-ad-href'), false, 'clean link must not get dataset attribute');
    assert.equal(cleanLink.hasAttribute('data-universal-ad-hidden'), false, 'clean link must not get hidden attribute');
    assert.equal(adLink.hasAttribute('data-universal-ad-href'), false, 'ad link must use WeakMap instead of dataset');
  });

  test(`[${target.name}] JWPlayer complete callback capture advances ad queues and filters playlists`, () => {
    const env = loadScriptInSandbox(target.filePath, [], 'https://stream.example/watch/ep-1');
    let completeCb = null;
    let finalSetupCfg = null;
    let adIdx = 0;
    const ads = [
      { file: 'https://cdn.example/ad1.mp4', label: 'AD' },
      { file: 'https://cdn.example/ad2.mp4', label: 'AD' },
      { file: 'https://cdn.example/ad3.mp4', label: 'AD' },
      { file: 'https://cdn.example/ad4.mp4', label: 'AD' },
    ];
    let queueFinished = false;
    const instance = {
      on(ev, fn) {
        if (ev === 'complete') completeCb = fn;
      },
      // Simulate JWPlayer ignoring trigger('complete') or failing to load core controls
      trigger() {},
      setup(cfg) {
        finalSetupCfg = cfg;
      },
    };
    env.window.jwplayer = () => instance;
    const p = env.window.jwplayer('player-box');
    const advanceQueue = () => {
      if (adIdx < ads.length) {
        p.setup({ sources: [ads[adIdx++]] });
      } else {
        queueFinished = true;
        p.setup({
          playlist: [
            { file: 'https://cdn.example/pre.mp4', label: 'AD' },
            { file: 'https://media.example/main.m3u8', label: 'HD' },
          ],
        });
      }
    };
    p.on('complete', advanceQueue);
    assert.equal(typeof completeCb, 'function');

    advanceQueue();
    for (let i = 0; i < ads.length + 1; i++) {
      env.flushTimeouts();
    }

    assert.equal(queueFinished, true, 'sequential AD queue must advance via captured complete callback');
    assert.equal(finalSetupCfg.playlist.length, 1, 'ad playlist entry must be filtered out');
    assert.equal(finalSetupCfg.playlist[0].file, 'https://media.example/main.m3u8');
  });

  test(`[${target.name}] sponsored image banners, newline href trim, and ad-image CDN cleanup`, () => {
    const newlineAd = new AnchorElement('a', { href: 'https://cutt.ly/ssgame6661\n' }, ['Ad']);
    const hostAdUrls = [
      'https://ricco289.ctmx.pro/?ref=1',
      'https://www.sbfplay.cool/?pid=1',
      'https://v3.x-venus.one/?register=1',
      'https://df-play.com/abc',
      'https://happylukepromos.com/register',
      'https://record.income88.com/xyz',
      'https://www.ssgame350g.net/register/',
    ];
    const hostAdAnchors = hostAdUrls.map((href) => new AnchorElement('a', { href }, ['Promo']));

    const sameOriginNamdeeImg = new Element('img');
    sameOriginNamdeeImg.setAttribute('src', 'https://img2.namdee.online/uploads/banner.webp');
    const sameOriginNamdeeAnchor = new AnchorElement('a', { href: '/contact-ads/', rel: 'sponsored nofollow', target: '_blank' }, [sameOriginNamdeeImg]);

    const rotatingImg = new Element('img');
    rotatingImg.setAttribute('src', 'https://img.partner.example/b.webp');
    const rotatingSponsoredAnchor = new AnchorElement('a', { href: 'https://random-promo-999.example/go', rel: 'sponsored nofollow', target: '_blank' }, [rotatingImg]);
    const filmIcerik = new Element('div', { class: 'film-icerik' }, [
      rotatingSponsoredAnchor,
      new AnchorElement('a', { href: 'https://partner.example/article', rel: 'sponsored nofollow', target: '_blank' }, ['Sponsored article']),
    ]);

    const gridImg = new Element('img');
    gridImg.setAttribute('src', 'https://stream.example/Admin/imgAnadvertisement/ad.gif');
    const gridAnchor = new AnchorElement('a', { href: '/promo/' }, [gridImg]);
    const adGridCell = new Element('div', { class: 'Anadvertisement0' }, [gridAnchor]);

    const mainIframe = new Element('iframe');
    mainIframe.setAttribute('src', 'https://player.example/embed/123');
    const iframeWrap = new Element('div', { class: 'film-iframe-alt' }, [mainIframe]);

    const env = loadScriptInSandbox(
      target.filePath,
      [newlineAd, ...hostAdAnchors, sameOriginNamdeeAnchor, filmIcerik, adGridCell, iframeWrap],
      'https://stream.example/movie/1'
    );
    env.runTick();

    assert.equal(newlineAd.style.display, 'none', 'trailing newline cutt.ly href must be hidden');
    hostAdAnchors.forEach((a, i) => {
      assert.equal(a.style.display, 'none', `host ad link must be hidden: ${hostAdUrls[i]}`);
    });
    assert.equal(sameOriginNamdeeAnchor.style.display, 'none', 'same-origin anchor with namdee.online img must be hidden');
    assert.equal(rotatingSponsoredAnchor.style.display, 'none', 'image-only rel=sponsored banner in .film-icerik must be hidden');
    assert.equal(filmIcerik.children[1].style.display, '', 'prose rel=sponsored text link must stay visible');
    assert.equal(adGridCell.style.display, 'none', '.Anadvertisement0 banner cell should collapse');
    assert.equal(iframeWrap.style.display, '', 'player iframe wrapper must stay visible');
    assert.equal(mainIframe.removed, false, 'legitimate player iframe must not be removed');
  });

  test(`[${target.name}] active skip-control heuristic fast-forwards short pre-roll only`, () => {
    const shortPreRoll = new Element('video', { src: 'https://same-origin.example/pre.mp4', duration: 18, currentTime: 0 });
    const fullMovie = new Element('video', { src: 'https://same-origin.example/movie.mp4', duration: 5400, currentTime: 10 });
    const skipBtn = new Element('div', { id: 'skipAdBtn' }, ['กดข้ามได้ใน 2 วินาที']);

    const envWithSkip = loadScriptInSandbox(
      target.filePath,
      [shortPreRoll, fullMovie, skipBtn],
      'https://same-origin.example/embed/1'
    );
    envWithSkip.runTick();

    assert.equal(shortPreRoll.muted, true, 'short clip with active ad skip control must mute');
    assert.equal(shortPreRoll.playbackRate, 16, 'short clip with active ad skip control must fast-forward');
    assert.equal(shortPreRoll.currentTime, 18, 'short clip with active ad skip control must seek to end');
    assert.equal(fullMovie.muted, false, 'movie >= 90s must never be treated as ad');
    assert.equal(fullMovie.playbackRate, 1, 'movie >= 90s must keep normal playback rate');

    const normalShortClip = new Element('video', { src: 'https://same-origin.example/clip.mp4', duration: 18, currentTime: 2 });
    const envNoSkip = loadScriptInSandbox(
      target.filePath,
      [normalShortClip],
      'https://same-origin.example/embed/2'
    );
    envNoSkip.runTick();

    assert.equal(normalShortClip.muted, false, 'short clip with no ad skip control must stay untouched');
    assert.equal(normalShortClip.playbackRate, 1, 'short clip with no ad skip control must keep 1x speed');
  });

  test(`[${target.name}] icon-prefixed Thai skip buttons, wrapper frames, and paused ad ended dispatch`, () => {
    // 1. Icon button with skip_next text, <a href="#">, plain nested div, and paused ad <video>
    const iconSkipBtn = new Element('button', { class: 'amber-btn', 'aria-disabled': 'true' }, [
      'ข้ามโฆษณา ',
      new Element('span', { class: 'material-icons' }, ['skip_next']),
    ]);
    const hashSkipLink = new AnchorElement('a', { href: '#' }, ['ข้ามโฆษณา']);
    const innerSpan = new Element('span', {}, ['ข้ามโฆษณา']);
    const innerBox = new Element('div', { class: 'amber-box' }, [innerSpan]);
    const outerAdWrapper = new Element('div', { class: 'ad-overlay-wrap' }, [innerBox]);

    const pausedAdVideo = new Element('video', {
      src: 'https://same-origin.example/ad.mp4',
      duration: 15,
      currentTime: 0,
      paused: true,
    });
    let playCalls = 0;
    const dispatched = [];
    pausedAdVideo.play = () => {
      playCalls += 1;
      return Promise.resolve();
    };
    pausedAdVideo.dispatchEvent = (ev) => {
      dispatched.push(ev.type);
    };

    const env = loadScriptInSandbox(
      target.filePath,
      [iconSkipBtn, hashSkipLink, outerAdWrapper, pausedAdVideo],
      'https://same-origin.example/embed/3'
    );
    env.runTick();
    env.runTick();

    assert.ok(iconSkipBtn.clickCount >= 1, 'button with skip_next icon text must be clicked');
    assert.equal(iconSkipBtn.hasAttribute('aria-disabled'), false, 'aria-disabled must be cleared');
    assert.ok(hashSkipLink.clickCount >= 1, '<a href="#"> with explicit ข้ามโฆษณา text must be clicked');
    assert.ok(innerSpan.clickCount >= 1, 'innermost explicit ข้ามโฆษณา span inside ad wrapper must be clicked');
    assert.equal(outerAdWrapper.clickCount, 0, 'outer ad wrapper must not be clicked instead of inner control');

    assert.equal(pausedAdVideo.muted, true);
    assert.equal(pausedAdVideo.playbackRate, 16);
    assert.equal(pausedAdVideo.currentTime, 15);
    assert.ok(playCalls >= 1, 'paused ad video should call play()');
    assert.equal(dispatched.filter((t) => t === 'timeupdate').length, 1, 'timeupdate should be dispatched once (throttled)');
    assert.equal(dispatched.filter((t) => t === 'ended').length, 1, 'ended should be dispatched once (throttled)');

    // 2. Wrapper frame containing only an <iframe> (no <video>) still clicks explicit ข้ามโฆษณา button
    const frameOnlySkip = new Element('button', { class: 'amber-btn' }, ['ข้ามโฆษณา']);
    const innerIframe = new Element('iframe');
    innerIframe.setAttribute('src', 'https://inner.example/player');
    const envFrameOnly = loadScriptInSandbox(
      target.filePath,
      [innerIframe, frameOnlySkip],
      'https://wrapper.example/watch/1'
    );
    envFrameOnly.runTick();
    assert.equal(frameOnlySkip.clickCount, 1, 'explicit ข้ามโฆษณา button must be clicked even without <video>');
  });

  test(`[${target.name}] anchored skip-text matching protects VIP UI and navigating links on iframe pages`, () => {
    const iframe = new Element('iframe');
    iframe.setAttribute('src', 'https://inner.example/player');

    const vipBtn = new Element('button', { class: 'btn' }, ['สมัคร VIP ปิดโฆษณา']);
    const permBtn = new Element('button', {}, ['ปิดโฆษณาถาวร']);
    const reportBtn = new Element('button', {}, ['แจ้งปัญหาข้ามโฆษณาไม่ได้']);
    const vipAnchor = new AnchorElement('a', { href: '/vip', class: 'btn' }, ['ปิดโฆษณา']);
    const nestedVipSpan = new Element('span', { class: 'btn' }, ['ปิดโฆษณา']);
    const nestedVipBtn = new Element('button', {}, ['สมัคร VIP ', nestedVipSpan]);

    const skipEmojiBtn = new Element('button', { class: 'amber-btn' }, ['ข้ามโฆษณา ⏭']);
    const skipIconBtn = new Element('button', { class: 'amber-btn' }, [
      'ข้ามโฆษณา ',
      new Element('span', { class: 'material-icons' }, ['skip_next']),
    ]);
    const hashSkipAnchor = new AnchorElement('a', { href: '#', class: 'btn' }, ['ข้ามโฆษณา']);

    const env = loadScriptInSandbox(
      target.filePath,
      [iframe, vipBtn, permBtn, reportBtn, vipAnchor, nestedVipBtn, skipEmojiBtn, skipIconBtn, hashSkipAnchor],
      'https://wrapper.example/watch/2'
    );
    env.runTick();

    assert.equal(vipBtn.clickCount, 0, 'VIP button mentioning ปิดโฆษณา must not be clicked');
    assert.equal(permBtn.clickCount, 0, 'permanent ad-free button must not be clicked');
    assert.equal(reportBtn.clickCount, 0, 'issue report button mentioning ข้ามโฆษณา must not be clicked');
    assert.equal(vipAnchor.clickCount, 0, 'navigating <a> link must not be clicked even with ปิดโฆษณา text');
    assert.equal(nestedVipBtn.clickCount, 0, 'parent VIP button must not be clicked from inner span');
    assert.equal(nestedVipSpan.clickCount, 0, 'inner span inside VIP button must not be clicked');

    assert.equal(skipEmojiBtn.clickCount, 1, 'emoji-decorated ข้ามโฆษณา button must be clicked');
    assert.equal(skipIconBtn.clickCount, 1, 'icon-ligature ข้ามโฆษณา button must be clicked');
    assert.equal(hashSkipAnchor.clickCount, 1, '<a href="#"> ข้ามโฆษณา link must still be clicked');
  });

  test(`[${target.name}] active ad video defers synthetic ended until stuck at end`, () => {
    const activeAdVideo = new Element('video', {
      src: 'https://cdn.example/preroll.mp4',
      duration: 15,
      currentTime: 2,
      paused: false,
    });
    let playCalls = 0;
    const dispatched = [];
    activeAdVideo.play = () => {
      playCalls += 1;
      return Promise.resolve();
    };
    activeAdVideo.dispatchEvent = (ev) => {
      dispatched.push(ev.type);
    };

    const env = loadScriptInSandbox(
      target.filePath,
      [activeAdVideo],
      'https://stream.example/embed/active'
    );
    env.runTick();

    assert.equal(activeAdVideo.muted, true);
    assert.equal(activeAdVideo.playbackRate, 16);
    assert.equal(activeAdVideo.currentTime, 15);
    assert.equal(playCalls, 0, 'actively playing ad video should not call play()');
    assert.equal(dispatched.filter((t) => t === 'ended').length, 0, 'tick 1 on active ad video must rely on native ended');

    env.runTick();
    assert.equal(dispatched.filter((t) => t === 'timeupdate').length, 1, 'stuck ad at end should dispatch timeupdate fallback');
    assert.equal(dispatched.filter((t) => t === 'ended').length, 1, 'stuck ad at end should dispatch ended fallback');
  });

  test(`[${target.name}] JWPlayer off('complete') detaches callbacks and rollover config is preserved`, () => {
    const env = loadScriptInSandbox(target.filePath, [], 'https://stream.example/watch/off-test');
    let staleCalls = 0;
    let activeCalls = 0;
    const staleCb = () => { staleCalls += 1; };
    const activeCb = () => { activeCalls += 1; };
    const instance = {
      on() {},
      off() {},
      setup() {},
    };
    env.window.jwplayer = () => instance;
    const p = env.window.jwplayer('player-box');
    p.on('complete', staleCb);
    p.on('complete', activeCb);
    p.off('complete', staleCb);

    p.setup({ sources: [{ file: 'https://cdn.example/ad1.mp4', label: 'AD' }] });
    env.flushTimeouts();
    assert.equal(staleCalls, 0, 'detached complete callback must not run');
    assert.equal(activeCalls, 1, 'remaining complete callback must run');

    p.off('complete');
    p.setup({ sources: [{ file: 'https://cdn.example/ad2.mp4', label: 'AD' }] });
    env.flushTimeouts();
    assert.equal(activeCalls, 1, 'off("complete") must clear all captured complete callbacks');

    let receivedKtConfig = null;
    env.window.kt_player = (_id, cfg) => { receivedKtConfig = cfg; };
    env.window.kt_player('kt_box', {
      adRoll: 'https://ads.example/roll.xml',
      ad_roll: 'https://ads.example/roll2.xml',
      rollover: { url: 'https://media.example/thumbs.vtt' },
    });
    assert.equal(receivedKtConfig.adRoll, '');
    assert.equal(receivedKtConfig.ad_roll, '');
    assert.deepEqual(
      JSON.parse(JSON.stringify(receivedKtConfig.rollover)),
      { url: 'https://media.example/thumbs.vtt' },
      'rollover thumbnail metadata must be preserved'
    );

    let receivedFluidConfig = null;
    env.window.fluidPlayer = (_id, cfg) => { receivedFluidConfig = cfg; };
    env.window.fluidPlayer('fp_box', {
      adRoll: 'https://ads.example/fp.xml',
      rollover: { url: 'https://media.example/fp-thumbs.vtt' },
    });
    assert.equal(receivedFluidConfig.adRoll, '');
    assert.deepEqual(
      JSON.parse(JSON.stringify(receivedFluidConfig.rollover)),
      { url: 'https://media.example/fp-thumbs.vtt' },
      'fluidPlayer rollover metadata must be preserved'
    );
  });

  test(`[${target.name}] pre-video VAST overlay gate bypass and embedded subframe skip controls`, () => {
    // 1. Hidden #vast-ad-overlay before Play is clicked must not trigger bypass
    const hiddenSkipBox = new Element(
      'div',
      { id: 'vast-skip-box', class: 'vast-skip-box ready', onclick: 'handleSkipClick(event)' },
      [new Element('span', { class: 'vast-skip-active' }, ['ข้ามโฆษณา'])]
    );
    const hiddenOverlay = new Element('div', { id: 'vast-ad-overlay', class: 'vast-ad-overlay' }, [hiddenSkipBox]);
    hiddenOverlay.style.display = 'none';
    const envHidden = loadScriptInSandbox(target.filePath, [hiddenOverlay], 'https://player.example/embed/1');
    let hiddenCalls = 0;
    envHidden.window.closeVastAndPlay = () => {
      hiddenCalls += 1;
      hiddenOverlay.classList.add('vast-fade-out');
    };
    envHidden.runTick();
    assert.equal(hiddenCalls, 0, 'hidden #vast-ad-overlay must not invoke closeVastAndPlay');
    assert.equal(hiddenSkipBox.clickCount, 0, 'hidden #vast-ad-overlay skip box must not be clicked');

    // 2. Visible #vast-ad-overlay with closeVastAndPlay skips immediately (0 <video>, 0 <iframe>)
    const visibleSkipBox = new Element(
      'div',
      { id: 'vast-skip-box', class: 'vast-skip-box ready', onclick: 'handleSkipClick(event)' },
      [new Element('span', { class: 'vast-skip-active' }, ['ข้ามโฆษณา'])]
    );
    const visibleOverlay = new Element('div', { id: 'vast-ad-overlay', class: 'vast-ad-overlay' }, [visibleSkipBox]);
    visibleOverlay.style.display = 'flex';
    const envClose = loadScriptInSandbox(target.filePath, [visibleOverlay], 'https://player.example/embed/2');
    let closeCalls = 0;
    envClose.window.closeVastAndPlay = () => {
      closeCalls += 1;
      visibleOverlay.classList.add('vast-fade-out');
    };
    envClose.runTick();
    envClose.runTick();
    assert.equal(closeCalls, 1, 'visible #vast-ad-overlay should call closeVastAndPlay once and stop after fade-out');

    // 3. Fallback without closeVastAndPlay zeroes vastCountdown and clicks #vast-skip-box
    const fallbackSkipBox = new Element(
      'div',
      { id: 'vast-skip-box', class: 'vast-skip-box ready', onclick: 'handleSkipClick(event)' },
      [new Element('span', { class: 'vast-skip-active' }, ['ข้ามโฆษณา'])]
    );
    const fallbackOverlay = new Element('div', { id: 'vast-ad-overlay', class: 'vast-ad-overlay' }, [fallbackSkipBox]);
    fallbackOverlay.style.display = 'flex';
    const envFallback = loadScriptInSandbox(target.filePath, [fallbackOverlay], 'https://player.example/embed/3');
    envFallback.window.vastCountdown = 3;
    envFallback.runTick();
    assert.equal(envFallback.window.vastCountdown, 0, 'vastCountdown must be zeroed in fallback mode');
    assert.equal(fallbackSkipBox.clickCount, 1, '#vast-skip-box must be clicked directly in fallback mode');

    // 4. Generic embedded subframe (self !== top) clicks [onclick] skip wrapper even with no <video> or <iframe>
    const subSpan = new Element('span', {}, ['ข้ามโฆษณา']);
    const subSkip = new Element('div', { class: 'custom-skip', onclick: 'doSkip()' }, [subSpan]);
    const envSubframe = loadScriptInSandbox(target.filePath, [subSkip], 'https://player.example/embed/4');
    envSubframe.window.top = {};
    envSubframe.runTick();
    assert.equal(subSkip.clickCount, 1, 'subframe must click [onclick] skip wrapper even without <video>');
    assert.equal(subSpan.clickCount, 0, 'subframe must click the [onclick] wrapper instead of inner span');

    // Same DOM on a top-level document (self === top) must remain untouched
    const topSpan = new Element('span', {}, ['ข้ามโฆษณา']);
    const topSkip = new Element('div', { class: 'custom-skip', onclick: 'doSkip()' }, [topSpan]);
    const envTop = loadScriptInSandbox(target.filePath, [topSkip], 'https://normal.example/article/1');
    envTop.runTick();
    assert.equal(topSkip.clickCount, 0, 'top-level page without <video> or <iframe> must not click custom skip');
  });

  test(`[${target.name}] WebKit playbackRate fallback seeks ad video and touchstart tracks gestures`, () => {
    const adVideo = new Element('video', {
      src: 'https://cdn.example/preroll.mp4',
      duration: 15,
      currentTime: 1,
      paused: false,
    });
    let rate = 1;
    Object.defineProperty(adVideo, 'playbackRate', {
      configurable: true,
      get: () => rate,
      set: (val) => {
        if (val > 2) {
          const err = new Error('playbackRate not supported');
          err.name = 'NotSupportedError';
          throw err;
        }
        rate = val;
      },
    });
    const playBtn = new Element('button', {}, ['Open external player']);

    const env = loadScriptInSandbox(
      target.filePath,
      [adVideo, playBtn],
      'https://stream.example/watch/ios'
    );
    env.runTick();

    assert.equal(adVideo.muted, true, 'ad video must mute even when playbackRate > 2 throws');
    assert.equal(adVideo.currentTime, 15, 'ad video must seek to duration before setting playbackRate');
    assert.equal(adVideo.playbackRate, 2, 'playbackRate must fall back cleanly to 2x on WebKit caps');

    assert.doesNotThrow(() => env.runTick(), 'second tick at duration must not throw');
    assert.equal(adVideo.currentTime, 15, 'currentTime must remain at duration');
    assert.equal(adVideo.playbackRate, 2, 'playbackRate must stay at 2x');

    env.dispatchTouchStart(adVideo, true);
    const blockedPopup = env.window.open('https://rotating-pop.example/go', '_blank');
    assert.equal(blockedPopup, null, 'touchstart on <video> must not allow unsolicited cross-origin popup');

    env.dispatchTouchStart(playBtn, true);
    const allowedPopup = env.window.open('https://partner-player.example/open', '_blank');
    assert.ok(allowedPopup, 'touchstart on <button> must preserve intentional cross-origin popup');
  });

  test(`[${target.name}] late-injected JWPlayer .jw-flag-ads fallback and .watch-bnn banner cleanup`, () => {
    const jwAdVideo = new Element('video', {
      src: 'https://same-origin.example/slot.mp4',
      duration: 65,
      currentTime: 2,
    });
    const jwContainer = new Element('div', { class: 'jwplayer jw-flag-ads' }, [jwAdVideo]);

    const bannerTop = new Element('div', { class: 'watch-bnn' }, [
      new AnchorElement('a', { href: 'https://dooball168.pro/', target: '_blank' }, [new Element('img')]),
    ]);
    const bannerBottom = new Element('div', { class: 'watch-bnn' }, [
      new AnchorElement('a', { href: 'https://funky99.biz/', target: '_blank' }, [new Element('img')]),
    ]);
    const mainPlayer = new Element('div', { id: 'mpPlayer' }, [jwContainer]);

    const env = loadScriptInSandbox(
      target.filePath,
      [bannerTop, mainPlayer, bannerBottom],
      'https://stream.example/ep/1'
    );
    let skipAdCalls = 0;
    env.window.jwplayer = () => ({
      skipAd() { skipAdCalls += 1; },
    });
    env.runTick();

    assert.equal(jwAdVideo.muted, true, '.jw-flag-ads video must be muted');
    assert.equal(jwAdVideo.currentTime, 65, '.jw-flag-ads video must seek to duration');
    assert.ok(skipAdCalls >= 1, 'late-injected JWPlayer .jw-flag-ads must invoke skipAd()');
    assert.equal(bannerTop.style.display, 'none', '.watch-bnn top banner (dooball168.pro) must collapse');
    assert.equal(bannerBottom.style.display, 'none', '.watch-bnn bottom banner (funky99.biz) must collapse');
    assert.equal(mainPlayer.style.display, '', '#mpPlayer container must stay visible');
  });

  test(`[${target.name}] Issue #3: strict visibility, skip-control guards, and YouTube .ad-showing scoping`, () => {
    // 1. Non-YouTube page: zero-size rect, visibility:hidden, opacity:0, hyphenated #skip-navigation, Thai nav skip, non-interactive span must not be clicked
    const video = new Element('video', { src: 'https://media.example/main.mp4', duration: 600 });
    const zeroRectSkip = new Element('button', { class: 'skip-btn', offsetWidth: 0, offsetHeight: 0 }, ['Skip']);
    zeroRectSkip.getClientRects = () => [{ width: 0, height: 0 }];
    const hiddenVisSkip = new Element('button', { class: 'skip-btn', style: { visibility: 'hidden' } }, ['Skip']);
    const zeroOpacitySkip = new Element('button', { class: 'skip-btn', style: { opacity: '0' } }, ['Skip']);
    const hyphenNavSkip = new Element('div', { id: 'skip-navigation', role: 'button' }, ['Skip']);
    const thaiNavSkip = new Element('button', {}, ['ข้ามการนำทาง']);
    const thaiIntroSkip = new Element('button', {}, ['ข้ามบทนำ']);
    const nonInteractiveSpan = new Element('span', { title: "Don't skip this" }, ['Info']);
    const realSkip = new Element('button', { class: 'btn-skip' }, ['Skip Ad']);

    const env = loadScriptInSandbox(
      target.filePath,
      [video, zeroRectSkip, hiddenVisSkip, zeroOpacitySkip, hyphenNavSkip, thaiNavSkip, thaiIntroSkip, nonInteractiveSpan, realSkip],
      'https://stream.example/watch/issue3'
    );
    env.window.getComputedStyle = (el) => ({
      display: el.style.display || 'block',
      visibility: el.style.visibility || 'visible',
      opacity: el.style.opacity || '1',
    });

    env.runTick();
    env.runTick();
    env.runTick();

    assert.equal(zeroRectSkip.clickCount, 0, '0x0 rect skip button must not be clicked');
    assert.equal(hiddenVisSkip.clickCount, 0, 'visibility:hidden skip button must not be clicked');
    assert.equal(zeroOpacitySkip.clickCount, 0, 'opacity:0 skip button must not be clicked');
    assert.equal(hyphenNavSkip.clickCount, 0, '#skip-navigation must not be clicked');
    assert.equal(thaiNavSkip.clickCount, 0, 'Thai ข้ามการนำทาง must not be clicked');
    assert.equal(thaiIntroSkip.clickCount, 0, 'Thai ข้ามบทนำ must not be clicked');
    assert.equal(nonInteractiveSpan.clickCount, 0, 'non-interactive span with skip title must not be clicked');
    assert.ok(realSkip.clickCount >= 1, 'visible Skip Ad button must still be clicked');

    // 2. YouTube without .ad-showing: ad-created container, short video, settings menu, skip-navigation, and links untouched
    const ytMainVideo = new Element('video', { src: 'blob:https://www.youtube.com/main', duration: 45, currentTime: 3 });
    const ytSkipNav = new Element('button', { id: 'skip-navigation' }, ['Skip']);
    const ytSettingsBtn = new Element('button', { class: 'ytp-settings-button', 'aria-label': 'Settings' }, ['Settings']);
    const ytHiddenAdSkip = new Element('button', { class: 'ytp-skip-ad-button', style: { display: 'none' } }, ['Skip']);
    const ytPlayer = new Element('div', { id: 'movie_player', class: 'html5-video-player ad-created' }, [ytMainVideo, ytSettingsBtn, ytHiddenAdSkip]);
    const ytAdLink = new AnchorElement('a', { href: 'https://ufabet.com/promo' }, ['Link']);

    const envYt = loadScriptInSandbox(
      target.filePath,
      [ytSkipNav, ytPlayer, ytAdLink],
      'https://www.youtube.com/watch?v=aqz-KE-bpKQ'
    );
    envYt.runTick();
    envYt.runTick();
    envYt.runTick();

    assert.equal(ytMainVideo.muted, false, 'YouTube short video without .ad-showing must not be muted');
    assert.equal(ytMainVideo.playbackRate, 1, 'YouTube short video without .ad-showing must not be sped up');
    assert.equal(ytSkipNav.clickCount, 0, 'YouTube #skip-navigation must not be clicked');
    assert.equal(ytSettingsBtn.clickCount, 0, 'YouTube settings button must not be clicked');
    assert.equal(ytHiddenAdSkip.clickCount, 0, 'hidden YouTube skip button must not be clicked');
    assert.equal(ytAdLink.style.display, '', 'YouTube non-.ad-showing tick must skip DOM link scans');

    // 3. YouTube WITH .ad-showing: clicks visible .ytp-skip-ad-button and fast-forwards ad video
    ytPlayer.classList.add('ad-showing');
    ytHiddenAdSkip.style.setProperty('display', 'block');
    envYt.runTick();

    assert.equal(ytHiddenAdSkip.clickCount, 1, 'visible YouTube .ytp-skip-ad-button must be clicked during .ad-showing');
    assert.equal(ytMainVideo.muted, true, 'YouTube ad video must be muted during .ad-showing');
    assert.equal(ytMainVideo.playbackRate, 16, 'YouTube ad video must fast-forward during .ad-showing');
    assert.equal(ytMainVideo.currentTime, 45, 'YouTube ad video must seek to end during .ad-showing');
  });

  test(`[${target.name}] Issue #4: today.line.me, same-origin links, and LINE promo context rules`, () => {
    // 1. LINE TODAY digest page keeps all relative/LINE subdomain links visible and clickable
    const relArticle = new AnchorElement('a', { href: '/th/v3/article/123' }, ['News Title']);
    const absToday = new AnchorElement('a', { href: 'https://today.line.me/th/v3/tab/horoscope' }, ['Horoscope']);
    const liffLink = new AnchorElement('a', { href: 'https://liff.line.me/123456' }, ['LIFF']);
    const storeLink = new AnchorElement('a', { href: 'https://store.line.me/stickers' }, ['Stickers']);

    const envLine = loadScriptInSandbox(
      target.filePath,
      [relArticle, absToday, liffLink, storeLink],
      'https://today.line.me/th/v3/oa/linetodayth/digest/test'
    );
    envLine.runTick();

    for (const [label, link] of [['relative', relArticle], ['today.line.me', absToday], ['liff.line.me', liffLink], ['store.line.me', storeLink]]) {
      assert.equal(link.style.display, '', `${label} link must remain visible`);
      const ev = envLine.dispatchClick(link);
      assert.equal(ev.defaultPrevented, false, `${label} link click must not be prevented`);
    }

    // 2. Normal site keeps text-based LINE contact links visible and clickable
    const contactLinEe = new AnchorElement('a', { href: 'https://lin.ee/shop123' }, ['ติดต่อ LINE']);
    const contactLineMe = new AnchorElement('a', { href: 'https://line.me/R/ti/p/@shop' }, ['แอดไลน์']);
    const envShop = loadScriptInSandbox(
      target.filePath,
      [contactLinEe, contactLineMe],
      'https://shop.example/'
    );
    envShop.runTick();

    assert.equal(contactLinEe.style.display, '', 'text contact lin.ee link must stay visible');
    assert.equal(contactLineMe.style.display, '', 'text contact line.me/R/ti/p link must stay visible');
    assert.equal(envShop.dispatchClick(contactLinEe).defaultPrevented, false);
    assert.equal(envShop.dispatchClick(contactLineMe).defaultPrevented, false);

    // 3. Streaming site hides image-only and banner-wrapped LINE promo links and blocks promo popups
    const imgBannerLinEe = new AnchorElement('a', { href: 'https://lin.ee/promo' }, [new Element('img', { src: 'https://cdn.example/b.gif' })]);
    const watchBnnPromo = new Element('div', { class: 'watch-bnn' }, [
      new AnchorElement('a', { href: 'https://line.me/R/ti/p/@bet' }, ['Join']),
    ]);
    const envStream = loadScriptInSandbox(
      target.filePath,
      [imgBannerLinEe, watchBnnPromo],
      'https://stream.example/watch/1'
    );
    envStream.runTick();

    assert.equal(imgBannerLinEe.style.display, 'none', 'image-only lin.ee banner must be hidden');
    assert.equal(watchBnnPromo.style.display, 'none', '.watch-bnn line.me/R/ti/p promo must collapse');
    assert.equal(envStream.window.open('https://lin.ee/promo123'), null, 'lin.ee popup must be blocked');
    assert.equal(envStream.window.open('https://line.me/R/ti/p/@bet'), null, 'line.me/R/ti/p popup must be blocked');

    // 4. Same-origin internal link on a site matching a blocked host label stays visible
    const sameOriginLink = new AnchorElement('a', { href: 'https://dooball168.example/news/1' }, ['News']);
    const envSameOrigin = loadScriptInSandbox(
      target.filePath,
      [sameOriginLink],
      'https://dooball168.example/'
    );
    envSameOrigin.runTick();
    assert.equal(sameOriginLink.style.display, '', 'same-origin link must not be hidden');
  });

  test(`[${target.name}] transport seek controls with skip classes are never clicked and ancestor opacity is respected`, () => {
    // 1. Transport seek controls must never be clicked over 6 ticks
    const mainVideo = new Element('video', {
      src: 'blob:https://player.example/main-movie',
      duration: 8700,
      currentTime: 30,
      paused: false,
    });
    const backTh = new Element('button', {
      class: 'icon-btn skip has-tip',
      'aria-label': 'ย้อนกลับ 10 วินาที',
      onClick: () => { mainVideo.currentTime -= 10; },
    }, ['ย้อนกลับ 10 วินาที']);
    const fwdTh = new Element('button', {
      class: 'icon-btn skip has-tip',
      'aria-label': 'ไปข้างหน้า 10 วินาที',
      onClick: () => { mainVideo.currentTime += 10; },
    }, ['ไปข้างหน้า 10 วินาที']);
    const backEn = new Element('button', {
      class: 'icon-btn skip has-tip',
      'aria-label': 'Back 10 seconds',
    }, ['Back 10 seconds']);
    const fwdEn = new Element('button', {
      class: 'icon-btn skip has-tip',
      'aria-label': 'Forward 10 seconds',
    }, ['Forward 10 seconds']);
    const backZh = new Element('button', {
      class: 'icon-btn skip has-tip',
      'aria-label': '后退 10 秒',
    }, ['后退 10 秒']);
    const unlabeledSeek = new Element('button', { class: 'icon-btn skip' }, []);
    const btnSkipTh = new Element('button', {
      class: 'btn-skip',
      'aria-label': 'ย้อนกลับ 10 วินาที',
    }, []);
    const btnSkipEn = new Element('button', {
      class: 'btn-skip',
      'aria-label': 'Back 10 seconds',
    }, []);
    const onclickSeek = new Element('div', {
      class: 'skip-ctrl',
      onclick: 'skip(-10)',
    }, ['-10s']);

    const transportCenter = new Element('div', { class: 'transport-center' }, [
      backTh, fwdTh, backEn, fwdEn, backZh, unlabeledSeek, btnSkipTh, btnSkipEn, onclickSeek,
    ]);
    const transportRow = new Element('div', { class: 'transport-row' }, [transportCenter]);
    const bottomBar = new Element('div', { class: 'bottom-bar' }, [transportRow]);

    // Legitimate ad-skip controls must still be clicked
    const skipAdToken = new Element('button', { class: 'icon-btn skip-ad' }, []);
    const skipAriaAd = new Element('button', { class: 'icon-btn skip', 'aria-label': 'Skip Ad' }, []);
    const vastSkip = new Element('button', { class: 'icon-btn skip' }, []);
    const vastOverlay = new Element('div', { class: 'vast-overlay' }, [vastSkip]);
    const prerollSkip = new Element('button', { class: 'icon-btn skip' }, []);
    const prerollBox = new Element('div', { class: 'preroll-box' }, [prerollSkip]);
    const gateSkip = new Element('button', { class: 'btn tonal' }, ['ข้าม']);
    const gate = new Element('div', { class: 'gate' }, [gateSkip]);

    const env = loadScriptInSandbox(
      target.filePath,
      [mainVideo, bottomBar, skipAdToken, skipAriaAd, vastOverlay, prerollBox, gate],
      'https://player.example/embed?id=602&type=movie'
    );
    for (let i = 0; i < 6; i++) {
      env.runTick();
    }

    assert.equal(backTh.clickCount, 0, 'Thai back 10s seek button must not be clicked');
    assert.equal(fwdTh.clickCount, 0, 'Thai forward 10s seek button must not be clicked');
    assert.equal(backEn.clickCount, 0, 'English back 10s seek button must not be clicked');
    assert.equal(fwdEn.clickCount, 0, 'English forward 10s seek button must not be clicked');
    assert.equal(backZh.clickCount, 0, 'Chinese back 10s seek button must not be clicked');
    assert.equal(unlabeledSeek.clickCount, 0, 'unlabeled icon-btn.skip without ad context must not be clicked');
    assert.equal(btnSkipTh.clickCount, 0, '.btn-skip with Thai back 10s aria-label must not be clicked');
    assert.equal(btnSkipEn.clickCount, 0, '.btn-skip with English back 10s aria-label must not be clicked');
    assert.equal(onclickSeek.clickCount, 0, 'div[onclick="skip(-10)"] seek control must not be clicked');
    assert.equal(mainVideo.currentTime, 30, 'main video currentTime must remain unchanged');

    assert.ok(skipAdToken.clickCount >= 1, 'icon-only .skip-ad button must be clicked');
    assert.ok(skipAriaAd.clickCount >= 1, 'icon-only .skip button with Skip Ad aria-label must be clicked');
    assert.ok(vastSkip.clickCount >= 1, 'icon-only .skip button inside .vast-overlay must be clicked');
    assert.ok(prerollSkip.clickCount >= 1, 'icon-only .skip button inside .preroll-box must be clicked');
    assert.ok(gateSkip.clickCount >= 1, 'gate button with Thai ข้าม text must be clicked');

    // 2. Ancestor CSS opacity: 0 must hide descendant skip controls until opacity becomes visible
    const opacityVideo = new Element('video', {
      src: 'blob:https://player.example/main-movie-2',
      duration: 600,
    });
    const nestedSkip = new Element('button', { class: 'btn-skip' }, ['Skip Ad']);
    const idleHiddenBar = new Element('div', { class: 'bottom-bar idle-hidden' }, [nestedSkip]);
    const envOpacity = loadScriptInSandbox(
      target.filePath,
      [opacityVideo, idleHiddenBar],
      'https://player.example/embed?id=603&type=movie'
    );
    let barOpacity = '0';
    envOpacity.window.getComputedStyle = (el) => ({
      display: el.style.display || 'block',
      visibility: el.style.visibility || 'visible',
      opacity: el === idleHiddenBar ? barOpacity : (el.style.opacity || '1'),
    });

    envOpacity.runTick();
    assert.equal(nestedSkip.clickCount, 0, 'skip button inside ancestor with computed opacity: 0 must not be clicked');

    barOpacity = '1';
    envOpacity.runTick();
    assert.ok(nestedSkip.clickCount >= 1, 'skip button must be clicked once ancestor computed opacity becomes 1');
  });
}

test('exclude-utils normalizes hosts, builds match patterns, and toggles entries', () => {
  assert.equal(normalizeSiteEntry('  HTTPS://Today.Line.ME:443/th/v3/tab?x=1  '), 'today.line.me');
  assert.equal(normalizeSiteEntry('*.LINE.me/'), '*.line.me');
  assert.equal(normalizeSiteEntry('localhost:3000'), 'localhost');
  assert.equal(normalizeSiteEntry('127.0.0.1:8080/app'), '127.0.0.1');
  assert.equal(normalizeSiteEntry('chrome://extensions'), null);
  assert.equal(normalizeSiteEntry('about:blank'), null);
  assert.equal(normalizeSiteEntry('*'), null);
  assert.equal(normalizeSiteEntry('*.'), null);
  assert.equal(normalizeSiteEntry('bad host.com'), null);
  assert.equal(normalizeSiteEntry('*.127.0.0.1'), null);

  assert.equal(extractInspectableHost('https://today.line.me/th/v3/tab'), 'today.line.me');
  assert.equal(extractInspectableHost('http://localhost:5173/'), 'localhost');
  assert.equal(extractInspectableHost('chrome://extensions'), null);
  assert.equal(extractInspectableHost('edge://settings'), null);
  assert.equal(extractInspectableHost('file:///tmp/test.html'), null);

  assert.deepEqual(entryToMatchPatterns('today.line.me'), ['*://today.line.me/*']);
  assert.deepEqual(entryToMatchPatterns('*.line.me'), ['*://*.line.me/*']);
  assert.deepEqual(
    buildExcludeMatches(['https://Today.Line.ME/', 'today.line.me', '*.example.com', 'chrome://settings']),
    ['*://*.example.com/*', '*://today.line.me/*']
  );

  assert.equal(isHostExcluded('today.line.me', ['today.line.me']), 'today.line.me');
  assert.equal(isHostExcluded('news.example.com', ['*.example.com']), '*.example.com');
  assert.equal(isHostExcluded('example.com', ['*.example.com']), '*.example.com');
  assert.equal(isHostExcluded('other.com', ['*.example.com', 'today.line.me']), null);

  const added = addExcludedEntry([], 'https://today.line.me/news');
  assert.equal(added.ok, true);
  assert.equal(added.entry, 'today.line.me');
  assert.deepEqual(added.entries, ['today.line.me']);

  const dup = addExcludedEntry(added.entries, 'TODAY.LINE.ME');
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'duplicate');

  const invalid = addExcludedEntry(added.entries, 'chrome://extensions');
  assert.equal(invalid.ok, false);
  assert.equal(invalid.reason, 'invalid');

  assert.deepEqual(removeExcludedEntry(['today.line.me', '*.example.com'], 'today.line.me'), ['*.example.com']);
});

test('userscript built-in localStorage exclude skips hooks and supports Alt+Shift+E toggle', async () => {
  const code = fs.readFileSync(userscriptPath, 'utf8');
  const storageMap = new Map();
  const fakeStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => { storageMap.set(k, String(v)); },
    removeItem: (k) => { storageMap.delete(k); },
  };

  function runUserscriptWithStorage(initialChildren = []) {
    const htmlEl = new Element('html');
    const headEl = new Element('head');
    const bodyEl = new Element('body');
    htmlEl.appendChild(headEl);
    htmlEl.appendChild(bodyEl);
    initialChildren.forEach((child) => bodyEl.appendChild(child));

    const keyListeners = [];
    const doc = {
      readyState: 'complete',
      hidden: false,
      documentElement: htmlEl,
      head: headEl,
      body: bodyEl,
      createElement: (tag) => (String(tag).toLowerCase() === 'a' ? new AnchorElement('a') : new Element(tag)),
      getElementById: (id) => htmlEl.querySelector(`#${id}`),
      getElementsByTagName: (tag) => htmlEl.querySelectorAll(tag),
      querySelector: (sel) => htmlEl.querySelector(sel),
      querySelectorAll: (sel) => htmlEl.querySelectorAll(sel),
      addEventListener: (type, fn) => {
        if (type === 'keydown') keyListeners.push(fn);
      },
    };

    let reloads = 0;
    const origFetch = async () => new FakeResponse('REAL_FETCH', { status: 200 });
    const win = {
      document: doc,
      localStorage: fakeStorage,
      location: Object.assign(new URL('https://news.example.com/article/1'), { reload: () => { reloads += 1; } }),
      fetch: origFetch,
      Response: FakeResponse,
      Headers,
      URL,
      Event: class FakeEvent { constructor(type) { this.type = type; } },
      setInterval: () => 1,
      setTimeout: (fn) => { fn(); return 1; },
      clearTimeout: () => {},
      console: { log: () => {}, warn: () => {}, error: () => {} },
    };
    win.window = win;
    win.self = win;
    win.top = win;
    vm.runInNewContext(code, win, { filename: userscriptPath });
    return {
      win,
      doc,
      headEl,
      origFetch,
      getReloads: () => reloads,
      pressShortcut: () => {
        const ev = { altKey: true, shiftKey: true, ctrlKey: false, metaKey: false, code: 'KeyE', key: 'E', target: bodyEl, preventDefault() {} };
        keyListeners.forEach((fn) => fn(ev));
      },
    };
  }

  // First load (enabled): exposes API and marks excluded cleanly without reload
  const first = runUserscriptWithStorage();
  assert.ok(first.doc.getElementById('universal-ad-skipper-style'), 'style should be injected when enabled');
  assert.equal(first.win.__universalAdSkipper.isExcluded(), false);
  first.win.__universalAdSkipper.exclude(false);
  assert.equal(storageMap.get('__universalAdSkipperExcluded'), '1');
  assert.equal(first.doc.getElementById('universal-ad-skipper-style'), null, 'exclude() should remove injected style');

  // Reload while excluded: no style injected, fetch untouched, ad link untouched, API + shortcut still available
  const adLink = new AnchorElement('a', { href: 'https://ufabet.com/banner' }, ['Ad']);
  const second = runUserscriptWithStorage([adLink]);
  assert.equal(second.doc.getElementById('universal-ad-skipper-style'), null, 'excluded origin must skip style injection');
  assert.equal(second.win.fetch, second.origFetch, 'excluded origin must not wrap fetch');
  assert.equal(adLink.style.display, '', 'excluded origin must not hide links');
  assert.equal(second.win.__universalAdSkipper.isExcluded(), true);

  // Alt+Shift+E toggles exclusion off and triggers reload
  second.pressShortcut();
  assert.equal(storageMap.has('__universalAdSkipperExcluded'), false, 'Alt+Shift+E must re-enable excluded origin');
  assert.equal(second.getReloads(), 1, 'Alt+Shift+E must trigger page reload');
});

test('userscript targets unsafeWindow when distinct from sandbox window', async () => {
  const code = fs.readFileSync(userscriptPath, 'utf8');
  const htmlEl = new Element('html');
  const headEl = new Element('head');
  const bodyEl = new Element('body');
  htmlEl.appendChild(headEl);
  htmlEl.appendChild(bodyEl);
  const document = {
    readyState: 'complete',
    hidden: false,
    documentElement: htmlEl,
    head: headEl,
    body: bodyEl,
    createElement: (tag) => (String(tag).toLowerCase() === 'a' ? new AnchorElement('a') : new Element(tag)),
    getElementById: (id) => htmlEl.querySelector(`#${id}`),
    getElementsByTagName: (tag) => htmlEl.querySelectorAll(tag),
    querySelector: (sel) => htmlEl.querySelector(sel),
    querySelectorAll: (sel) => htmlEl.querySelectorAll(sel),
    addEventListener: () => {},
  };

  let receivedSetupCfg = null;
  const pageWindow = {
    location: new URL('https://stream.example/watch/1'),
    fetch: async () => new FakeResponse('REAL_FETCH', { status: 200 }),
    XMLHttpRequest: class FakePageXHR {},
    jwplayer: () => ({
      setup(cfg) { receivedSetupCfg = cfg; },
    }),
  };
  pageWindow.XMLHttpRequest.prototype.open = function () {};
  pageWindow.XMLHttpRequest.prototype.send = function () {};

  const sandboxWindow = {
    document,
    location: new URL('https://isolated.example/'),
    unsafeWindow: pageWindow,
    Response: FakeResponse,
    Headers,
    URL,
    Event: class FakeEvent { constructor(type) { this.type = type; } },
    setInterval: () => 1,
    setTimeout: () => 1,
    clearTimeout: () => {},
    console: { log: () => {}, warn: () => {}, error: () => {} },
  };
  sandboxWindow.window = sandboxWindow;
  sandboxWindow.self = sandboxWindow;
  sandboxWindow.top = sandboxWindow;

  vm.runInNewContext(code, sandboxWindow, { filename: userscriptPath });

  assert.equal(pageWindow.__universalAdSkipperLoaded, true, 'userscript must set guard on unsafeWindow');
  assert.equal(sandboxWindow.__universalAdSkipperLoaded, undefined, 'isolated window must stay untouched');

  pageWindow.jwplayer('box').setup({ advertising: { tag: 'https://ads.example/vast.xml' }, file: 'https://media.example/main.m3u8' });
  assert.equal('advertising' in receivedSetupCfg, false, 'unsafeWindow.jwplayer wrapper must strip advertising');

  const vastRes = await pageWindow.fetch('https://ads.example/vast.xml');
  assert.equal(await vastRes.text(), '<VAST version="3.0"></VAST>', 'unsafeWindow.fetch must intercept VAST XML');
});

test('packaging script writes valid zip header and accurate SHA-256 sums', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'universal-bypass-pkg-'));
  try {
    const result = packageArtifacts(tmpDir);
    assert.ok(fs.existsSync(result.zipPath));
    assert.ok(fs.existsSync(result.outUserscriptPath));
    assert.ok(fs.existsSync(result.sumsPath));

    const zipBuf = fs.readFileSync(result.zipPath);
    assert.equal(zipBuf.readUInt32LE(0), 0x04034b50, 'zip must start with PK\\x03\\x04');
    assert.ok(result.files.includes('manifest.json'), 'manifest.json must be at zip root');
    assert.ok(result.files.every((f) => !f.includes('\\')), 'zip entries must use POSIX / separators');

    const lines = fs.readFileSync(result.sumsPath, 'utf8').trim().split('\n');
    assert.equal(lines.length, 2);
    for (const line of lines) {
      const [hash, fileName] = line.split('  ');
      const data = fs.readFileSync(path.join(tmpDir, fileName));
      const actualHash = crypto.createHash('sha256').update(data).digest('hex');
      assert.equal(hash, actualHash, `checksum mismatch for ${fileName}`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('interactive install wizard site assets and semantic structure', () => {
  const manifest = JSON.parse(fs.readFileSync(extensionManifestPath, 'utf8'));
  const siteDir = path.join(rootDir, 'site');
  for (const name of ['index.html', 'styles.css', 'app.js', 'logo.png', 'favicon.png', 'release.json']) {
    assert.ok(fs.existsSync(path.join(siteDir, name)), `missing site/${name}`);
  }

  const releaseJson = JSON.parse(fs.readFileSync(path.join(siteDir, 'release.json'), 'utf8'));
  assert.equal(releaseJson.tag, `v${manifest.version}`);
  assert.equal(releaseJson.zipName, `universal-bypass-extension-v${manifest.version}.zip`);
  assert.match(releaseJson.zipUrl, new RegExp(`/releases/download/v${manifest.version.replace(/\./g, '\\.')}/`));

  const html = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(siteDir, 'app.js'), 'utf8');

  assert.match(html, /<html lang="th" data-theme="dark">/);
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<header\b/);
  assert.match(html, /<nav\b/);
  assert.match(html, /<main\b/);
  assert.match(html, /<footer\b/);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, 'site/index.html must have exactly one <h1>');
  assert.match(html, /fetchpriority="high"/);
  assert.ok(!html.includes('—'), 'site/index.html must not contain em dash');
  assert.ok(!js.includes('—'), 'site/app.js must not contain em dash');
  assert.ok(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1/i.test(html), 'viewport must allow zooming');
  assert.ok(!html.includes('SHA256SUMS.txt'), 'site/index.html must not mention SHA256SUMS.txt');
  assert.ok(!js.includes('SHA256SUMS.txt'), 'site/app.js must not mention SHA256SUMS.txt');
  assert.ok(html.includes(`v${manifest.version}`), 'site/index.html should display current version');
  assert.ok(html.includes('id="exclude-guide"'), 'site/index.html must include #exclude-guide section');
  assert.ok(js.includes('excludeCards') && js.includes('Alt + Shift + E'), 'site/app.js must include bilingual exclude guides');
  for (const plat of ['chrome', 'edge', 'firefox', 'android', 'ios']) {
    assert.ok(html.includes(`data-platform="${plat}"`), `missing platform button ${plat}`);
  }
  for (const iosTab of ['ios-stay', 'ios-userscripts', 'ios-tampermonkey']) {
    assert.ok(html.includes(`data-method="${iosTab}"`), `missing iOS tab ${iosTab}`);
  }
  for (const storeUrl of [
    'addons.mozilla.org/en-US/firefox/addon/tampermonkey/',
    'com.jqssun.titanium',
    'com.microsoft.emmx.canary',
    'org.mozilla.firefox',
    'net.quetta.browser',
    'apps.apple.com/app/id1591620171',
    'apps.apple.com/app/id1463298887',
    'apps.apple.com/app/id6738342400',
  ]) {
    assert.ok(js.includes(storeUrl), `site/app.js missing store link ${storeUrl}`);
  }
});

test('release notes parser, classifier, and RELEASE_NOTES.md entries', () => {
  const manifest = JSON.parse(fs.readFileSync(extensionManifestPath, 'utf8'));
  const releaseNotes = fs.readFileSync(path.join(rootDir, 'RELEASE_NOTES.md'), 'utf8');

  for (const tag of ['v1.7.0', 'v1.7.1', 'v1.7.2', 'v1.8.0', `v${manifest.version}`]) {
    const items = extractHighlights(releaseNotes, tag);
    assert.ok(items.length > 0, `expected RELEASE_NOTES.md highlights for ${tag}`);
  }
  assert.deepEqual(extractHighlights(releaseNotes, 'v99.99.99'), []);
  assert.throws(() => buildReleaseBody({ tag: 'v99.99.99', highlights: [] }));

  const sampleCommits = [
    { sha: '1111111aaaaaaa', subject: 'Merge branch \'dev\' into main' },
    { sha: '2222222bbbbbbb', subject: 'feat(engine): add new player rule' },
    { sha: '3333333ccccccc', subject: 'fix(engine): avoid clicking seek button' },
    { sha: '4444444ddddddd', subject: 'docs: update install steps' },
  ];
  const classified = classifyCommits(sampleCommits, 'engasnm111/universal-bypass');
  assert.equal(classified.features.length, 1);
  assert.equal(classified.fixes.length, 1);
  assert.equal(classified.other.length, 1);

  const body = buildReleaseBody({
    tag: 'v1.8.0',
    previousTag: 'v1.7.2',
    repository: 'engasnm111/universal-bypass',
    commit: '2222222bbbbbbb',
    highlights: ['**New player rule.** Handles pre-roll countdowns cleanly.'],
    commits: [sampleCommits[1], sampleCommits[3]],
  });
  assert.match(body, /^## Highlights\n/m);
  assert.match(body, /^## Features\n/m);
  assert.ok(!body.includes('## Bug Fixes'), 'empty Bug Fixes section must be omitted');
  assert.match(body, /^## Other Changes\n/m);
  assert.match(body, /Published from commit `2222222bbbbbbb`\./);
  assert.match(body, /\*\*Full Changelog\*\*: https:\/\/github\.com\/engasnm111\/universal-bypass\/compare\/v1\.7\.2\.\.\.v1\.8\.0/);
});
