import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

// Site-wide switches set from the admin page, kept in the data volume so they survive restarts.
export class Settings {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'settings.json');
    this.values = { maintenance: false };
    this.queue = Promise.resolve();
  }

  async init() {
    let text;
    try {
      text = await fs.readFile(this.file, 'utf8');
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
      return;
    }
    try {
      Object.assign(this.values, JSON.parse(text));
    } catch {
      // A damaged file must not stop the website starting. Keep it for a look, and show guests "Back soon"
      // until an admin checks Settings.
      const aside = `${this.file}.damaged-${Date.now()}`;
      await fs.rename(this.file, aside);
      this.values.maintenance = true;
      console.error(`settings.json couldn't be read: moved to ${path.basename(aside)}, maintenance mode is on`);
    }
  }

  get maintenance() {
    return Boolean(this.values.maintenance);
  }

  // A new website stays hidden behind a "Coming soon" page until an admin opens it. Older sites never had the
  // flag, so they count as open.
  get launched() {
    return this.values.launched !== false;
  }

  // The "buy me a coffee" line for admins (only when SUPPORT_URL is set). On unless switched off in Settings.
  get showSupport() {
    return this.values.showSupport !== false;
  }

  // Writes are queued so two changes at once can't interleave in the file.
  set(patch) {
    Object.assign(this.values, patch);
    const run = this.queue.catch(() => {}).then(async () => {
      const tmp = `${this.file}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(this.values, null, 1));
      await fs.rename(tmp, this.file);
    });
    this.queue = run;
    return run;
  }
}
