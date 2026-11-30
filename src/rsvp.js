import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

// RSVPs, kept in /data/rsvps.json.
//
// Invitations are the guest list: a name (a person or a household), the parts of the day they're invited to
// (indexes into the timetable) and how many people can come. Each has a code for its own RSVP link, so a
// guest only ever sees what they're invited to. Its reply can be changed from the link at any time.
//
// The open form, if switched on, takes replies from anyone, but only for the parts of the day chosen as open.
// Those replies are tied to the browser's random cookie id so the guest can change them.

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L: easy to type from paper
export const normaliseCode = (code) => String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const formatCode = (code) => `${code.slice(0, 4)}-${code.slice(4)}`;

export class Rsvps {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'rsvps.json');
    this.invites = [];
    this.replies = [];
    this.queue = Promise.resolve();
  }

  async init() {
    try {
      const data = JSON.parse(await fs.readFile(this.file, 'utf8'));
      this.invites = data.invites || [];
      this.replies = data.replies || [];
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  save() {
    const run = this.queue.catch(() => {}).then(async () => {
      const tmp = `${this.file}.tmp`;
      await fs.writeFile(tmp, JSON.stringify({ invites: this.invites, replies: this.replies }, null, 1));
      await fs.rename(tmp, this.file);
    });
    this.queue = run;
    return run;
  }

  // ---- Invitations ----

  newCode() {
    for (;;) {
      const bytes = crypto.randomBytes(8);
      const code = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
      if (!this.invites.some((i) => i.code === code)) return code;
    }
  }

  invite(id) {
    return this.invites.find((i) => i.id === id) || null;
  }

  inviteByCode(code) {
    const clean = normaliseCode(code);
    return clean.length === 8 ? this.invites.find((i) => i.code === clean) || null : null;
  }

  async addInvites(list) {
    const now = new Date().toISOString();
    const added = list.map(({ name, events, max }) => ({
      id: crypto.randomBytes(9).toString('base64url'), code: this.newCode(), name, events, max, createdAt: now,
    }));
    this.invites.push(...added);
    await this.save();
    return added;
  }

  async updateInvite(id, patch) {
    const inv = this.invite(id);
    if (!inv) return null;
    Object.assign(inv, patch);
    await this.save();
    return inv;
  }

  // Removes the invitation and its reply.
  async removeInvite(id) {
    const before = this.invites.length;
    this.invites = this.invites.filter((i) => i.id !== id);
    if (this.invites.length === before) return false;
    this.replies = this.replies.filter((r) => r.inviteId !== id);
    await this.save();
    return true;
  }

  // ---- Replies ----

  replyFor({ inviteId, visitor }) {
    if (inviteId) return this.replies.find((r) => r.inviteId === inviteId) || null;
    return visitor ? this.replies.find((r) => !r.inviteId && r.visitor === visitor) || null : null;
  }

  async upsert({ inviteId = null, visitor = null }, fields) {
    const now = new Date().toISOString();
    let reply = this.replyFor({ inviteId, visitor });
    if (reply) Object.assign(reply, fields, { updatedAt: now });
    else {
      reply = { id: crypto.randomBytes(9).toString('base64url'), inviteId, visitor: inviteId ? null : visitor, ...fields, createdAt: now, updatedAt: now };
      this.replies.push(reply);
    }
    await this.save();
    return reply;
  }

  async removeReply(id) {
    const before = this.replies.length;
    this.replies = this.replies.filter((r) => r.id !== id);
    if (this.replies.length === before) return false;
    await this.save();
    return true;
  }

  list() {
    return [...this.replies].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  // The guest list with each invitation's reply, newest first.
  guestList() {
    return [...this.invites].reverse().map((inv) => ({ ...inv, reply: this.replyFor({ inviteId: inv.id }) }));
  }

  openReplies() {
    return this.list().filter((r) => !r.inviteId);
  }

  summary() {
    const coming = this.replies.filter((r) => r.attending);
    const answered = new Set(this.replies.map((r) => r.inviteId).filter(Boolean));
    return {
      invitations: this.invites.length,
      invitedPeople: this.invites.reduce((n, i) => n + (i.max || 1), 0),
      waiting: this.invites.filter((i) => !answered.has(i.id)).length,
      replies: this.replies.length,
      people: coming.reduce((n, r) => n + (r.party || 1), 0),
      coming: coming.length,
      notComing: this.replies.length - coming.length,
    };
  }
}
