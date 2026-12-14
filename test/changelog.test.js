// What's new: the layout and wording of CHANGELOG.md, and the admin page that shows it.
// CHANGELOG.md is public and shown to every couple running the app, so this check fails on anything that
// shouldn't be in it: technical or security detail, ticket numbers, file names, outside links.
//   npm test
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { parseChangelog } from '../src/changelog.js';

const ROOT = path.resolve(import.meta.dirname, '..');

const BLOCKED = /vulnerab|exploit|attack|bypass|inject|xss|csrf|ssrf|cve|leak|breach|audit|pentest|penetration|hack|malicious|enumerat|brute|ddos|token|password|secret|admin|endpoint|\bapi\b|server|database|\bsql|redis|docker|cloudflare|stack ?trace/i;
const SECURITY_LINES = ['Security improvements.', 'Security and privacy improvements.', 'Security and reliability improvements.'];
const MAX_ENTRY = 500;

// Every problem with a changelog's text, as readable strings. Empty means it's fine.
function checkChangelog(text) {
  const { entries, errors } = parseChangelog(text);
  const problems = [...errors];
  const lines = String(text).split('\n').filter((l) => l.startsWith('## ') || l.startsWith('- ') || l.startsWith('For: '));
  for (const line of lines) {
    const word = BLOCKED.exec(line);
    if (word) problems.push(`"${word[0]}" in: ${line}`);
    if (/#\d/.test(line)) problems.push(`a ticket number in: ${line}`);
    if (/\.(php|ts|tsx|js|jsx|py|json|md|sql|ya?ml|env|swift|kt)\b/i.test(line)) problems.push(`a file name in: ${line}`);
    if (/\b\d{1,3}(\.\d{1,3}){3}\b/.test(line)) problems.push(`an IP address in: ${line}`);
    // The app runs on each couple's own domain, so no address belongs in it.
    if (/https?:\/\/|\bwww\.|\b[a-z0-9-]+\.(com|uk|org|net|io|dev|app)\b/i.test(line)) problems.push(`a link in: ${line}`);
    if (line.includes('`')) problems.push(`a backtick in: ${line}`);
    const item = line.replace(/^- /, '');
    if (/secur/i.test(line) && !SECURITY_LINES.includes(item)) problems.push(`security wording must be one of the set lines: ${line}`);
  }
  for (const e of entries) {
    const size = e.items.join('\n').length + (e.for?.length || 0);
    if (size > MAX_ENTRY) problems.push(`${e.version || e.date}: ${size} characters, the most is ${MAX_ENTRY}`);
  }
  return problems;
}

const GOOD = `# What's new

## 1.1.0 · 14 December 2026
For: everyone

- Plan your day with a new timetable.
- Security and privacy improvements.

## 1.0.0 · 30 November 2026

- First public release.
`;

describe('CHANGELOG.md', () => {
  test('the real file follows the layout and the wording rules', async () => {
    const text = await fs.readFile(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
    assert.deepEqual(checkChangelog(text), []);
    assert.ok(parseChangelog(text).entries.length > 0);
  });

  test('the newest version matches package.json', async () => {
    const pkg = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));
    const [newest] = parseChangelog(await fs.readFile(path.join(ROOT, 'CHANGELOG.md'), 'utf8')).entries;
    assert.equal(newest.version, pkg.version);
  });

  test('a good file parses into entries', () => {
    assert.deepEqual(checkChangelog(GOOD), []);
    assert.deepEqual(parseChangelog(GOOD).entries, [
      { version: '1.1.0', date: '2026-12-14', for: 'everyone', items: ['Plan your day with a new timetable.', 'Security and privacy improvements.'] },
      { version: '1.0.0', date: '2026-11-30', for: null, items: ['First public release.'] },
    ]);
    assert.deepEqual(parseChangelog("# What's new\n\n## 14 December 2026\n\n- Dated entry.\n").entries[0].version, null);
  });

  const bad = {
    'a blocked word': '- Fixed an XSS in the album.',
    'a security detail': '- Security fix for the photo upload.',
    'a password mention': '- Reset your password faster.',
    'a ticket number': '- Smaller fixes (#42).',
    'a file name': '- Tidier server.js.',
    'an IP address': '- Works on 10.0.0.1 now.',
    'an outside link': '- See https://example.com for more.',
    'a backtick': '- New `BASE_PATH` option.',
  };
  for (const [what, line] of Object.entries(bad)) {
    test(`fails on ${what}`, () => {
      assert.ok(checkChangelog(GOOD.replace('- First public release.', line)).length > 0);
    });
  }

  test('fails on a broken layout', () => {
    assert.ok(checkChangelog(GOOD.replace("# What's new", '# Changelog')).length);
    assert.ok(checkChangelog(GOOD.replace('## 1.0.0 · 30 November 2026', '## v1.0.0 (2026-11-30)')).length);
    assert.ok(checkChangelog(GOOD.replace('- First public release.', 'First public release.')).length);
    assert.ok(checkChangelog(GOOD.replace('- First public release.', '')).length, 'an empty release');
    assert.ok(checkChangelog(GOOD.replace('30 November 2026', '30 December 2026')).length, 'oldest first');
    assert.ok(checkChangelog(GOOD.replace('- First public release.', Array(7).fill('- A line.').join('\n'))).length, 'over 6 lines');
    assert.ok(checkChangelog(GOOD.replace('- First public release.', `- ${'Long line. '.repeat(50)}`)).length, 'over 500 characters');
  });
});

// ---- The admin page, on a real server with a fresh data folder ----

const running = [];
after(async () => {
  await Promise.all(running.map(async (s) => {
    if (s.child.exitCode === null) {
      const gone = new Promise((r) => s.child.once('exit', r));
      s.child.kill('SIGKILL');
      await gone;
    }
    await fs.rm(s.dataDir, { recursive: true, force: true });
  }));
});

const freePort = () => new Promise((resolve, reject) => {
  const srv = net.createServer().listen(0, '127.0.0.1', () => {
    const { port } = srv.address();
    srv.close(() => resolve(port));
  }).on('error', reject);
});

async function start() {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wedding-test-'));
  const port = await freePort();
  const env = { ...process.env, DATA_DIR: dataDir, PORT: String(port), BASE_PATH: '', TRUST_PROXY: 'false', SECURE_COOKIES: 'false', NODE_ENV: 'test', LAUNCH_PING: 'false', SUPPORT_URL: '' };
  const child = spawn(process.execPath, ['src/server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
  const server = { child, dataDir, base: `http://127.0.0.1:${port}`, cookie: '' };
  running.push(server);
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${server.base}/healthz`)).ok) break;
    } catch { /* not listening yet */ }
    if (child.exitCode !== null) throw new Error(`server exited:\n${log}`);
    await new Promise((r) => setTimeout(r, 100));
  }
  const code = (await fs.readFile(path.join(dataDir, 'setup-code.txt'), 'utf8')).trim();
  const form = new FormData();
  const fields = {
    code, name1: 'Alex', name2: 'Sam', date: '2027-06-12', mainLang: 'en', adminName: 'Alex',
    password: 'maple-river-quiet-lamp', password2: 'maple-river-quiet-lamp', albumPassword: 'tulip', url: '', langs: 'en',
  };
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  const res = await fetch(`${server.base}/setup`, { method: 'POST', body: form, redirect: 'manual' });
  assert.equal(res.status, 303, 'setup finished');
  server.cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  await fetch(`${server.base}/admin/api/maintenance`, {
    method: 'POST', headers: { cookie: server.cookie, 'content-type': 'application/json' }, body: JSON.stringify({ on: false }),
  });
  return server;
}

const get = (server, p, cookie = server.cookie) => fetch(`${server.base}${p}`, { headers: { cookie }, redirect: 'manual' })
  .then(async (res) => ({ status: res.status, text: await res.text() }));

describe('Admin → What’s new', () => {
  let server;
  before(async () => { server = await start(); });

  test('shows every release, escaped, with an anchor per version', async () => {
    const page = await get(server, '/admin/whats-new');
    assert.equal(page.status, 200);
    const { entries } = parseChangelog(await fs.readFile(path.join(ROOT, 'CHANGELOG.md'), 'utf8'));
    for (const e of entries) {
      assert.ok(page.text.includes(`id="${e.version || e.date}"`), `anchor for ${e.version || e.date}`);
      assert.ok(page.text.includes(`datetime="${e.date}"`));
      for (const item of e.items) assert.ok(page.text.includes(item.replace(/'/g, '&#39;')), `line: ${item}`);
    }
  });

  test('is linked from the foot of Settings, with the version', async () => {
    const pkg = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));
    for (const p of ['/admin/settings', '/admin/settings?page=website']) {
      const page = await get(server, p);
      assert.match(page.text, new RegExp(`Version ${pkg.version.replace(/\./g, '\\.')}`));
      assert.match(page.text, /href="\/admin\/whats-new"/);
    }
  });

  test('signed-out visitors and guests get the sign-in or nothing', async () => {
    const page = await get(server, '/admin/whats-new', '');
    assert.ok(!page.text.includes('class="releases"'), 'the page is for admins only');
    for (const p of ['/', '/day', '/photos', '/album', '/rsvp']) {
      assert.ok(!(await get(server, p, '')).text.includes('whats-new'), `${p} links to What’s new`);
    }
  });
});
