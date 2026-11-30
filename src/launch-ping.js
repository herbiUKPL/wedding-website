import crypto from 'node:crypto';
import { config } from './config.js';

// Once, when a couple opens their website to guests, it tells the app's maker that a new wedding site went live.
// It sends only: a random id made for this (so a retry isn't counted twice), the app version and how many
// languages the site has. The site's address goes too only if the couple ticked "share our address". Nothing
// about the couple or their guests. Untick it before opening the website, or set LAUNCH_PING=false, and
// nothing is ever sent. Sites that were already open before this existed never send it.

const MAX_TRIES = 5;

// The settings patch for the moment the website first opens: what to send, kept until it has been sent.
export function launchPatch(settings, { wanted, shareAddress, address }) {
  if (!config.launchPing || !config.pingUrl || !wanted) return {};
  return {
    pingPending: true,
    pingTries: 0,
    installId: settings.values.installId || crypto.randomBytes(16).toString('hex'),
    pingAddress: shareAddress ? address : '',
  };
}

export async function sendLaunchPing(settings, { langs }) {
  const v = settings.values;
  if (!config.launchPing || !config.pingUrl || !v.pingPending) return;
  if ((v.pingTries || 0) >= MAX_TRIES) return;
  await settings.set({ pingTries: (v.pingTries || 0) + 1 });
  const body = { app: 'wedding-website', id: v.installId, version: config.version, langs };
  if (v.pingAddress) body.address = v.pingAddress;
  try {
    const res = await fetch(config.pingUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    // A 4xx won't get better by trying again.
    if (res.ok || (res.status >= 400 && res.status < 500)) {
      await settings.set({ pingPending: false, pingAddress: '' });
      console.log(`launch ping ${res.ok ? 'sent' : `refused (${res.status})`}`);
      return;
    }
    console.warn(`launch ping failed (${res.status}), will try again after a restart`);
  } catch (err) {
    console.warn(`launch ping failed (${err.name}), will try again after a restart`);
  }
}
