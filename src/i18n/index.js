import { config } from '../config.js';
import { readCookie } from '../auth.js';
import { content } from '../content.js';
import en from './en.js';
import pl from './pl.js';
import vi from './vi.js';

export const dictionaries = { en, pl, vi };
// The languages that come translated. Couples can add more in Settings → Languages (`custom: true`); their
// text starts blank and shows the main language until it's written or uploaded.
export const BUILT_IN = ['en', 'pl', 'vi'];
export const LANGUAGES = {
  en: { short: 'EN', label: 'English', name: 'English' },
  pl: { short: 'PL', label: 'Polski', name: 'Polish' },
  vi: { short: 'VI', label: 'Tiếng Việt', name: 'Vietnamese' },
};
// Every language the site knows about: the built-in ones, then any added in Settings.
export const allLangs = () => Object.keys(LANGUAGES);

// Fills in the name of a language from its code ("th" → ไทย, Thai), and says whether it can be added:
// right-to-left scripts aren't supported by the layout yet.
export function describeLang(code) {
  const id = String(code || '').trim().toLowerCase();
  if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(id)) return { error: 'Use a language code like “th” for Thai or “de” for German.' };
  let label;
  let name;
  let dir = 'ltr';
  try {
    const locale = new Intl.Locale(id);
    dir = (locale.getTextInfo?.() || locale.textInfo)?.direction || 'ltr';
    label = new Intl.DisplayNames([id], { type: 'language' }).of(id);
    name = new Intl.DisplayNames(['en'], { type: 'language' }).of(id);
  } catch {
    return { error: 'That isn’t a language code we recognise.' };
  }
  if (!name || name === id) return { error: 'That isn’t a language code we recognise.' };
  if (dir === 'rtl') return { error: `${name} is written right to left, which this website doesn’t support yet.` };
  const cap = (s) => (s ? s[0].toLocaleUpperCase(id) + s.slice(1) : s);
  return { id, short: id.split('-')[0].toUpperCase(), label: cap(label) || name, name };
}
// The languages turned on in Settings, main language first.
export const activeLangs = () => [content.mainLang, ...content.langs.filter((l) => l !== content.mainLang)];
const COOKIE = 'tt_lang';

// A guest's choice (cookie) wins; otherwise the phone's language, otherwise the main language.
export function pickLang(req) {
  const langs = activeLangs();
  const saved = readCookie(req, COOKIE);
  if (langs.includes(saved)) return saved;
  const accepted = (req.get('accept-language') || '')
    .split(',')
    .map((part) => part.split(';')[0].trim().toLowerCase());
  // "th-TH" matches a website language "th"; "zh-tw" matches "zh-tw" before "zh".
  for (const tag of accepted) {
    const match = langs.find((l) => l === tag) || langs.find((l) => l === tag.split('-')[0]);
    if (match) return match;
  }
  return content.mainLang;
}

export function rememberLang(res, lang) {
  res.append('Set-Cookie', [
    `${COOKIE}=${lang}`,
    `Path=${config.base || '/'}`,
    `Max-Age=${60 * 60 * 24 * 365}`,
    'SameSite=Lax',
    config.secureCookies ? 'Secure' : null,
  ].filter(Boolean).join('; '));
}

// '{file} is too big' + { file: 'a.jpg' } → 'a.jpg is too big'
export function fill(text, values) {
  return text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
}
