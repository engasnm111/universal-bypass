import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const releaseNotesPath = path.join(rootDir, 'RELEASE_NOTES.md');
const manifestPath = path.join(rootDir, 'extension', 'manifest.json');
const DEFAULT_REPOSITORY = 'engasnm111/universal-bypass';

function normalizeLf(text) {
  return text.replace(/\r\n/g, '\n');
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractHighlights(markdown, tag) {
  if (!markdown || !tag) return [];
  const lines = normalizeLf(markdown).split('\n');
  const headingRe = new RegExp(`^###\\s+What's\\s+new\\s+in\\s+${escapeRegExp(tag)}\\s*$`);
  const startIndex = lines.findIndex((line) => headingRe.test(line));
  if (startIndex === -1) return [];

  const bullets = [];
  let current = null;

  for (let i = startIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^#{1,6}\s+/.test(line)) break;
    const trimmed = line.trim();
    if (!trimmed) {
      if (current !== null) {
        bullets.push(current);
        current = null;
      }
      continue;
    }
    const bulletMatch = line.match(/^\s*[-*]\s+(.+)$/);
    if (bulletMatch) {
      if (current !== null) bullets.push(current);
      current = bulletMatch[1].trim();
    } else if (current !== null) {
      current += ` ${trimmed}`;
    }
  }
  if (current !== null) bullets.push(current);
  return bullets;
}

export function classifyCommits(commits, repository = DEFAULT_REPOSITORY) {
  const features = [];
  const fixes = [];
  const other = [];

  for (const entry of commits) {
    const sha = (entry.sha || '').trim();
    const subject = (entry.subject || '').trim();
    if (!subject || /^Merge\b/i.test(subject)) continue;

    const shortSha = sha.slice(0, 7);
    const bullet = sha
      ? `- ${subject} ([\`${shortSha}\`](https://github.com/${repository}/commit/${sha}))`
      : `- ${subject}`;

    if (/^feat(\([^)]+\))?!?:/i.test(subject)) {
      features.push(bullet);
    } else if (/^fix(\([^)]+\))?!?:/i.test(subject)) {
      fixes.push(bullet);
    } else {
      other.push(bullet);
    }
  }

  return { features, fixes, other };
}

export function buildReleaseBody({ tag, previousTag, repository = DEFAULT_REPOSITORY, commit, highlights, commits = [] }) {
  if (!tag) throw new Error('Missing release tag.');
  if (!Array.isArray(highlights) || highlights.length === 0) {
    throw new Error(`RELEASE_NOTES.md needs a non-empty "### What's new in ${tag}" section before publishing.`);
  }

  const { features, fixes, other } = classifyCommits(commits, repository);
  const sections = [];

  sections.push(['## Highlights', '', ...highlights.map((item) => `- ${item}`)].join('\n'));

  if (features.length > 0) {
    sections.push(['## Features', '', ...features].join('\n'));
  }

  if (fixes.length > 0) {
    sections.push(['## Bug Fixes', '', ...fixes].join('\n'));
  }

  const otherLines = [];
  if (commit) {
    otherLines.push(`- Published from commit \`${commit}\`.`);
  }
  otherLines.push(
    `- Release artifacts include \`universal-bypass-extension-${tag}.zip\`, \`video-ad-skipper.user.js\`, and \`SHA256SUMS.txt\`.`
  );
  otherLines.push(...other);

  if (otherLines.length > 0) {
    sections.push(['## Other Changes', '', ...otherLines].join('\n'));
  }

  if (previousTag) {
    sections.push(`**Full Changelog**: https://github.com/${repository}/compare/${previousTag}...${tag}`);
  }

  return `${sections.join('\n\n')}\n`;
}

function runGit(args) {
  return execFileSync('git', args, { cwd: rootDir, encoding: 'utf8' }).trim();
}

function runGh(args) {
  return execFileSync('gh', args, { cwd: rootDir, encoding: 'utf8' }).trim();
}

function parseArgs(argv) {
  const opts = {
    check: false,
    backfill: false,
    apply: false,
    tag: null,
    prev: null,
    commit: null,
    repository: process.env.GITHUB_REPOSITORY || DEFAULT_REPOSITORY,
    output: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check') opts.check = true;
    else if (arg === '--backfill') opts.backfill = true;
    else if (arg === '--apply') opts.apply = true;
    else if (arg === '--tag') opts.tag = argv[++i];
    else if (arg === '--prev') opts.prev = argv[++i];
    else if (arg === '--commit') opts.commit = argv[++i];
    else if (arg === '--repository') opts.repository = argv[++i];
    else if (arg === '--output') opts.output = argv[++i];
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

function listTagsNewestFirst() {
  const raw = runGit(['tag', '--sort=-version:refname']);
  return raw ? raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];
}

function findPreviousTag(tag) {
  const tags = listTagsNewestFirst();
  const idx = tags.indexOf(tag);
  if (idx === -1) return tags[0] || null;
  return tags[idx + 1] || null;
}

function readCommits(tag, previousTag) {
  const rangeArgs = previousTag
    ? ['log', '--no-merges', '--format=%H%x1f%s', `${previousTag}..${tag}`]
    : ['log', '--no-merges', '-n', '10', '--format=%H%x1f%s', tag];
  let raw = '';
  try {
    raw = runGit(rangeArgs);
  } catch (e) {
    return [];
  }
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [sha, ...rest] = line.split('\x1f');
      return { sha, subject: rest.join('\x1f') };
    });
}

function resolveCommitSha(tag, explicitCommit) {
  if (explicitCommit) return explicitCommit;
  try {
    return runGit(['rev-list', '-n', '1', tag]);
  } catch (e) {
    return null;
  }
}

function generateBodyForTag(markdown, tag, opts) {
  const previousTag = opts.prev ?? findPreviousTag(tag);
  const highlights = extractHighlights(markdown, tag);
  const commits = readCommits(tag, previousTag);
  const commit = resolveCommitSha(tag, opts.commit);
  return buildReleaseBody({
    tag,
    previousTag,
    repository: opts.repository,
    commit,
    highlights,
    commits,
  });
}

function runCheck() {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const expectedTag = `v${manifest.version}`;
  if (!fs.existsSync(releaseNotesPath)) {
    console.error(`Missing RELEASE_NOTES.md. Add "### What's new in ${expectedTag}" before releasing.`);
    process.exit(1);
  }
  const markdown = fs.readFileSync(releaseNotesPath, 'utf8');
  const highlights = extractHighlights(markdown, expectedTag);
  if (highlights.length === 0) {
    console.error(`RELEASE_NOTES.md is missing a non-empty "### What's new in ${expectedTag}" section.`);
    process.exit(1);
  }
  console.log(`Release notes OK for ${expectedTag} (${highlights.length} highlight(s)).`);
}

function runBackfill(opts) {
  const markdown = fs.readFileSync(releaseNotesPath, 'utf8');
  const releases = JSON.parse(runGh(['release', 'list', '--repo', opts.repository, '--json', 'tagName']));
  const ordered = releases.map((r) => r.tagName);

  for (let i = 0; i < ordered.length; i++) {
    const tag = ordered[i];
    const highlights = extractHighlights(markdown, tag);
    if (highlights.length === 0) {
      console.log(`skip ${tag} (no entry in RELEASE_NOTES.md)`);
      continue;
    }
    const previousTag = ordered[i + 1] || null;
    const body = generateBodyForTag(markdown, tag, { ...opts, prev: previousTag });
    if (!opts.apply) {
      console.log(`would update ${tag} (prev: ${previousTag || 'none'}, ${highlights.length} highlights)`);
      continue;
    }
    const tmpFile = path.join(os.tmpdir(), `universal-bypass-notes-${tag}.md`);
    try {
      fs.writeFileSync(tmpFile, body, 'utf8');
      runGh(['release', 'edit', tag, '--repo', opts.repository, '--notes-file', tmpFile]);
      console.log(`updated ${tag}`);
    } finally {
      fs.rmSync(tmpFile, { force: true });
    }
  }
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.check) {
    runCheck();
  } else if (opts.backfill) {
    runBackfill(opts);
  } else {
    if (!opts.tag) throw new Error('Pass --check, --backfill, or --tag vX.Y.Z.');
    const markdown = fs.readFileSync(releaseNotesPath, 'utf8');
    const body = generateBodyForTag(markdown, opts.tag, opts);
    if (opts.output) {
      fs.writeFileSync(opts.output, body, 'utf8');
      console.log(`Wrote release notes for ${opts.tag} to ${opts.output}`);
    } else {
      process.stdout.write(body);
    }
  }
}
