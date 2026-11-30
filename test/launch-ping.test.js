// The launch ping: sent once when a new website opens, never with personal details, and never when switched off.
// Each test starts the real server on a fresh data folder with its own receiver on this computer.
//   npm test
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..');
const cleanup = [];
after(async () => { for (const f of cleanup.reverse()) await f(); });

const freePort = () => new Promise((resolve, reject) => {
  const srv = net.createServer().listen(0, '127.0.0.1', () => {
    const { port } = srv.address();
    srv.close(() => resolve(port));
  }).on('error', reject);
});

// A stand-in for the maker's endpoint that records what arrives.
async function receiver() {
  const got = [];
  const srv = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => { got.push(JSON.parse(body)); res.end('{"ok":true}'); });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  cleanup.push(() => new Promise((r) => { srv.close(r); srv.closeAllConnections(); }));
  return { got, url: `http://127.0.0.1:${srv.address().port}/hello` };
}

async function start(extraEnv = {}, dataDir = null) {
  dataDir ??= await fs.mkdtemp(path.join(os.tmpdir(), 'wedding-ping-'));
  const port = await freePort();
  const env = { ...process.env, DATA_DIR: dataDir, PORT: String(port), BASE_PATH: '', TRUST_PROXY: 'false', SECURE_COOKIES: 'false', NODE_ENV: 'test', ...extraEnv };
  const child = spawn(process.execPath, ['src/server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
  const server = { child, dataDir, base: `http://127.0.0.1:${port}`, cookie: '', log: () => log };
  server.stop = async () => {
    // A killed child has a signalCode but no exitCode.
    if (child.exitCode === null && child.signalCode === null) {
      const gone = new Promise((r) => child.once('exit', r));
      child.kill('SIGKILL');
      await gone;
    }
  };
  cleanup.push(async () => { await server.stop(); });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${server.base}/healthz`)).ok) break; } catch { /* not listening yet */ }
    if (child.exitCode !== null) throw new Error(`server exited:\n${log}`);
    await new Promise((r) => setTimeout(r, 100));
  }
  return server;
}

async function setUp(server) {
  const code = (await fs.readFile(path.join(server.dataDir, 'setup-code.txt'), 'utf8')).trim();
  const form = new FormData();
  const fields = { code, name1: 'Alex', name2: 'Sam', date: '2027-06-12', mainLang: 'en', adminName: 'Alex',
    password: 'maple-river-quiet-lamp', password2: 'maple-river-quiet-lamp', albumPassword: 'tulip', url: 'https://alexandsam.example' };
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  for (const l of ['en', 'pl']) form.append('langs', l);
  const res = await fetch(`${server.base}/setup`, { method: 'POST', body: form, redirect: 'manual' });
  assert.equal(res.status, 303, 'setup finished');
  server.cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}

const post = (server, p, body) => fetch(`${server.base}${p}`, {
  method: 'POST', headers: { cookie: server.cookie, 'content-type': 'application/json' }, body: JSON.stringify(body),
});
const page = (server, p) => fetch(`${server.base}${p}`, { headers: { cookie: server.cookie } }).then((r) => r.text());
const waitFor = async (check, ms = 3000) => {
  for (let i = 0; i < ms / 50; i++) { if (check()) return true; await new Promise((r) => setTimeout(r, 50)); }
  return check();
};
const settingsOf = async (server) => JSON.parse(await fs.readFile(path.join(server.dataDir, 'settings.json'), 'utf8'));

describe('launch ping', () => {
  test('opening the website sends one hello with no personal details', async () => {
    const rx = await receiver();
    const server = await start({ PING_URL: rx.url });
    await setUp(server);
    const panel = await page(server, '/admin/settings?page=website');
    assert.match(panel, /name="launchPing" checked/, 'hello ticked by default');
    assert.match(panel, /name="shareAddress"(?! checked)/, 'address not shared by default');
    assert.equal((await post(server, '/admin/api/maintenance', { on: false, launchPing: true, shareAddress: false })).status, 200);
    assert.ok(await waitFor(() => rx.got.length === 1), 'one ping arrived');
    const [hello] = rx.got;
    assert.deepEqual(Object.keys(hello).sort(), ['app', 'id', 'langs', 'version']);
    assert.equal(hello.app, 'wedding-website');
    assert.match(hello.id, /^[0-9a-f]{32}$/);
    assert.equal(hello.langs, 2);
    assert.ok(!JSON.stringify(hello).includes('Alex'), 'no names');
    const saved = await settingsOf(server);
    assert.equal(saved.pingPending, false);
    // Maintenance off and on again later sends nothing more.
    await post(server, '/admin/api/maintenance', { on: true });
    await post(server, '/admin/api/maintenance', { on: false });
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(rx.got.length, 1);
  });

  test('the address goes only when the couple ticks it', async () => {
    const rx = await receiver();
    const server = await start({ PING_URL: rx.url });
    await setUp(server);
    await post(server, '/admin/api/maintenance', { on: false, launchPing: true, shareAddress: true });
    assert.ok(await waitFor(() => rx.got.length === 1));
    assert.equal(rx.got[0].address, 'https://alexandsam.example');
    assert.equal((await settingsOf(server)).pingAddress, '', 'not kept after sending');
  });

  test('unticked, nothing is sent', async () => {
    const rx = await receiver();
    const server = await start({ PING_URL: rx.url });
    await setUp(server);
    await post(server, '/admin/api/maintenance', { on: false, launchPing: false, shareAddress: true });
    await new Promise((r) => setTimeout(r, 500));
    assert.equal(rx.got.length, 0);
    assert.ok(!(await settingsOf(server)).pingPending);
  });

  test('LAUNCH_PING=false sends nothing and hides the boxes', async () => {
    const rx = await receiver();
    const server = await start({ PING_URL: rx.url, LAUNCH_PING: 'false' });
    await setUp(server);
    assert.ok(!(await page(server, '/admin/settings?page=website')).includes('name="launchPing"'));
    await post(server, '/admin/api/maintenance', { on: false, launchPing: true });
    await new Promise((r) => setTimeout(r, 500));
    assert.equal(rx.got.length, 0);
  });

  test('a site that was already open never sends it', async () => {
    const rx = await receiver();
    const first = await start({ PING_URL: rx.url });
    await setUp(first);
    await first.stop();
    // An older site: settings without the "launched" flag, so it counts as open, then in maintenance mode.
    await fs.writeFile(path.join(first.dataDir, 'settings.json'), JSON.stringify({ maintenance: true }));
    const server = await start({ PING_URL: rx.url }, first.dataDir);
    server.cookie = first.cookie;
    await post(server, '/admin/api/maintenance', { on: false, launchPing: true });
    await new Promise((r) => setTimeout(r, 500));
    assert.equal(rx.got.length, 0);
  });

  test('a failed hello is kept for later, not lost', async () => {
    const server = await start({ PING_URL: 'http://127.0.0.1:9/hello' });
    await setUp(server);
    await post(server, '/admin/api/maintenance', { on: false, launchPing: true });
    assert.ok(await waitFor(() => /launch ping failed/.test(server.log())), 'tried and failed');
    const saved = await settingsOf(server);
    assert.equal(saved.pingPending, true);
    assert.equal(saved.pingTries, 1);
  });

  test('guest pages carry the quiet credit link', async () => {
    const server = await start({ LAUNCH_PING: 'false' });
    await setUp(server);
    await post(server, '/admin/api/maintenance', { on: false });
    const home = await fetch(`${server.base}/`).then((r) => r.text());
    assert.match(home, /class="site-footer__credit"><a href="https:\/\/github\.com\/[^"]+\/wedding-website">Made with Wedding website<\/a>/);
    const pl = await fetch(`${server.base}/`, { headers: { 'accept-language': 'pl' } }).then((r) => r.text());
    assert.match(pl, /Strona zrobiona w Wedding website/);
  });
});
