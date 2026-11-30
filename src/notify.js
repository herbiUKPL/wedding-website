import dns from 'node:dns/promises';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { dayKey } from './stats.js';

// Optional emails to the couple (Settings → Website → Email): new photos waiting, new comments, RSVP replies.
// They go only to the addresses an admin typed in, never to an address a visitor entered, so the website can't
// be used to send mail to strangers. Settings, including the email service password, are in /data/mail.json.
//
// Notes collect in a queue (kept in the file, so a restart doesn't lose them) and go out together: at most one
// email every 15 minutes, or one a day at 8:00 London time.

const BATCH_MS = 15 * 60 * 1000;
const DAILY_HOUR = 8;
const KINDS = ['photos', 'comments', 'rsvps'];

export class MailError extends Error {}

// Only the usual mail ports, and only servers on the internet: the test button must not become a way to
// knock on other services inside the server's own network.
const PORTS = [25, 465, 587, 2525];
const PRIVATE = new net.BlockList();
for (const [addr, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['224.0.0.0', 3]]) PRIVATE.addSubnet(addr, bits, 'ipv4');
for (const [addr, bits] of [['::', 127], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]) PRIVATE.addSubnet(addr, bits, 'ipv6');

// The server's own words go to the log only: they could describe something other than a mail server.
function failure(err) {
  console.warn('email failed:', err.message);
  return err.code === 'EAUTH' ? 'The email service didn’t accept the username or password.'
    : 'Check the server name, port and login, then try again.';
}

async function publicAddress(host) {
  let found;
  try {
    found = await dns.lookup(host, { all: true, verbatim: true });
  } catch {
    throw new MailError('That email server can’t be found. Check its name.');
  }
  const mapped = (a) => (a.family === 6 && /^::ffff:/i.test(a.address) ? { address: a.address.slice(7), family: 4 } : a);
  const all = found.map(mapped);
  if (!all.length || all.some((a) => PRIVATE.check(a.address, a.family === 6 ? 'ipv6' : 'ipv4'))) {
    throw new MailError('Use your email provider’s server, like smtp.gmail.com.');
  }
  // IPv4 first, as nodemailer itself prefers: many containers have no IPv6 route.
  return (all.find((a) => a.family === 4) || all[0]).address;
}

const londonHour = () => Number(new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/London' }));

export class Notifier {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'mail.json');
    this.data = { smtp: {}, to: [], kinds: { photos: true, comments: true, rsvps: true }, mode: 'batch', pending: [], lastDaily: null, lastSent: null, lastError: null };
    this.queue = Promise.resolve();
    this.sending = false;
  }

  async init() {
    try {
      Object.assign(this.data, JSON.parse(await fs.readFile(this.file, 'utf8')));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    setInterval(() => this.tick().catch((err) => console.error('notification email failed', err.message)), 60_000).unref();
  }

  save() {
    const run = this.queue.catch(() => {}).then(async () => {
      const tmp = `${this.file}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(this.data, null, 1), { mode: 0o600 });
      await fs.rename(tmp, this.file);
    });
    this.queue = run;
    return run;
  }

  get enabled() {
    const s = this.data.smtp;
    return Boolean(s.host && s.from && this.data.to.length);
  }

  // What the Settings page shows. The password is never sent back to the browser.
  view() {
    const { host = '', port = 587, user = '', from = '' } = this.data.smtp;
    return {
      host, port, user, from, hasPassword: Boolean(this.data.smtp.pass),
      to: this.data.to.join(', '), kinds: this.data.kinds, mode: this.data.mode,
      lastSent: this.data.lastSent, lastError: this.data.lastError, pending: this.data.pending.length,
    };
  }

  async configure({ host, port, user, pass, from, to, kinds, mode }) {
    const email = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;
    const clean = (v, max = 200) => String(v ?? '').replace(/[\r\n]/g, '').trim().slice(0, max);
    const smtp = {
      host: clean(host).toLowerCase(),
      port: Number.parseInt(port, 10) || 587,
      user: clean(user),
      from: clean(from),
    };
    // Leaving the password box empty keeps the saved one, but only for the same server and login: it is never
    // sent anywhere else.
    const old = this.data.smtp;
    const same = String(old.host || '').toLowerCase() === smtp.host && Number(old.port) === smtp.port && old.user === smtp.user;
    smtp.pass = pass ? String(pass).slice(0, 300) : same ? old.pass || '' : '';
    if (smtp.host && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(smtp.host)) throw new MailError('The server name looks wrong, like smtp.gmail.com.');
    if (!PORTS.includes(smtp.port)) throw new MailError(`Use port ${PORTS.slice(0, -1).join(', ')} or ${PORTS.at(-1)}. Most services use 587.`);
    if (smtp.from && !email.test(smtp.from)) throw new MailError('The “From” address isn’t an email address.');
    const list = String(to ?? '').split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
    if (list.length > 5) throw new MailError('Send to up to 5 addresses.');
    const bad = list.find((x) => !email.test(x));
    if (bad) throw new MailError(`“${bad.slice(0, 60)}” isn’t an email address.`);
    this.data.smtp = smtp;
    this.data.to = list;
    this.data.kinds = Object.fromEntries(KINDS.map((k) => [k, [].concat(kinds?.[k] ?? []).length > 0 && kinds?.[k] !== false]));
    this.data.mode = mode === 'daily' ? 'daily' : 'batch';
    await this.save();
  }

  // mail.json for the backup download, without the email service password.
  redactedForBackup() {
    const { pass, ...smtp } = this.data.smtp;
    return { ...this.data, smtp: { ...smtp, pass: pass ? '(not included in backups: enter it again in Settings)' : '' } };
  }

  async clear() {
    this.data.smtp = {};
    this.data.to = [];
    this.data.pending = [];
    await this.save();
  }

  async transport() {
    const { host, port, user, pass } = this.data.smtp;
    // Connect to the address that was checked, but check the certificate against the server's name.
    const address = await publicAddress(host);
    return nodemailer.createTransport({
      host: address, port, secure: port === 465, requireTLS: port !== 465 && Boolean(user),
      tls: net.isIP(host) ? {} : { servername: host },
      auth: user ? { user, pass } : undefined,
      connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000,
    });
  }

  async send(subject, text) {
    await (await this.transport()).sendMail({ from: this.data.smtp.from, to: this.data.to, subject, text });
  }

  async test(site) {
    if (!this.enabled) throw new MailError('Fill in the email service, the “From” address and who to send to first, then save.');
    try {
      await this.send(`Test email from ${site.title}`, `This is a test from ${site.title}. Email notifications work.\n\n${site.url ? `${site.url}/admin\n` : ''}`);
      this.data.lastError = null;
    } catch (err) {
      const message = err instanceof MailError ? err.message : failure(err);
      this.data.lastError = message;
      await this.save();
      throw new MailError(`The email didn’t send. ${message}`);
    }
    await this.save();
  }

  // Something happened that the couple may want to hear about. `kind` is photos, comments or rsvps.
  async note(kind, text) {
    if (!this.enabled || !this.data.kinds[kind]) return;
    this.data.pending.push({ kind, text: String(text).slice(0, 300), at: new Date().toISOString() });
    if (this.data.pending.length > 500) this.data.pending = this.data.pending.slice(-500);
    await this.save();
  }

  // The site's name and address for the emails. The address is remembered, so emails after a restart still link to it.
  setSite(site) {
    this.site = site;
    if (site.url && site.url !== this.data.siteUrl) {
      this.data.siteUrl = site.url;
      this.save().catch(() => {});
    }
  }

  async tick() {
    if (!this.enabled || !this.data.pending.length || this.sending) return;
    // After a failure, wait a while before trying the email service again.
    if (this.data.lastError && this.lastAttempt && Date.now() - this.lastAttempt < BATCH_MS) return;
    if (this.data.mode === 'daily') {
      if (londonHour() < DAILY_HOUR || this.data.lastDaily === dayKey()) return;
    } else if (Date.now() - Date.parse(this.data.pending[0].at) < BATCH_MS) return;
    this.sending = true;
    this.lastAttempt = Date.now();
    try {
      const notes = [...this.data.pending];
      const site = { title: this.site?.title || 'Your wedding website', url: this.site?.url || this.data.siteUrl || '' };
      const count = (k) => notes.filter((n) => n.kind === k).length;
      const parts = [count('photos') && `${count('photos')} new ${count('photos') === 1 ? 'photo' : 'photos'} waiting`,
        count('comments') && `${count('comments')} new ${count('comments') === 1 ? 'comment' : 'comments'}`,
        count('rsvps') && `${count('rsvps')} RSVP ${count('rsvps') === 1 ? 'reply' : 'replies'}`].filter(Boolean);
      const lines = notes.map((n) => `- ${n.text}`).join('\n');
      await this.send(`${site.title}: ${parts.join(', ')}`, `${lines}\n\n${site.url ? `Review them at ${site.url}/admin\n\n` : ''}Change these emails in Settings → Website.\n`);
      this.data.pending = this.data.pending.slice(notes.length);
      this.data.lastSent = new Date().toISOString();
      this.data.lastError = null;
      if (this.data.mode === 'daily') this.data.lastDaily = dayKey();
    } catch (err) {
      // Kept in the queue and tried again next minute; the error shows in Settings.
      this.data.lastError = err instanceof MailError ? err.message : failure(err);
    } finally {
      this.sending = false;
      await this.save();
    }
  }
}
