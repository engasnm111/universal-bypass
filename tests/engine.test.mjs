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

  const document = {
    readyState: 'complete',
    documentElement: htmlEl,
    head: headEl,
    body: bodyEl,
    createElement: (tag) => new Element(tag),
    getElementById: (id) => htmlEl.querySelector(`#${id}`),
    querySelector: (sel) => htmlEl.querySelector(sel),
    querySelectorAll: (sel) => htmlEl.querySelectorAll(sel),
    addEventListener: () => {},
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

  return {
    window: windowObj,
    document,
    body: bodyEl,
    head: headEl,
    networkCalls,
    openedPopups,
    runTick,
    flushTimeouts,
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
  assert.ok(userscript.trimEnd().endsWith('})();'));

  const logoPath = path.join(rootDir, 'assets', 'logo.png');
  assert.ok(fs.existsSync(logoPath), 'missing assets/logo.png');
  const logoHeader = fs.readFileSync(logoPath).subarray(0, 4);
  assert.deepEqual(Array.from(logoHeader), [0x89, 0x50, 0x4e, 0x47], 'assets/logo.png must be a PNG');

  for (const iconPath of Object.values(manifest.icons)) {
    assert.ok(fs.existsSync(path.join(rootDir, 'extension', iconPath)), `missing icon ${iconPath}`);
  }
  for (const cs of manifest.content_scripts) {
    for (const f of [...(cs.css || []), ...(cs.js || [])]) {
      assert.ok(fs.existsSync(path.join(rootDir, 'extension', f)), `missing content script asset ${f}`);
    }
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
}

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
});

test('release notes parser, classifier, and RELEASE_NOTES.md entries', () => {
  const manifest = JSON.parse(fs.readFileSync(extensionManifestPath, 'utf8'));
  const releaseNotes = fs.readFileSync(path.join(rootDir, 'RELEASE_NOTES.md'), 'utf8');

  for (const tag of ['v1.7.0', 'v1.7.1', `v${manifest.version}`]) {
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
