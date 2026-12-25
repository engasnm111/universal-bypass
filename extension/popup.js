import {
  STORAGE_KEY_LANG,
  addExcludedEntry,
  extractInspectableHost,
  isHostExcluded,
  removeExcludedEntry,
} from './exclude-utils.js';

const I18N = {
  th: {
    htmlLang: 'th',
    langToggleAria: 'Switch language to English',
    globalLabel: 'การทำงานทั้งระบบ',
    globalOn: 'เปิดใช้งานอยู่',
    globalOff: 'หยุดชั่วคราวทุกเว็บไซต์',
    siteKicker: 'เว็บไซต์ปัจจุบัน',
    unsupportedHost: 'หน้านี้ไม่รองรับการยกเว้น',
    unsupportedNote: 'เปิดหน้าเว็บ http หรือ https เพื่อยกเว้นเฉพาะเว็บ',
    statusActive: 'ทำงานอยู่',
    statusExcluded: 'ยกเว้นอยู่',
    statusPaused: 'ปิดทั้งระบบ',
    excludeBtn: 'ยกเว้นเว็บไซต์นี้',
    reEnableBtn: 'เปิดใช้งานเว็บนี้อีกครั้ง',
    matchedRuleNote: (rule) => `ตรงกับกฎยกเว้น: ${rule}`,
    excludeHeading: 'รายการเว็บที่ยกเว้น',
    clearAll: 'ล้างทั้งหมด',
    inputPlaceholder: 'example.com หรือ *.example.com',
    addBtn: 'เพิ่ม',
    emptyText: 'ยังไม่มีเว็บที่ถูกยกเว้น',
    invalidError: 'กรุณาใส่โดเมนที่ถูกต้อง เช่น example.com หรือ *.example.com',
    duplicateError: 'โดเมนนี้อยู่ในรายการยกเว้นแล้ว',
    removeAria: (entry) => `ลบ ${entry}`,
    guideLink: 'วิธียกเว้นเว็บ',
    issueLink: 'แจ้งปัญหา',
  },
  en: {
    htmlLang: 'en',
    langToggleAria: 'เปลี่ยนภาษาเป็นภาษาไทย',
    globalLabel: 'Global protection',
    globalOn: 'Enabled across sites',
    globalOff: 'Paused on all websites',
    siteKicker: 'Current website',
    unsupportedHost: 'Unavailable on this page',
    unsupportedNote: 'Open an http or https page to exclude a site.',
    statusActive: 'Active',
    statusExcluded: 'Excluded',
    statusPaused: 'Paused',
    excludeBtn: 'Exclude this site',
    reEnableBtn: 'Re-enable on this site',
    matchedRuleNote: (rule) => `Matched exclude rule: ${rule}`,
    excludeHeading: 'Excluded sites',
    clearAll: 'Clear all',
    inputPlaceholder: 'example.com or *.example.com',
    addBtn: 'Add',
    emptyText: 'No excluded sites yet',
    invalidError: 'Enter a valid host such as example.com or *.example.com',
    duplicateError: 'This host is already excluded',
    removeAria: (entry) => `Remove ${entry}`,
    guideLink: 'Exclude guide',
    issueLink: 'Report issue',
  },
};

const state = {
  lang: 'th',
  globalEnabled: true,
  excludedSites: [],
  activeTabId: null,
  activeHost: null,
  errorKey: '',
  busy: false,
};

function el(id) {
  return document.getElementById(id);
}

async function persistState(nextPartial, shouldReloadTab) {
  if (state.busy) return;
  state.busy = true;
  render();
  try {
    const res = await chrome.runtime.sendMessage({
      type: 'SET_STATE',
      globalEnabled: nextPartial.globalEnabled ?? state.globalEnabled,
      excludedSites: nextPartial.excludedSites ?? state.excludedSites,
    });
    if (res && res.ok) {
      state.globalEnabled = res.globalEnabled;
      state.excludedSites = res.excludedSites;
      state.errorKey = '';
      if (shouldReloadTab && state.activeTabId !== null && state.activeHost) {
        await chrome.tabs.reload(state.activeTabId);
      }
    }
  } finally {
    state.busy = false;
    render();
  }
}

function render() {
  const t = I18N[state.lang];
  document.documentElement.lang = t.htmlLang;

  el('lang-toggle').textContent = state.lang === 'th' ? 'TH / EN' : 'EN / ไทย';
  el('lang-toggle').setAttribute('aria-label', t.langToggleAria);

  el('global-label').textContent = t.globalLabel;
  el('global-status').textContent = state.globalEnabled ? t.globalOn : t.globalOff;
  const globalSwitch = el('global-toggle');
  globalSwitch.setAttribute('aria-checked', String(state.globalEnabled));
  globalSwitch.disabled = state.busy;

  el('site-kicker').textContent = t.siteKicker;
  const siteHost = el('site-host');
  const siteBadge = el('site-badge');
  const siteNote = el('site-note');
  const toggleSiteBtn = el('toggle-site-btn');

  siteBadge.classList.remove('is-excluded', 'is-paused');
  toggleSiteBtn.classList.remove('is-re-enable');

  if (!state.activeHost) {
    siteHost.textContent = t.unsupportedHost;
    siteBadge.textContent = t.statusPaused;
    siteBadge.classList.add('is-paused');
    siteNote.hidden = false;
    siteNote.textContent = t.unsupportedNote;
    toggleSiteBtn.textContent = t.excludeBtn;
    toggleSiteBtn.disabled = true;
  } else {
    siteHost.textContent = state.activeHost;
    const matchedRule = isHostExcluded(state.activeHost, state.excludedSites);
    if (!state.globalEnabled) {
      siteBadge.textContent = t.statusPaused;
      siteBadge.classList.add('is-paused');
    } else if (matchedRule) {
      siteBadge.textContent = t.statusExcluded;
      siteBadge.classList.add('is-excluded');
    } else {
      siteBadge.textContent = t.statusActive;
    }

    if (matchedRule) {
      siteNote.hidden = false;
      siteNote.textContent = t.matchedRuleNote(matchedRule);
      toggleSiteBtn.textContent = t.reEnableBtn;
      toggleSiteBtn.classList.add('is-re-enable');
    } else {
      siteNote.hidden = true;
      siteNote.textContent = '';
      toggleSiteBtn.textContent = t.excludeBtn;
    }
    toggleSiteBtn.disabled = state.busy;
  }

  el('exclude-heading').textContent = t.excludeHeading;
  const clearBtn = el('clear-all-btn');
  clearBtn.textContent = t.clearAll;
  clearBtn.hidden = state.excludedSites.length === 0;
  clearBtn.disabled = state.busy;

  const input = el('host-input');
  input.placeholder = t.inputPlaceholder;
  el('add-btn').textContent = t.addBtn;
  el('add-btn').disabled = state.busy;

  const errorEl = el('input-error');
  if (state.errorKey) {
    errorEl.hidden = false;
    errorEl.textContent = state.errorKey === 'duplicate' ? t.duplicateError : t.invalidError;
  } else {
    errorEl.hidden = true;
    errorEl.textContent = '';
  }

  const listEl = el('exclude-list');
  listEl.innerHTML = '';
  for (const entry of state.excludedSites) {
    const li = document.createElement('li');
    li.className = 'exclude-item';

    const span = document.createElement('span');
    span.className = 'exclude-host';
    span.textContent = entry;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'remove-btn';
    removeBtn.textContent = '×';
    removeBtn.setAttribute('aria-label', t.removeAria(entry));
    removeBtn.disabled = state.busy;
    removeBtn.addEventListener('click', () => {
      const affectsActive = Boolean(state.activeHost && isHostExcluded(state.activeHost, [entry]));
      const nextList = removeExcludedEntry(state.excludedSites, entry);
      persistState({ excludedSites: nextList }, affectsActive);
    });

    li.appendChild(span);
    li.appendChild(removeBtn);
    listEl.appendChild(li);
  }
  el('empty-text').textContent = t.emptyText;
  el('empty-text').hidden = state.excludedSites.length > 0;

  el('guide-link').textContent = t.guideLink;
  el('issue-link').textContent = t.issueLink;
}

async function init() {
  const manifest = chrome.runtime.getManifest();
  el('ext-version').textContent = `v${manifest.version}`;

  const [storedLang, res, tabs] = await Promise.all([
    chrome.storage.local.get({ [STORAGE_KEY_LANG]: 'th' }),
    chrome.runtime.sendMessage({ type: 'GET_STATE' }),
    chrome.tabs.query({ active: true, currentWindow: true }),
  ]);

  if (storedLang && (storedLang[STORAGE_KEY_LANG] === 'th' || storedLang[STORAGE_KEY_LANG] === 'en')) {
    state.lang = storedLang[STORAGE_KEY_LANG];
  }
  if (res && res.ok) {
    state.globalEnabled = res.globalEnabled;
    state.excludedSites = res.excludedSites;
  }
  if (Array.isArray(tabs) && tabs[0]) {
    state.activeTabId = typeof tabs[0].id === 'number' ? tabs[0].id : null;
    state.activeHost = extractInspectableHost(tabs[0].url);
  }

  el('lang-toggle').addEventListener('click', async () => {
    state.lang = state.lang === 'th' ? 'en' : 'th';
    await chrome.storage.local.set({ [STORAGE_KEY_LANG]: state.lang });
    render();
  });

  el('global-toggle').addEventListener('click', () => {
    persistState({ globalEnabled: !state.globalEnabled }, true);
  });

  el('toggle-site-btn').addEventListener('click', () => {
    if (!state.activeHost) return;
    const matched = isHostExcluded(state.activeHost, state.excludedSites);
    if (matched) {
      const nextList = removeExcludedEntry(state.excludedSites, matched);
      persistState({ excludedSites: nextList }, true);
      return;
    }
    const result = addExcludedEntry(state.excludedSites, state.activeHost);
    if (result.ok) {
      persistState({ excludedSites: result.entries }, true);
    }
  });

  el('add-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = el('host-input');
    const result = addExcludedEntry(state.excludedSites, input.value);
    if (!result.ok) {
      state.errorKey = result.reason;
      render();
      return;
    }
    input.value = '';
    const affectsActive = Boolean(state.activeHost && isHostExcluded(state.activeHost, [result.entry]));
    persistState({ excludedSites: result.entries }, affectsActive);
  });

  el('host-input').addEventListener('input', () => {
    if (state.errorKey) {
      state.errorKey = '';
      render();
    }
  });

  el('clear-all-btn').addEventListener('click', () => {
    const affectsActive = Boolean(state.activeHost && isHostExcluded(state.activeHost, state.excludedSites));
    persistState({ excludedSites: [] }, affectsActive);
  });

  render();
}

init();
