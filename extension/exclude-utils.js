export const STORAGE_KEY_EXCLUDED = 'excludedSites';
export const STORAGE_KEY_ENABLED = 'globalEnabled';
export const STORAGE_KEY_LANG = 'uiLang';

const INTERNAL_SCHEME_RE = /^(?:chrome|edge|brave|opera|about|moz-extension|chrome-extension|view-source|devtools|data|file|javascript|blob):/i;
const HOST_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;

export function normalizeSiteEntry(raw) {
  if (typeof raw !== 'string') return null;
  let value = raw.trim().toLowerCase();
  if (!value) return null;
  if (INTERNAL_SCHEME_RE.test(value)) return null;

  // Strip protocol prefix when users paste a full URL
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  // Drop path, query, hash, and userinfo
  value = value.split(/[/?#]/)[0];
  const atIdx = value.lastIndexOf('@');
  if (atIdx !== -1) value = value.slice(atIdx + 1);
  // Strip optional port (e.g., localhost:3000)
  value = value.replace(/:\d+$/, '');
  // Trim trailing dot on FQDNs
  value = value.replace(/\.$/, '');

  if (!value || /\s/.test(value)) return null;
  if (value === '*' || value === '*.*') return null;

  let isWildcard = false;
  let host = value;
  if (value.startsWith('*.')) {
    isWildcard = true;
    host = value.slice(2);
  }
  if (!host || host.includes('*') || host.startsWith('.') || host.endsWith('.') || host.includes('..')) {
    return null;
  }

  if (IPV4_RE.test(host)) {
    if (isWildcard) return null;
    const parts = host.split('.').map(Number);
    if (parts.some((n) => n < 0 || n > 255)) return null;
    return host;
  }

  const labels = host.split('.');
  if (labels.some((label) => !HOST_LABEL_RE.test(label))) return null;
  if (labels.length === 1 && (isWildcard || host !== 'localhost')) return null;

  return isWildcard ? `*.${host}` : host;
}

export function extractInspectableHost(url) {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    return host || null;
  } catch {
    return null;
  }
}

export function entryToMatchPatterns(entry) {
  const normalized = normalizeSiteEntry(entry);
  if (!normalized) return [];
  return [`*://${normalized}/*`];
}

export function normalizeSiteList(entries) {
  if (!Array.isArray(entries)) return [];
  const seen = new Set();
  for (const raw of entries) {
    const normalized = normalizeSiteEntry(raw);
    if (normalized) seen.add(normalized);
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}

export function buildExcludeMatches(entries) {
  const normalized = normalizeSiteList(entries);
  const patterns = [];
  for (const entry of normalized) {
    patterns.push(...entryToMatchPatterns(entry));
  }
  return patterns;
}

export function isHostExcluded(hostname, entries) {
  const normalizedHost = normalizeSiteEntry(hostname);
  if (!normalizedHost || normalizedHost.startsWith('*.')) return null;
  const list = normalizeSiteList(entries);

  for (const entry of list) {
    if (entry === normalizedHost) return entry;
  }
  for (const entry of list) {
    if (!entry.startsWith('*.')) continue;
    const base = entry.slice(2);
    if (normalizedHost === base || normalizedHost.endsWith(`.${base}`)) {
      return entry;
    }
  }
  return null;
}

export function addExcludedEntry(entries, raw) {
  const entry = normalizeSiteEntry(raw);
  const current = normalizeSiteList(entries);
  if (!entry) {
    return { ok: false, entry: null, entries: current, reason: 'invalid' };
  }
  if (current.includes(entry)) {
    return { ok: false, entry, entries: current, reason: 'duplicate' };
  }
  const next = normalizeSiteList([...current, entry]);
  return { ok: true, entry, entries: next, reason: 'added' };
}

export function removeExcludedEntry(entries, target) {
  const normalizedTarget = normalizeSiteEntry(target);
  const current = normalizeSiteList(entries);
  if (!normalizedTarget) return current;
  return current.filter((item) => item !== normalizedTarget);
}
