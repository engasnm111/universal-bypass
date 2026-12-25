import {
  STORAGE_KEY_EXCLUDED,
  STORAGE_KEY_ENABLED,
  buildExcludeMatches,
  extractInspectableHost,
  isHostExcluded,
  normalizeSiteList,
} from './exclude-utils.js';

const STYLE_SCRIPT_ID = 'ub-styles';
const CONTENT_SCRIPT_ID = 'ub-content';

let _syncChain = Promise.resolve();

function queueSync(fn) {
  const next = _syncChain.then(fn, fn);
  _syncChain = next.catch(() => {});
  return next;
}

async function readState() {
  const stored = await chrome.storage.local.get({
    [STORAGE_KEY_ENABLED]: true,
    [STORAGE_KEY_EXCLUDED]: [],
  });
  return {
    globalEnabled: stored[STORAGE_KEY_ENABLED] !== false,
    excludedSites: normalizeSiteList(stored[STORAGE_KEY_EXCLUDED]),
  };
}

async function registerScriptsWithFallback(scripts) {
  try {
    await chrome.scripting.registerContentScripts(scripts);
  } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    if (!/matchOriginAsFallback/i.test(msg)) throw err;
    const stripped = scripts.map((item) => {
      const copy = { ...item };
      delete copy.matchOriginAsFallback;
      return copy;
    });
    await chrome.scripting.registerContentScripts(stripped);
  }
}

async function setBadge(tabId, text, bgColor) {
  const details = tabId !== undefined ? { tabId, text } : { text };
  await chrome.action.setBadgeText(details);
  if (bgColor) {
    const bgDetails = tabId !== undefined ? { tabId, color: bgColor } : { color: bgColor };
    await chrome.action.setBadgeBackgroundColor(bgDetails);
  }
  if (typeof chrome.action.setBadgeTextColor === 'function') {
    const fgDetails = tabId !== undefined ? { tabId, color: '#FFFFFF' } : { color: '#FFFFFF' };
    await chrome.action.setBadgeTextColor(fgDetails);
  }
}

async function updateBadgeForTab(tabId, url, stateOverride) {
  if (typeof tabId !== 'number' || tabId < 0) return;
  try {
    const state = stateOverride || await readState();
    if (!state.globalEnabled) {
      await setBadge(tabId, 'OFF', '#64748B');
      return;
    }
    const host = extractInspectableHost(url);
    if (host && isHostExcluded(host, state.excludedSites)) {
      await setBadge(tabId, 'OFF', '#D97706');
      return;
    }
    await setBadge(tabId, '');
  } catch {
    // Ignore transient tab-closed errors
  }
}

async function refreshAllTabBadges(state) {
  try {
    if (!state.globalEnabled) {
      await setBadge(undefined, 'OFF', '#64748B');
    } else {
      await setBadge(undefined, '');
    }
    const tabs = await chrome.tabs.query({});
    await Promise.all(tabs.map((tab) => updateBadgeForTab(tab.id, tab.url, state)));
  } catch {
    // Ignore query failures in restricted contexts
  }
}

async function syncContentScripts(stateOverride) {
  const state = stateOverride || await readState();

  try {
    await chrome.scripting.unregisterContentScripts({
      ids: [STYLE_SCRIPT_ID, CONTENT_SCRIPT_ID],
    });
  } catch {
    // Scripts may not be registered yet
  }

  if (state.globalEnabled) {
    const excludeMatches = buildExcludeMatches(state.excludedSites);
    const shared = {
      matches: ['<all_urls>'],
      allFrames: true,
      runAt: 'document_start',
      matchOriginAsFallback: true,
      persistAcrossSessions: true,
    };
    if (excludeMatches.length > 0) {
      shared.excludeMatches = excludeMatches;
    }

    await registerScriptsWithFallback([
      {
        id: STYLE_SCRIPT_ID,
        css: ['styles.css'],
        ...shared,
      },
      {
        id: CONTENT_SCRIPT_ID,
        js: ['content.js'],
        world: 'MAIN',
        ...shared,
      },
    ]);
  }

  await refreshAllTabBadges(state);
  return state;
}

async function ensureRegisteredOnWake() {
  const state = await readState();
  if (!state.globalEnabled) {
    await refreshAllTabBadges(state);
    return;
  }
  try {
    const registered = await chrome.scripting.getRegisteredContentScripts({
      ids: [STYLE_SCRIPT_ID, CONTENT_SCRIPT_ID],
    });
    if (!Array.isArray(registered) || registered.length < 2) {
      await syncContentScripts(state);
    } else {
      await refreshAllTabBadges(state);
    }
  } catch {
    await syncContentScripts(state);
  }
}

chrome.runtime.onInstalled.addListener(() => {
  queueSync(() => syncContentScripts());
});

chrome.runtime.onStartup.addListener(() => {
  queueSync(() => syncContentScripts());
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  chrome.tabs.get(tabId).then((tab) => updateBadgeForTab(tab.id, tab.url)).catch(() => {});
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url || changeInfo.status === 'loading') {
    updateBadgeForTab(tabId, changeInfo.url || (tab && tab.url));
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') return false;

  if (msg.type === 'GET_STATE') {
    readState()
      .then((state) => sendResponse({ ok: true, ...state }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (msg.type === 'SET_STATE') {
    queueSync(async () => {
      const current = await readState();
      const nextState = {
        globalEnabled: typeof msg.globalEnabled === 'boolean' ? msg.globalEnabled : current.globalEnabled,
        excludedSites: Array.isArray(msg.excludedSites) ? normalizeSiteList(msg.excludedSites) : current.excludedSites,
      };
      await chrome.storage.local.set({
        [STORAGE_KEY_ENABLED]: nextState.globalEnabled,
        [STORAGE_KEY_EXCLUDED]: nextState.excludedSites,
      });
      await syncContentScripts(nextState);
      return nextState;
    })
      .then((state) => sendResponse({ ok: true, ...state }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  return false;
});

queueSync(() => ensureRegisteredOnWake());
