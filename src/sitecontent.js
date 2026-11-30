import fs from 'node:fs/promises';
import path from 'node:path';
import { SECTIONS, section } from './content-schema.js';
import { content } from './content.js';
import { activeLangs, allLangs, BUILT_IN, dictionaries, LANGUAGES } from './i18n/index.js';
import { contrastWithWhite, DATE_STYLES, FONTS, isHex, PRESETS, shortDate } from './theme.js';

// Text edited on the admin Content and Settings pages, kept in /data/content.json as changes on top of the
// defaults in src/content.js and src/i18n. Saving updates `content` and `dictionaries` in place, so every page
// shows the new text straight away. The previous version is kept in /data/content-history on every save.

const DEFAULT_FACTS = structuredClone(content);
const DEFAULT_TEXT = structuredClone(dictionaries);
const HISTORY_KEEP = 50;

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Lists are replaced whole, never merged item by item, so a shorter timetable stays shorter.
function merge(base, over) {
  if (!isObject(base) || !isObject(over)) return over === undefined ? structuredClone(base) : structuredClone(over);
  const out = structuredClone(base);
  for (const [k, v] of Object.entries(over)) {
    // content.json is ours, but a hand-edited or restored copy must not be able to change object prototypes.
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    out[k] = merge(base[k], v);
  }
  return out;
}

const parts = (key) => key.split('.').map((p) => (/^\d+$/.test(p) ? Number(p) : p));

export function getPath(obj, key) {
  return parts(key).reduce((o, p) => (o == null ? undefined : o[p]), obj);
}

// Sets a value in the saved changes. A list on the way is copied whole from the current text first, so
// changing one name keeps the other.
function setPath(over, current, key, value) {
  const ps = parts(key);
  let o = over;
  let c = current;
  ps.slice(0, -1).forEach((p, i) => {
    if (o[p] === undefined) o[p] = Array.isArray(c?.[p]) ? structuredClone(c[p]) : typeof ps[i + 1] === 'number' ? [] : {};
    o = o[p];
    c = c?.[p];
  });
  o[ps.at(-1)] = value;
}

const PLURAL = /\.(zero|one|two|few|many)$/;
const empty = (v) => v === undefined || v === '' || (Array.isArray(v) && v.length === 0);

// What differs in `next` from `base`: changed text, and whole lists when anything in them changed.
function changesFrom(base, next) {
  if (isObject(base) && isObject(next)) {
    const out = {};
    for (const [k, v] of Object.entries(next)) {
      const d = changesFrom(base[k], v);
      if (d !== undefined) out[k] = d;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return JSON.stringify(base) === JSON.stringify(next) ? undefined : next;
}

// The same shape with every string emptied, for a language that hasn't been written yet.
function blank(v) {
  if (typeof v === 'string') return '';
  if (Array.isArray(v)) return v.map(blank);
  if (isObject(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)]));
  return v;
}

// Every blank string (or empty list) takes the main language's text, so a half-written language still reads.
function fillAll(t, main) {
  for (const [k, m] of Object.entries(main || {})) {
    if (typeof m === 'string') { if (!t[k]) t[k] = m; } else if (Array.isArray(m)) {
      if (!Array.isArray(t[k]) || !t[k].length || t[k].every((x) => x === '')) t[k] = structuredClone(m);
      else t[k].forEach((x, i) => { if (isObject(x) && isObject(m[i])) fillAll(x, m[i]); else if (x === '' && typeof m[i] === 'string') t[k][i] = m[i]; });
    } else if (isObject(m)) {
      if (!isObject(t[k])) t[k] = {};
      fillAll(t[k], m);
    }
  }
}

// Every field of the schema, with groups flattened to their list keys.
function* fieldsOf(sections = SECTIONS) {
  for (const s of sections) for (const f of s.fields) if (!f.heading) yield f;
}

// "Saturday 12 June 2027", "Sobota, 12 czerwca 2027", "Thứ Bảy, ngày 12 tháng 6 năm 2027"
export function longDate(date, lang, localCalendar = false) {
  const d = new Date(`${date}T12:00:00Z`);
  const part = (locale, opts) => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...opts }).format(d);
  if (!['en', 'pl', 'vi'].includes(lang)) {
    const s = part(localCalendar ? lang : `${lang}-u-ca-gregory`, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return s[0].toLocaleUpperCase(lang) + s.slice(1);
  }
  if (lang === 'pl') {
    const s = part('pl', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return s[0].toUpperCase() + s.slice(1);
  }
  if (lang === 'vi') {
    return `${part('vi', { weekday: 'long' })}, ngày ${d.getUTCDate()} tháng ${d.getUTCMonth() + 1} năm ${d.getUTCFullYear()}`;
  }
  return part('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
}

export class ValidationError extends Error {}

function clean(value, f, label) {
  const type = f.type || 'text';
  if (type === 'languages') {
    const list = Array.isArray(value) ? [...new Set(value)] : [];
    if (!list.length || list.some((l) => !allLangs().includes(l))) throw new ValidationError('Choose at least one language.');
    if (list.length > 3) throw new ValidationError('Choose up to three languages.');
    return allLangs().filter((l) => list.includes(l));
  }
  if (type === 'toggle') return Array.isArray(value) ? value.length > 0 : value === true || value === 'on';
  if (type === 'accent') {
    if (Object.hasOwn(PRESETS, value)) return value;
    if (!isHex(value)) throw new ValidationError('Choose a colour.');
    if (contrastWithWhite(value) < 4.5) throw new ValidationError('That colour is too light for white text on it. Choose a darker one.');
    return value.toUpperCase();
  }
  if (type === 'font') {
    if (!Object.hasOwn(FONTS, value)) throw new ValidationError('Choose the fonts.');
    return value;
  }
  if (type === 'dateStyle') {
    if (!Object.hasOwn(DATE_STYLES, value)) throw new ValidationError('Choose how the date is written.');
    return value;
  }
  if (type === 'language') {
    if (!allLangs().includes(value)) throw new ValidationError(`Choose the ${label.toLowerCase()}.`);
    return value;
  }
  if (typeof value !== 'string') throw new ValidationError(`${label} is missing.`);
  let v = value.replace(/\r/g, '');
  if (type === 'lines') {
    const lines = v.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (lines.length > 30 || lines.some((l) => l.length > 600)) throw new ValidationError(`${label} is too long.`);
    if (f.required && !lines.length) throw new ValidationError(`${label} can’t be empty.`);
    return lines;
  }
  v = type === 'textarea' ? v.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim() : v.replace(/\s+/g, ' ').trim();
  if (v.length > (type === 'textarea' ? 4000 : 300)) throw new ValidationError(`${label} is too long.`);
  if (f.required && !v) throw new ValidationError(`${label} can’t be empty.`);
  if (!v) return v;
  if (type === 'date' && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)))) throw new ValidationError(`${label} isn’t a date.`);
  if (type === 'time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw new ValidationError(`${label} isn’t a time, like 14:30.`);
  if (type === 'email' && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v)) throw new ValidationError(`${label} isn’t an email address.`);
  if (type === 'url') {
    let ok = false;
    try { ok = ['http:', 'https:'].includes(new URL(v).protocol); } catch { /* not a URL */ }
    if (!ok) throw new ValidationError(`${label} needs to be a full link starting with https://`);
  }
  return v;
}

export class SiteContent {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'content.json');
    this.historyDir = path.join(dataDir, 'content-history');
    this.over = { facts: {}, text: {}, saved: {} };
    this.queue = Promise.resolve();
  }

  async init() {
    try {
      Object.assign(this.over, JSON.parse(await fs.readFile(this.file, 'utf8')));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    this.apply();
  }

  // Rebuilds what the pages show: defaults, then saved changes, then the main language wherever a translation is blank.
  apply() {
    const facts = merge(DEFAULT_FACTS, this.over.facts);
    for (const key of Object.keys(content)) delete content[key];
    Object.assign(content, facts);

    // Added languages join the list; ones removed in Settings leave it.
    for (const id of Object.keys(LANGUAGES)) if (!BUILT_IN.includes(id)) delete LANGUAGES[id];
    for (const l of content.customLangs || []) LANGUAGES[l.id] = { short: l.short, label: l.label, name: l.name, custom: true };
    for (const id of Object.keys(dictionaries)) if (!LANGUAGES[id]) delete dictionaries[id];

    const main = BUILT_IN.includes(content.mainLang) || LANGUAGES[content.mainLang] ? content.mainLang : 'en';
    this.raw = {};
    for (const l of BUILT_IN) this.raw[l] = merge(DEFAULT_TEXT[l], this.over.text[l]);
    // An added language starts as the main language's text with every word blanked, so it has the same shape.
    for (const l of allLangs().filter((x) => !BUILT_IN.includes(x))) this.raw[l] = merge(blank(this.raw[BUILT_IN.includes(main) ? main : 'en']), this.over.text[l]);
    if (!BUILT_IN.includes(main)) this.raw[main] = merge(this.raw.en, this.over.text[main]);
    content.dateShort = shortDate(content.date, content.dateStyle, main);

    for (const lang of allLangs()) {
      const t = structuredClone(this.raw[lang]);
      if (lang !== main) {
        if (BUILT_IN.includes(lang)) this.fillGaps(t, this.raw[main]);
        else fillAll(t, this.raw[main]);
      }
      // An added language still has English for anything nobody has written yet.
      if (!BUILT_IN.includes(lang)) fillAll(t, this.raw.en);
      t.dateLong = longDate(content.date, lang, content.localCalendar);
      t.dateShort = shortDate(content.date, content.dateStyle, lang);
      dictionaries[lang] = t;
    }
  }

  fillGaps(t, main) {
    for (const f of fieldsOf()) {
      if (f.shared) continue;
      if (!f.group) {
        // Plural forms differ by language (Vietnamese has no "one"), so a missing one isn't a gap.
        if (PLURAL.test(f.key) && getPath(t, f.key.replace(PLURAL, '')) !== undefined && getPath(t, f.key) === undefined) continue;
        if (empty(getPath(t, f.key)) && !empty(getPath(main, f.key))) setPath(t, main, f.key, structuredClone(getPath(main, f.key)));
        continue;
      }
      const rows = getPath(t, f.group) || [];
      const mainRows = getPath(main, f.group) || [];
      rows.forEach((row, i) => {
        for (const sub of f.fields) {
          if (!sub.shared && empty(row[sub.key]) && !empty(mainRows[i]?.[sub.key])) row[sub.key] = mainRows[i][sub.key];
        }
      });
    }
  }

  // The values the editor shows: shared fields as one value, translated ones as { en, pl, vi }.
  value(f) {
    if (f.shared) return getPath(content, f.key);
    return Object.fromEntries(allLangs().map((l) => [l, getPath(this.raw[l], f.key)]));
  }

  rows(g) {
    const count = Math.max(...activeLangs().map((l) => (getPath(this.raw[l], g.group) || []).length));
    return Array.from({ length: count }, (_, i) => Object.fromEntries(g.fields.map((f) => [f.key, f.shared
      ? getPath(content, f.shared)?.[i] ?? ''
      : Object.fromEntries(allLangs().map((l) => [l, getPath(this.raw[l], g.group)?.[i]?.[f.key] ?? '']))])));
  }

  saved(id) {
    return this.over.saved?.[id];
  }

  // Saves one page of the editor. Only fields in the schema are read from the request.
  async save(id, body, by) {
    const s = section(id);
    if (!s) throw new ValidationError('Unknown section.');
    const values = isObject(body?.values) ? body.values : {};
    const groups = isObject(body?.groups) ? body.groups : {};
    const next = structuredClone(this.over);
    for (const l of allLangs()) next.text[l] ??= {};
    // Languages that are turned off keep whatever they had, ready for when they're turned back on.
    const active = activeLangs();
    const translated = (f, raw, label, current) => Object.fromEntries(allLangs().map((l) => [l, active.includes(l)
      ? clean(raw?.[l], l === content.mainLang ? f : { ...f, required: false }, label)
      : current(l) ?? (f.type === 'lines' ? [] : '')]));

    for (const f of fieldsOf([s])) {
      if (!f.group) {
        const raw = Object.hasOwn(values, f.key) ? values[f.key] : undefined;
        if (f.shared) setPath(next.facts, content, f.key, clean(raw, f, f.label));
        else {
          for (const [l, v] of Object.entries(translated(f, raw, f.label, (lang) => getPath(this.raw[lang], f.key)))) {
            // A plural form the language doesn't use stays absent rather than becoming an empty string.
            if (PLURAL.test(f.key) && v === '' && getPath(this.raw[l], f.key) === undefined) continue;
            setPath(next.text[l], this.raw[l], f.key, v);
          }
        }
        continue;
      }
      const rows = Object.hasOwn(groups, f.group) && Array.isArray(groups[f.group]) ? groups[f.group] : [];
      if (rows.length > 20) throw new ValidationError(`${f.label} has too many rows.`);
      const lists = Object.fromEntries(allLangs().map((l) => [l, []]));
      const shared = {};
      rows.forEach((row, i) => {
        const items = Object.fromEntries(allLangs().map((l) => [l, {}]));
        for (const sub of f.fields) {
          const label = `${f.item} ${i + 1}: ${sub.label}`;
          const raw = isObject(row) && Object.hasOwn(row, sub.key) ? row[sub.key] : undefined;
          if (sub.shared) (shared[sub.shared] ??= []).push(clean(raw, sub, label));
          else for (const [l, v] of Object.entries(translated(sub, raw, label, (lang) => getPath(this.raw[lang], f.group)?.[i]?.[sub.key]))) items[l][sub.key] = v;
        }
        for (const l of allLangs()) lists[l].push(items[l]);
      });
      for (const l of allLangs()) setPath(next.text[l], this.raw[l], f.group, lists[l]);
      for (const sub of f.fields) if (sub.shared) setPath(next.facts, content, sub.shared, shared[sub.shared] || []);
    }

    if (next.facts.langs && !next.facts.langs.includes(next.facts.mainLang ?? content.mainLang)) {
      throw new ValidationError('Turn on the main language too, or choose another main language.');
    }
    next.saved = { ...next.saved, [id]: { by, at: new Date().toISOString() } };
    await this.write(next, by);
    return this.saved(id);
  }

  write(next, by) {
    const run = this.queue.catch(() => {}).then(async () => {
      await this.keepHistory(by);
      const tmp = `${this.file}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(next, null, 1));
      await fs.rename(tmp, this.file);
      this.over = next;
      this.apply();
    });
    this.queue = run;
    return run;
  }

  // The setup wizard's answers: names, date and languages, checked like the Settings forms.
  async setup({ names, date, langs, mainLang, accent, font, dateStyle }) {
    const facts = {
      accent: clean(accent || 'red', { type: 'accent' }, 'Colour'),
      font: clean(font || 'modern', { type: 'font' }, 'Fonts'),
      dateStyle: clean(dateStyle || 'dots', { type: 'dateStyle' }, 'Date style'),
      names: names.map((n) => clean(n, { required: true }, 'Both names')),
      date: clean(date, { type: 'date', required: true }, 'The wedding date'),
      langs: clean(langs, { type: 'languages' }, 'Languages'),
      mainLang: clean(mainLang, { type: 'language' }, 'Main language'),
    };
    if (!facts.langs.includes(facts.mainLang)) throw new ValidationError('The main language needs to be one of the languages you chose.');
    const next = structuredClone(this.over);
    Object.assign(next.facts, facts);
    await this.write(next, 'setup');
  }

  // ---- Cover photo text ----

  // A new cover photo of the couple's own: the caption and description they gave (in the main language; the
  // others show it until translated), or none. The demo photo's credit never stays under someone else's photo.
  async setCoverText({ caption = '', alt = '' }, by) {
    const next = structuredClone(this.over);
    for (const l of allLangs()) {
      next.text[l] ??= {};
      next.text[l].hero = l === content.mainLang ? { caption: String(caption).trim().slice(0, 300), alt: String(alt).trim().slice(0, 300) } : { caption: '', alt: '' };
    }
    await this.write(next, by);
  }

  // Back to the demo photo: back to its credit and description.
  async resetCoverText(by) {
    const next = structuredClone(this.over);
    for (const l of Object.keys(next.text)) delete next.text[l].hero;
    await this.write(next, by);
  }

  // True while the caption is still the demo photo's credit.
  get coverTextIsDemo() {
    const main = content.mainLang;
    return (this.raw[main]?.hero?.caption || '') === (DEFAULT_TEXT[main] || DEFAULT_TEXT.en).hero.caption;
  }

  // ---- Added languages ----

  async addLanguage(desc, by) {
    const next = structuredClone(this.over);
    const list = [...(content.customLangs || [])];
    if (allLangs().includes(desc.id)) throw new ValidationError(`${desc.name} is already on the list.`);
    if (list.length >= 5) throw new ValidationError('You can add up to 5 languages.');
    list.push({ id: desc.id, short: desc.short, label: desc.label, name: desc.name });
    next.facts.customLangs = list;
    // Turn it on straight away when there's room for it.
    if (content.langs.length < 3) next.facts.langs = [...content.langs, desc.id];
    await this.write(next, by);
  }

  async removeLanguage(id, by) {
    if (!(content.customLangs || []).some((l) => l.id === id)) throw new ValidationError('Only languages you added can be removed.');
    if (content.mainLang === id) throw new ValidationError('Choose another main language first.');
    const next = structuredClone(this.over);
    next.facts.customLangs = content.customLangs.filter((l) => l.id !== id);
    next.facts.langs = content.langs.filter((l) => l !== id);
    if (!next.facts.langs.length) next.facts.langs = [content.mainLang];
    delete next.text[id];
    await this.write(next, by);
  }

  // ---- Language files: all of a language's text as one flat file, to translate elsewhere and upload ----

  exportText(lang) {
    const flat = {};
    const walk = (v, key) => {
      if (typeof v === 'string') flat[key] = v;
      else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${key}.${i}`));
      else if (isObject(v)) for (const [k, x] of Object.entries(v)) walk(x, key ? `${key}.${k}` : k);
    };
    walk(this.raw[lang], '');
    return flat;
  }

  // Takes { "home.welcome": "…", "venues.0.address.1": "…" }. Only text that already exists in the site's
  // structure is taken (lines lists can grow by one at a time), and a line whose {placeholders} don't match the
  // main language's is skipped, so a translation can't break the pages.
  async importText(lang, flat, by) {
    if (!allLangs().includes(lang)) throw new ValidationError('Unknown language.');
    if (!isObject(flat)) throw new ValidationError('That file isn’t a language file from this website.');
    const target = structuredClone(this.raw[lang]);
    const reference = this.exportText(content.mainLang === lang ? 'en' : content.mainLang);
    const tokens = (t) => [...new Set(String(t).match(/\{\w+\}/g) || [])].sort().join(' ');
    let saved = 0;
    const skipped = [];
    const unknown = [];
    for (const [key, value] of Object.entries(flat)) {
      if (typeof value !== 'string' || !/^[\w.]+$/.test(key) || key.split('.').some((p) => ['__proto__', 'prototype', 'constructor'].includes(p))) { unknown.push(key); continue; }
      const parts = key.split('.').map((p) => (/^\d+$/.test(p) ? Number(p) : p));
      let parent = target;
      for (const p of parts.slice(0, -1)) parent = parent?.[p];
      const last = parts.at(-1);
      const ok = Array.isArray(parent)
        ? typeof last === 'number' && (typeof parent[last] === 'string' || (last === parent.length && parent.every((x) => typeof x === 'string') && parent.length < 30))
        : isObject(parent) && typeof parent[last] === 'string';
      if (!ok || key === 'dateLong' || key === 'dateShort') { unknown.push(key); continue; }
      const text = value.replace(/\r/g, '').slice(0, 4000);
      if (reference[key] !== undefined && tokens(reference[key]) !== tokens(text)) { skipped.push(key); continue; }
      if (parent[last] !== text) saved += 1;
      parent[last] = text;
    }
    const next = structuredClone(this.over);
    // For a built-in language keep only what differs from its defaults, so later wording fixes in the code still arrive.
    next.text[lang] = BUILT_IN.includes(lang) ? changesFrom(DEFAULT_TEXT[lang], target) || {} : target;
    await this.write(next, by);
    return { saved, skipped, unknown: unknown.length };
  }

  // Facts set by a route that has already checked them (like the RSVP open form switch).
  async setFacts(patch, by) {
    const next = structuredClone(this.over);
    Object.assign(next.facts, structuredClone(patch));
    await this.write(next, by);
  }

  async keepHistory(by) {
    let previous;
    try {
      previous = await fs.readFile(this.file, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return;
      throw err;
    }
    await fs.mkdir(this.historyDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    await fs.writeFile(path.join(this.historyDir, `${stamp}-before-${by}.json`), previous);
    const files = (await fs.readdir(this.historyDir)).filter((f) => f.endsWith('.json')).sort();
    await Promise.all(files.slice(0, -HISTORY_KEEP).map((f) => fs.unlink(path.join(this.historyDir, f))));
  }
}
