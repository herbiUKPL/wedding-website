import { config, PROJECT_URL } from '../config.js';
import { content as c } from '../content.js';
import { activeLangs, LANGUAGES } from '../i18n/index.js';
import { fontsUrl, needsThemeCss, palette } from '../theme.js';
import { html, json } from './html.js';

export const url = (p = '') => `${config.base}/${p}`.replace(/\/+$/, '') || '/';
export const asset = (p) => `${config.base}/assets/${p}`;

const icon = {
  menu: html`<svg width="24" height="12" viewBox="0 0 24 12" aria-hidden="true"><path d="M0 1h24M0 11h24" stroke="currentColor" stroke-width="2" fill="none"/></svg>`,
  close: html`<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 2l14 14M16 2L2 16" stroke="currentColor" stroke-width="2" fill="none"/></svg>`,
};

export function navLinks(page, t) {
  const n = t.nav;
  const on = (s) => c.sections?.[s] !== false;
  const rsvp = c.sections?.rsvp === true && { href: url('rsvp'), label: t.rsvp.nav };
  return {
    home: [
      on('timetable') && { href: '#day', label: n.theDay },
      on('venues') && t.venues.length && { href: '#where', label: n.where },
      { href: url('day'), label: n.practical },
      rsvp,
      { href: url('album'), label: n.album },
    ].filter(Boolean),
    day: [
      { href: url(), label: n.home },
      on('dress') && { href: '#dress', label: n.whatToWear },
      rsvp,
      { href: url('album'), label: n.album },
    ].filter(Boolean),
    album: [
      { href: url(), label: n.home },
      { href: url('day'), label: n.theDay },
      rsvp,
    ].filter(Boolean),
    rsvp: [
      { href: url(), label: n.home },
      { href: url('day'), label: n.theDay },
      { href: url('album'), label: n.album },
    ],
  }[page];
}

// Plain links: the server remembers the choice and reloads the same page in that language.
export function langSwitchOnly(t, lang) {
  return langSwitch(t, lang);
}

// Hidden when the website is in one language only.
function langSwitch(t, lang) {
  const langs = activeLangs();
  if (langs.length < 2) return '';
  return html`<nav class="lang" aria-label="${t.nav.language}">
    ${langs.map((id) => html`<a class="lang__btn" href="?lang=${id}" hreflang="${id}" lang="${id}" title="${LANGUAGES[id].label}"
      ${id === lang ? html`aria-current="true"` : ''}>${LANGUAGES[id].short}</a>`)}
  </nav>`;
}

export function header({ t, lang, links, switcher = true }) {
  return html`<header class="site-header">
    <a class="site-header__home" href="${url()}">${c.names[0]} &amp; ${c.names[1]}</a>
    ${switcher ? langSwitch(t, lang) : ''}
    <button type="button" class="site-header__menu" aria-label="${t.nav.openMenu}" aria-expanded="false" aria-controls="site-nav"
      data-open-label="${t.nav.openMenu}" data-close-label="${t.nav.closeMenu}">
      <span class="when-closed">${icon.menu}</span><span class="when-open">${icon.close}</span>
    </button>
    <nav id="site-nav" class="site-nav" aria-label="${t.nav.label}">
      ${links.map((l) => html`<a class="site-nav__link" href="${l.href}">${l.label}</a>`)}
    </nav>
  </header>`;
}

export function footer(t) {
  return html`<footer class="site-footer">
    <p class="site-footer__names">${c.names[0]} &amp; ${c.names[1]}</p>
    <p class="site-footer__date">${t?.dateShort || c.dateShort}</p>
    <p class="site-footer__credit"><a href="${PROJECT_URL}">${t?.ui?.madeWith || 'Made with Wedding website'}</a></p>
  </footer>`;
}

export function layout({ t, lang, title, body, bodyClass = '', scripts = [], notice = '', styles = [] }) {
  return html`<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="${palette(c.accent).accent}">
<title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fontsUrl(/page-(admin|setup)/.test(bodyClass) ? 'modern' : c.font, activeLangs())}">
<link rel="stylesheet" href="${asset('css/site.css')}">
${styles.map((s) => html`<link rel="stylesheet" href="${s}">`)}
${needsThemeCss({ accent: c.accent, font: c.font, langs: activeLangs() }) ? html`<link rel="stylesheet" href="${url('theme.css')}?c=${encodeURIComponent(`${c.accent}-${c.font}-${activeLangs().join('.')}`)}">` : ''}
<link rel="icon" href="${url('favicon.svg')}?c=${encodeURIComponent(`${c.accent}${c.names.join('')}`).slice(0, 40)}" type="image/svg+xml">
</head>
<body class="${bodyClass}">
${notice ? html`<p class="site-notice" role="status">${notice} <a href="${url('admin')}">Admin</a></p>` : ''}
${body}
<script type="application/json" id="ui">${json({ lang, ...t.ui })}</script>
<script src="${asset('js/site.js')}" defer></script>
${scripts.map((s) => html`<script type="module" src="${asset(s)}"></script>`)}
</body>
</html>`;
}
