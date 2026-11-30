// The maker's "buy me a coffee" link: admins only, never guests, and never when SUPPORT_URL is set to empty.
// Each test starts the real server on a fresh data folder and goes through the setup wizard.
//   npm test
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { config, SUPPORT_URL as DEFAULT_SUPPORT } from '../src/config.js';

const SUPPORT = 'https://buy.stripe.com/test_coffee123';
const ROOT = path.resolve(import.meta.dirname, '..');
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

async function start(supportUrl) {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wedding-test-'));
  const port = await freePort();
  const env = { ...process.env, DATA_DIR: dataDir, PORT: String(port), BASE_PATH: '', TRUST_PROXY: 'false', SECURE_COOKIES: 'false', NODE_ENV: 'test', LAUNCH_PING: 'false' };
  delete env.SUPPORT_URL;
  if (supportUrl !== undefined) env.SUPPORT_URL = supportUrl;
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
  await setUp(server);
  return server;
}

// The setup wizard's form, as the browser sends it.
async function setUp(server) {
  const code = (await fs.readFile(path.join(server.dataDir, 'setup-code.txt'), 'utf8')).trim();
  const form = new FormData();
  const fields = {
    code, name1: 'Alex', name2: 'Sam', date: '2027-06-12', mainLang: 'en', adminName: 'Alex',
    password: 'maple-river-quiet-lamp', password2: 'maple-river-quiet-lamp', albumPassword: 'tulip', url: '',
  };
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  for (const l of ['en', 'pl', 'vi']) form.append('langs', l);
  const res = await fetch(`${server.base}/setup`, { method: 'POST', body: form, redirect: 'manual' });
  assert.equal(res.status, 303, 'setup finished');
  assert.match(res.headers.get('location'), /admin\/settings\?welcome=1$/);
  server.cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  // Open the website, so guest pages show their real content rather than "Coming soon".
  const open = await post(server, '/admin/api/maintenance', { on: false });
  assert.equal(open.status, 200);
}

const get = (server, p, { cookie = server.cookie, lang = 'en' } = {}) => fetch(`${server.base}${p}`, { headers: { cookie, 'accept-language': lang }, redirect: 'manual' })
  .then(async (res) => ({ status: res.status, text: await res.text() }));
const post = (server, p, body) => fetch(`${server.base}${p}`, {
  method: 'POST', headers: { cookie: server.cookie, 'content-type': 'application/json' }, body: JSON.stringify(body),
});

// Every page a guest or visitor can reach, signed out and signed in to the album.
async function guestPages(server) {
  const pages = [];
  for (const p of ['/', '/day', '/photos', '/album', '/rsvp', '/no-such-page', '/admin', '/setup']) pages.push([p, await get(server, p, { cookie: '' })]);
  const login = await fetch(`${server.base}/album/login`, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'password=tulip', redirect: 'manual',
  });
  assert.equal(login.status, 303, 'album sign-in');
  const guest = login.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  for (const p of ['/album', '/', '/day']) pages.push([`${p} (guest)`, await get(server, p, { cookie: guest })]);
  return pages;
}

describe('with SUPPORT_URL set', () => {
  let server;
  before(async () => { server = await start(SUPPORT); });

  test('admins see the line after setup and at the foot of Settings', async () => {
    const welcome = await get(server, '/admin/settings?welcome=1');
    assert.equal(welcome.status, 200);
    assert.match(welcome.text, /Enjoying it\? If this saved you time, you can <a[^>]*>buy the maker a coffee/);
    assert.ok(welcome.text.includes(`href="${SUPPORT}" target="_blank" rel="noopener noreferrer"`));
    assert.ok(welcome.text.includes(`Made by ${config.maker}`) && config.maker, 'maker from package.json');
    const website = await get(server, '/admin/settings?page=website');
    assert.match(website.text, /id="sw-support"[^>]*checked/);
    assert.match(website.text, /Buy me a coffee/);
  });

  test('the text follows the admin’s language', async () => {
    const pl = await get(server, '/admin/settings?welcome=1', { lang: 'pl' });
    assert.match(pl.text, /postawić twórcy kawę/);
    const vi = await get(server, '/admin/settings', { lang: 'vi' });
    assert.match(vi.text, /Mời mình một ly cà phê/);
  });

  test('guests and visitors never see it', async () => {
    for (const [p, page] of await guestPages(server)) {
      assert.ok(!page.text.includes('buy.stripe.com'), `${p} has the support link`);
      assert.ok(!page.text.includes('data-support'), `${p} has the support line`);
    }
  });

  test('the Settings switch hides it, and is saved in settings.json', async () => {
    assert.equal((await post(server, '/admin/api/support', { values: { showSupport: [] }, groups: {} })).status, 200);
    const saved = JSON.parse(await fs.readFile(path.join(server.dataDir, 'settings.json'), 'utf8'));
    assert.equal(saved.showSupport, false);
    for (const p of ['/admin/settings?welcome=1', '/admin/settings?page=website', '/admin/settings?page=people']) {
      const page = await get(server, p);
      assert.ok(!page.text.includes('data-support'), `${p} still shows the line`);
    }
    // The switch stays, so it can be turned back on.
    assert.match((await get(server, '/admin/settings?page=website')).text, /id="sw-support"(?![^>]*checked)/);
    assert.equal((await post(server, '/admin/api/support', { values: { showSupport: ['on'] }, groups: {} })).status, 200);
    assert.match((await get(server, '/admin/settings')).text, /data-support/);
  });

  test('only admins can change the switch', async () => {
    const res = await fetch(`${server.base}/admin/api/support`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ values: { showSupport: [] } }),
    });
    assert.equal(res.status, 401);
    assert.equal((await post(server, '/admin/api/support', { values: { showSupport: 'off' } })).status, 400);
  });
});

describe('without SUPPORT_URL in the environment', () => {
  let server;
  before(async () => { server = await start(undefined); });

  test('the code default (the maker’s Payment Link) is used', async () => {
    const page = await get(server, '/admin/settings?welcome=1');
    assert.ok(page.text.includes(`href="${DEFAULT_SUPPORT}"`));
    for (const [p, guest] of await guestPages(server)) assert.ok(!guest.text.includes('buy.stripe.com'), `${p} has the support link`);
  });
});

describe('with SUPPORT_URL set to empty', () => {
  let empty;
  let odd;
  before(async () => { [empty, odd] = await Promise.all([start(''), start('javascript:alert(1)')]); });

  test('nothing shows anywhere, not even the switch', async () => {
    for (const p of ['/admin/settings?welcome=1', '/admin/settings?page=website', '/admin/settings?page=look']) {
      const page = await get(empty, p);
      assert.equal(page.status, 200);
      assert.ok(!page.text.includes('data-support'), `${p} shows the support line`);
      assert.ok(!page.text.includes('sw-support'), `${p} shows the switch`);
      assert.ok(!/coffee/i.test(page.text), `${p} mentions a coffee`);
    }
    for (const [p, page] of await guestPages(empty)) assert.ok(!/coffee/i.test(page.text), `${p} mentions a coffee`);
  });

  test('a non-https address counts as empty', async () => {
    assert.ok(!(await get(odd, '/admin/settings?welcome=1')).text.includes('data-support'));
  });
});
