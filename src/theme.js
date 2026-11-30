// The accent colour (Settings → Colour). Each preset keeps white text readable on it (contrast over 6:1) and
// has a darker shade for hovers and a lighter one for hearts on the black photo viewer. A custom colour
// gets its shades worked out, and must be dark enough for white text.

export const PRESETS = {
  red: { name: 'Red', accent: '#B4141E', deep: '#8E0F17', bright: '#FF5C64' },
  rose: { name: 'Rose', accent: '#A8325E', deep: '#822648', bright: '#FF8FB6' },
  plum: { name: 'Plum', accent: '#7A2A6E', deep: '#5A1F52', bright: '#E89BDD' },
  navy: { name: 'Navy', accent: '#1F3F8F', deep: '#162D66', bright: '#8DA9F5' },
  teal: { name: 'Teal', accent: '#0B6467', deep: '#084A4C', bright: '#5ED3D6' },
  forest: { name: 'Forest', accent: '#1D5E3B', deep: '#14442A', bright: '#6FD39A' },
  ochre: { name: 'Ochre', accent: '#8A5300', deep: '#6A4000', bright: '#F5B54A' },
};
export const DEFAULT_ACCENT = 'red';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
const mix = (hex, target, amount) => toHex(rgb(hex).map((v, i) => v + (target[i] - v) * amount));

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrastWithWhite = (hex) => 1.05 / (luminance(hex) + 0.05);

export const isHex = (v) => /^#[0-9A-Fa-f]{6}$/.test(v || '');

// { accent, deep, bright } for a preset id or a custom #RRGGBB.
export function palette(choice) {
  if (Object.hasOwn(PRESETS, choice)) return PRESETS[choice];
  if (isHex(choice)) {
    const accent = choice.toUpperCase();
    return { name: 'Custom', accent, deep: mix(accent, [0, 0, 0], 0.22), bright: mix(accent, [255, 255, 255], 0.45) };
  }
  return PRESETS[DEFAULT_ACCENT];
}

export const themeCss = (choice) => {
  const p = palette(choice);
  return `:root { --red: ${p.accent}; --red-deep: ${p.deep}; --red-bright: ${p.bright}; }\n`;
};

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const initial = (name) => ([...String(name || '').trim()][0]?.toUpperCase() || '').replace(/[&<>"]/g, (ch) => ESC[ch]);

// A favicon with the couple's initials on the accent colour.
export function faviconSvg(names, choice) {
  const text = `${initial(names[0])}&amp;${initial(names[1])}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${palette(choice).accent}"/><text x="32" y="44" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="30" letter-spacing="-1" fill="#fff">${text}</text></svg>`;
}

// ---- Fonts (Settings → Look) ----
// Each pair has a display face for names and headings and a text face for reading. The display faces either
// have a width axis or are naturally narrow, so long names still fit on one line.

export const FONTS = {
  modern: {
    name: 'Modern', display: 'Bricolage Grotesque', text: 'Newsreader',
    families: ['Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,400..800', 'Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..500'],
  },
  classic: {
    name: 'Classic', display: 'Cormorant Garamond', text: 'Spectral',
    families: ['Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500', 'Spectral:ital,wght@0,400;0,600;1,400'],
  },
  editorial: {
    name: 'Editorial', display: 'Instrument Serif', text: 'Instrument Sans', regularDisplay: true,
    families: ['Instrument+Serif:ital@0;1', 'Instrument+Sans:ital,wdth,wght@0,75..100,400..700;1,75..100,400..700'],
  },
  bold: {
    name: 'Bold', display: 'Archivo', text: 'Source Serif 4',
    families: ['Archivo:ital,wdth,wght@0,62..125,400..800;1,62..125,400..800', 'Source+Serif+4:ital,opsz,wght@0,8..60,400..600;1,8..60,400..500'],
  },
};
export const DEFAULT_FONT = 'modern';

// Scripts the font pairs don't cover get a matching Noto face, picked from the language code.
const NOTO = {
  th: 'Thai', ja: 'JP', ko: 'KR', zh: 'SC', 'zh-tw': 'TC', 'zh-hk': 'TC', hi: 'Devanagari', mr: 'Devanagari', ne: 'Devanagari',
  bn: 'Bengali', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam', gu: 'Gujarati', pa: 'Gurmukhi', si: 'Sinhala',
  km: 'Khmer', lo: 'Lao', my: 'Myanmar', ka: 'Georgian', hy: 'Armenian', am: 'Ethiopic',
};
const CYRILLIC_GREEK = ['el', 'ru', 'uk', 'bg', 'sr', 'mk', 'be', 'kk', 'ky', 'mn', 'tg'];
const NO_SERIF = ['Lao', 'Myanmar', 'Sinhala', 'Ethiopic'];

export function scriptFonts(langs) {
  const out = [];
  for (const lang of langs) {
    const script = NOTO[lang] || NOTO[lang.split('-')[0]];
    if (script) out.push({ sans: `Noto Sans ${script}`, serif: NO_SERIF.includes(script) ? `Noto Sans ${script}` : `Noto Serif ${script}` });
    else if (CYRILLIC_GREEK.includes(lang.split('-')[0])) out.push({ sans: 'Noto Sans', serif: 'Noto Serif' });
  }
  return out.filter((f, i) => out.findIndex((g) => g.sans === f.sans) === i);
}

// The Google Fonts stylesheet for a pair plus any script faces the website's languages need.
export function fontsUrl(fontId, langs) {
  const pair = Object.hasOwn(FONTS, fontId) ? FONTS[fontId] : FONTS[DEFAULT_FONT];
  const extra = scriptFonts(langs).flatMap((f) => [...new Set([f.sans, f.serif])]).map((f) => `${f.replace(/ /g, '+')}:wght@400;700`);
  return `https://fonts.googleapis.com/css2?${[...pair.families, ...extra].map((f) => `family=${f}`).join('&')}&display=swap`;
}

// True when the site needs /theme.css at all (anything other than the default colour, fonts and scripts).
export const needsThemeCss = ({ accent, font, langs }) => (accent && accent !== DEFAULT_ACCENT) || (font && font !== DEFAULT_FONT) || scriptFonts(langs).length > 0;

export function themeCss2({ accent, font, langs }) {
  const p = palette(accent);
  const pair = Object.hasOwn(FONTS, font) ? FONTS[font] : FONTS[DEFAULT_FONT];
  const scripts = scriptFonts(langs);
  const stack = (main, kind, generic) => [`'${main}'`, ...scripts.map((f) => `'${f[kind]}'`), generic].join(', ');
  const admin = FONTS[DEFAULT_FONT];
  // Admin and setup keep the default fonts, so they read the same whichever fonts the couple picks.
  return `:root {
  --red: ${p.accent}; --red-deep: ${p.deep}; --red-bright: ${p.bright};
  --display: ${stack(pair.display, 'sans', "'Helvetica Neue', Arial, sans-serif")};
  --text: ${stack(pair.text, 'serif', 'Georgia, serif')};
}
.page-admin, .page-setup {
  --display: ${stack(admin.display, 'sans', "'Helvetica Neue', Arial, sans-serif")};
  --text: ${stack(admin.text, 'serif', 'Georgia, serif')};
  font-synthesis-weight: auto;
}
${pair.regularDisplay ? ':root { font-synthesis-weight: none; }\n' : ''}`;
}

// ---- Dates (Settings → Wedding) ----

export const DATE_STYLES = {
  dots: { name: '12.06.2027' },
  slashes: { name: '12/06/2027' },
  us: { name: '06/12/2027' },
  iso: { name: '2027-06-12' },
  long: { name: '12 June 2027', hint: 'In each language' },
};
export const DEFAULT_DATE_STYLE = 'dots';

// The big date at the top of every page, in the chosen style.
export function shortDate(iso, style, lang) {
  const [y, m, d] = iso.split('-');
  if (style === 'slashes') return `${d}/${m}/${y}`;
  if (style === 'us') return `${m}/${d}/${y}`;
  if (style === 'iso') return iso;
  if (style === 'long') {
    return new Intl.DateTimeFormat(`${lang === 'en' ? 'en-GB' : lang}-u-ca-gregory`, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${iso}T12:00:00Z`));
  }
  return `${d}.${m}.${y}`;
}
