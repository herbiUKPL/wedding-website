// Checks the translations.
//   node scripts/check-i18n.mjs                     same shape in every language file
//   node scripts/check-i18n.mjs http://localhost:8080/wedding <album password>
//                                                   also loads every page in PL and VI and
//                                                   reports any English text that leaks through
import en from '../src/i18n/en.js';
import pl from '../src/i18n/pl.js';
import vi from '../src/i18n/vi.js';

const PLURAL = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);
const problems = [];

function compare(a, b, where) {
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return problems.push(`${where}: expected ${a.length} items`);
    return a.forEach((item, i) => compare(item, b[i], `${where}[${i}]`));
  }
  if (a && typeof a === 'object') {
    if (!b || typeof b !== 'object') return problems.push(`${where}: missing`);
    // Plural forms differ by language; each just needs an "other".
    if (Object.keys(a).every((k) => PLURAL.has(k))) {
      if (typeof b.other !== 'string') problems.push(`${where}: needs an "other" plural form`);
      return;
    }
    for (const key of Object.keys(a)) compare(a[key], b[key], `${where}.${key}`);
    for (const key of Object.keys(b)) if (!(key in a)) problems.push(`${where}.${key}: not in en.js`);
    return;
  }
  if (typeof a !== typeof b) problems.push(`${where}: missing`);
}

const langs = { pl, vi };
for (const [code, dict] of Object.entries(langs)) compare(en, dict, code);

// English strings that are meant to be the same everywhere (names, addresses).
function strings(obj, out = []) {
  if (typeof obj === 'string') out.push(obj);
  else if (obj && typeof obj === 'object') Object.values(obj).forEach((v) => strings(v, out));
  return out;
}

// "[Write this later]" notes must never reach the live site.
for (const [code, dict] of Object.entries({ en, ...langs })) {
  for (const s of strings(dict)) if (/\[[^\]]{3,}\]/.test(s)) problems.push(`${code}: unfinished placeholder: "${s.slice(0, 60)}"`);
}

const [base, password] = process.argv.slice(2);
if (base) {
  // Text a language deliberately keeps in English (names like "John Hampden Room") isn't a leak.
  const englishFor = (dict) => {
    const kept = new Set(strings(dict));
    return [...new Set(strings(en))].filter((s) => s.length > 3 && !kept.has(s) && !/^\[/.test(s));
  };
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const found = (text, s) => new RegExp(`(?<!\\p{L})${escape(s)}(?!\\p{L})`, 'u').test(text);
  const login = await fetch(`${base}/album/login`, {
    method: 'POST', redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `password=${encodeURIComponent(password || '')}`,
  });
  const session = (login.headers.get('set-cookie') || '').split(';')[0];
  const pages = ['', 'day', 'album', 'photos', 'no-such-page'];

  for (const code of Object.keys(langs)) {
    for (const path of pages) {
      for (const cookie of path === 'album' ? ['', session] : ['']) {
        const res = await fetch(`${base}/${path}`, { headers: { cookie: [`tt_lang=${code}`, cookie].filter(Boolean).join('; ') } });
        const text = (await res.text())
          .replace(/<script type="application\/json"[\s\S]*?<\/script>/g, '')
          // Text marked lang="en" is English on purpose: the line under the names in every language, the EN button.
          .replace(/<(\w+)[^>]*\blang="en"[^>]*>[\s\S]*?<\/\1>/g, '')
          .replace(/&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
        const label = `${code} /${path}${cookie ? ' (signed in)' : ''}`;
        if (!text.includes(`<html lang="${code}"`)) problems.push(`${label}: page not marked as ${code}`);
        // Blank out text this language keeps on purpose (addresses, station names) before searching.
        const keptText = [...new Set(strings(langs[code]))].sort((x, y) => y.length - x.length)
          .reduce((acc, kept) => acc.split(kept).join(' '), text);
        for (const s of englishFor(langs[code])) if (found(keptText, s)) problems.push(`${label}: English left in: "${s.slice(0, 60)}"`);
      }
    }
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(base ? 'Translations complete, and no English found on the PL or VI pages.' : 'Translations complete.');
