import { config, PROJECT_URL } from '../config.js';
import { accounts } from '../accounts.js';
import { SECTIONS, section } from '../content-schema.js';
import { changelog, longDate as changelogDate } from '../changelog.js';
import { content as c } from '../content.js';
import { activeLangs, dictionaries, fill, LANGUAGES } from '../i18n/index.js';
import { formatCode } from '../rsvp.js';
import { longDate as longDateFor } from '../sitecontent.js';
import { dayKey } from '../stats.js';
import { DATE_STYLES, DEFAULT_ACCENT, DEFAULT_DATE_STYLE, DEFAULT_FONT, FONTS, fontsUrl, isHex, palette, PRESETS } from '../theme.js';
import { html, json } from './html.js';
import { asset, footer, header, langSwitchOnly, layout, navLinks, url } from './layout.js';

const couple = () => `${c.names[0]} & ${c.names[1]}`;
const lines = (arr) => arr.map((line, i) => html`${i ? html`<br>` : ''}${line}`);

function schedule(t) {
  return html`<ol class="schedule">
    ${t.timeline.map((s, i) => html`<li class="schedule__row">
      <span class="schedule__time">${c.times[i]}</span>
      <span class="schedule__what">
        <span class="schedule__title">${s.title}</span>
        <span class="schedule__place">${s.place}</span>
      </span>
      <span class="schedule__who">${s.who}</span>
    </li>`)}
  </ol>`;
}

// "Train: Central station" → Train / Central station. A line without a colon is shown on its own.
const travelRow = (line) => {
  const i = line.indexOf(': ');
  return i > 0 ? html`<dt>${line.slice(0, i)}</dt><dd>${line.slice(i + 2)}</dd>` : html`<dd>${line}</dd>`;
};
const on = (section) => c.sections?.[section] !== false;
const paragraphs = (text) => String(text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

function venue(t, v, i, { detail = false } = {}) {
  return html`<div class="venue">
    <h3 class="venue__town">${v.town}</h3>
    <p class="venue__name">${v.name}</p>
    <p class="venue__address">${lines(v.address)}</p>
    <p class="venue__role">${v.role}</p>
    ${detail && v.about ? html`<p>${v.about}</p>` : ''}
    ${detail && v.points.length ? html`<ul class="bullets">${v.points.map((p) => html`<li>${p}</li>`)}</ul>` : ''}
    ${detail && v.travel.length ? html`<dl class="travel">
      ${v.travel.map(travelRow)}
    </dl>` : ''}
    ${c.maps[i] ? html`<a class="link" href="${c.maps[i]}" target="_blank" rel="noopener">${t.directions}</a>` : ''}
  </div>`;
}

const photoAlt = (t, p) => p.caption || (p.by ? t.ui.photoBy.replace('{name}', p.by) : t.ui.weddingPhoto);

export function homePage({ t, lang, notice, publicPhotos = [], cover }) {
  const h = t.home;
  const body = html`
  ${header({ t, lang, links: navLinks('home', t) })}
  <main>
    <section class="hero wrap">
      <h1 class="hero__names"><span class="hero__name">${c.names[0]}</span> <span class="hero__name">&amp;&nbsp;${c.names[1]}</span></h1>
      <div class="hero__meta">
        <p class="hero__date"><time datetime="${c.date}">${t.dateShort || c.dateShort}</time></p>
        <ul class="hero__announce">
          ${activeLangs().filter((l, i, all) => all.findIndex((x) => dictionaries[x].home.announce === dictionaries[l].home.announce) === i)
            .map((l) => html`<li lang="${l}">${dictionaries[l].home.announce}</li>`)}
        </ul>
      </div>
      ${cover ? html`<figure class="hero__photo">
        <img src="${cover.src}" alt="${t.hero.alt}" width="${cover.width}" height="${cover.height}" fetchpriority="high">
        ${t.hero.caption ? html`<figcaption class="hero__caption">${t.hero.caption}</figcaption>` : ''}
      </figure>` : ''}
    </section>

    <section class="wrap row welcome">
      <h2 class="row__head">${h.welcomeH}</h2>
      <div class="row__body"><p>${h.welcome}</p></div>
    </section>

    ${on('timetable') ? html`<section class="wrap row" id="day">
      <h2 class="row__head">${h.dayH}</h2>
      <div class="row__body">
        ${schedule(t)}
        <p><a class="link" href="${url('day')}">${h.dayLink}</a></p>
      </div>
    </section>` : ''}

    ${on('venues') && t.venues.length ? html`<section class="wrap row" id="where">
      <h2 class="row__head">${h.whereH}</h2>
      <div class="row__body venues">${t.venues.map((v, i) => venue(t, v, i))}</div>
    </section>` : ''}

    ${on('story') && h.story ? html`<section class="wrap row">
      <h2 class="row__head">${h.storyH}</h2>
      <div class="row__body">${paragraphs(h.story).map((p) => html`<p>${p}</p>`)}</div>
    </section>` : ''}

    ${on('note') && h.note ? html`<section class="wrap row">
      <h2 class="row__head">${h.noteH}</h2>
      <div class="row__body">
        ${paragraphs(h.note).map((p) => html`<p>${p}</p>`)}
        ${on('dress') ? html`<p><a class="link" href="${url('day')}#dress">${h.whatToWear}</a></p>` : ''}
      </div>
    </section>` : ''}

    ${publicPhotos.length ? html`<section class="wrap row" id="photos">
      <h2 class="row__head">${h.photosH}</h2>
      <div class="row__body">
        <div class="peek">
          ${publicPhotos.map((p) => html`<a class="peek__item" href="${url('photos')}">
            <img src="${url(`photos/${p.id}/thumb`)}" alt="${photoAlt(t, p)}" loading="lazy" width="640" height="${Math.round((640 * p.height) / p.width) || 640}">
          </a>`)}
        </div>
        <p><a class="link" href="${url('photos')}">${h.seeAllPhotos}</a></p>
      </div>
    </section>` : ''}

    <section class="album-cta">
      <div class="wrap row">
        <h2 class="row__head">${h.albumH}</h2>
        <div class="row__body">
          <p>${h.albumText}</p>
          <p><a class="btn btn--on-red" href="${url('album')}">${h.openAlbum}</a></p>
        </div>
      </div>
    </section>
  </main>
  ${footer(t)}`;

  return layout({ t, lang, notice, title: couple(), body, bodyClass: 'page-home' });
}

export function dayPage({ t, lang, notice }) {
  const d = t.day;
  const body = html`
  ${header({ t, lang, links: navLinks('day', t) })}
  <main>
    <section class="wrap page-title">
      <h1 class="page-title__h">${d.title}</h1>
      <p class="lede">${t.dateLong}. ${d.intro}</p>
    </section>

    ${on('timetable') ? html`<section class="wrap row">
      <h2 class="row__head">${d.timetableH}</h2>
      <div class="row__body">${schedule(t)}</div>
    </section>` : ''}

    ${on('travel') ? html`<section class="wrap row" id="travel">
      <h2 class="row__head">${d.transferH}</h2>
      <div class="row__body">
        <p>${d.transferIntro}</p>
        <dl class="dress">
          ${d.transfer.map((o) => html`<div class="dress__item"><dt>${o.h}</dt><dd>${o.b}</dd></div>`)}
        </dl>
      </div>
    </section>` : ''}

    ${on('venues') && t.venues.length ? html`<section class="wrap row">
      <h2 class="row__head">${d.gettingThereH}</h2>
      <div class="row__body venues">${t.venues.map((v, i) => venue(t, v, i, { detail: true }))}</div>
    </section>` : ''}

    ${on('dress') ? html`<section class="wrap row" id="dress">
      <h2 class="row__head">${d.dressH}</h2>
      <div class="row__body">
        <p>${d.dressIntro}</p>
        <dl class="dress">
          ${d.dress.map((x) => html`<div class="dress__item"><dt>${x.h}</dt><dd>${x.b}</dd></div>`)}
        </dl>
      </div>
    </section>` : ''}

    ${on('venueNotes') ? html`<section class="wrap row">
      <h2 class="row__head">${d.clubH}</h2>
      <div class="row__body">
        <p>${d.diet}</p>
        <dl class="dress">
          ${d.clubNotes.map((n) => html`<div class="dress__item"><dt>${n.h}</dt><dd>${n.b}</dd></div>`)}
        </dl>
      </div>
    </section>` : ''}

    ${on('questions') ? html`<section class="wrap row">
      <h2 class="row__head">${d.questionsH}</h2>
      <div class="row__body">
        <p>${d.questionsIntro}</p>
        <div class="contacts">
          ${c.contacts.map((p, i) => html`<div class="contact">
            <p class="contact__name">${p.name}</p>
            <p class="muted">${d.contactLangs[i]}</p>
            ${p.email ? html`<a class="link" href="mailto:${p.email}">${p.email}</a>` : ''}
          </div>`)}
        </div>
      </div>
    </section>` : ''}

    ${on('gifts') ? html`<section class="wrap row">
      <h2 class="row__head">${d.giftsH}</h2>
      <div class="row__body">
        ${d.gifts.map((g) => html`<p>${g}</p>`)}
        ${c.charityUrl ? html`<p><a class="link" href="${c.charityUrl}" target="_blank" rel="noopener">${d.donate}</a></p>` : ''}
      </div>
    </section>` : ''}
  </main>
  ${footer(t)}`;

  return layout({ t, lang, notice, title: `${t.meta.dayTitle} · ${couple()}`, body, bodyClass: 'page-day' });
}

export function lockPage({ t, lang, notice, error = '' }) {
  const l = t.lock;
  const body = html`
  ${header({ t, lang, links: navLinks('album', t) })}
  <main class="lock">
    <div class="lock__inner">
      <h1 class="lock__h">${l.h}</h1>
      <p>${l.text}</p>
      <form class="lock__form" method="post" action="${url('album/login')}">
        <label class="lock__label" for="pw">${l.label}</label>
        <input id="pw" name="password" type="password" class="input" autocomplete="current-password" autocapitalize="none" required
          ${error ? html`aria-invalid="true" aria-describedby="pw-error"` : ''}>
        ${error ? html`<p id="pw-error" class="lock__error" role="alert">${error}</p>` : ''}
        <button class="btn btn--on-red btn--block" type="submit">${l.button}</button>
      </form>
      <p class="lock__help">${l.help}</p>
      <a class="lock__back" href="${url()}">${l.back}</a>
    </div>
  </main>`;
  return layout({ t, lang, notice, title: t.meta.albumTitle, body, bodyClass: 'page-lock' });
}

function uploader(t, { admin, name }) {
  const a = t.album;
  return html`<div class="uploader" data-uploader ${admin ? 'data-admin' : ''} data-endpoint="${url('album/api/upload')}">
    <h2 class="uploader__title">${admin ? 'Add photos' : a.uploadH}</h2>
    <p class="uploader__text">${admin ? 'They go straight into the album, already approved.' : a.uploadText}</p>
    ${admin ? html`<fieldset class="uploader__who">
      <legend class="uploader__label">Who took them?</legend>
      <label class="uploader__radio"><input type="radio" name="takenBy" value="us" checked> We did, shown as ${name}</label>
      <label class="uploader__radio"><input type="radio" name="takenBy" value="guest"> A guest or the photographer</label>
    </fieldset>
    <div class="uploader__guest" hidden data-guest>
      <label class="uploader__label" for="who">Their name</label>
      <input id="who" class="input" type="text" name="by" maxlength="60" autocomplete="off">
      <p class="uploader__hint">Leave it blank to show no name. You can change it later.</p>
    </div>` : html`<label class="uploader__label" for="who">${a.nameLabel}</label>
    <input id="who" class="input" type="text" name="by" maxlength="60" autocomplete="name">`}
    <input class="visually-hidden" type="file" accept="image/*" multiple data-file tabindex="-1" aria-hidden="true">
    <button type="button" class="btn btn--on-red btn--block" data-choose>${a.choose}</button>
    <div class="uploader__progress" hidden data-progress><div class="uploader__bar" data-bar></div></div>
    <p class="uploader__status" role="status" aria-live="polite" data-status></p>
  </div>`;
}

const HEART = html`<svg class="heart-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.2 0 3.6 1.2 5.4 3.2 1.8-2 3.2-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"/></svg>`;
const BUBBLE = html`<svg class="bubble-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>`;

function lightbox(t, { comments = false } = {}) {
  const a = t.album;
  return html`<dialog class="lightbox" data-lightbox aria-label="${t.ui.weddingPhoto}">
    <figure class="lightbox__figure">
      <div class="lightbox__photo"><img alt="" data-lightbox-img></div>
      <figcaption class="lightbox__caption" data-lightbox-caption></figcaption>
      <div class="lightbox__bar">
        <button type="button" class="lightbox__pill heart" aria-pressed="false" data-lightbox-like>${HEART}<span class="visually-hidden">${t.ui.like}</span><span data-n></span></button>
        ${comments ? html`<button type="button" class="lightbox__pill" data-open-comments>${BUBBLE}<span>${a.commentsH}</span><span data-n></span></button>` : ''}
      </div>
    </figure>
    ${comments ? html`<section class="comments" hidden data-comments-panel aria-labelledby="comments-h">
      <div class="comments__head">
        <h2 class="comments__h" id="comments-h">${a.commentsH}</h2>
        <button type="button" class="comments__close" data-close-comments aria-label="${t.ui.close}">×</button>
      </div>
      <ol class="comments__list" data-comments-list></ol>
      <p class="comments__empty" hidden data-comments-empty>${a.commentsEmpty}</p>
      <form class="comments__form" data-comment-form>
        <label class="comments__label" for="c-name">${a.commentName}</label>
        <input class="input" id="c-name" name="name" maxlength="60" autocomplete="name" required>
        <label class="comments__label" for="c-text">${a.commentText}</label>
        <textarea class="input comments__text" id="c-text" name="text" maxlength="600" rows="3" required></textarea>
        <p class="comments__hint">${a.commentHint}</p>
        <button class="btn btn--red" type="submit">${a.commentSend}</button>
        <p class="comments__status" role="status" data-comment-status></p>
      </form>
    </section>` : ''}
    <button type="button" class="lightbox__btn lightbox__btn--prev" data-prev aria-label="${t.ui.prev}">‹</button>
    <button type="button" class="lightbox__btn lightbox__btn--next" data-next aria-label="${t.ui.next}">›</button>
    <button type="button" class="lightbox__btn lightbox__btn--close" data-close aria-label="${t.ui.close}">×</button>
  </dialog>`;
}

export function albumPage({ t, lang, notice, adminName }) {
  const a = t.album;
  const after = dayKey() >= c.date;
  const body = html`
  ${header({ t, lang, links: navLinks('album', t) })}
  <main data-album data-api="${url('album/api/photos')}" data-photo="${url('album/photo')}" data-like="${url('api/photos')}" data-comments="${url('album/api/photos')}">
    <section class="wrap album-top">
      <div class="album-top__intro">
        <h1 class="page-title__h">${after ? a.titleAfter : a.titleBefore}</h1>
        <p class="lede">${after ? a.textAfter : a.textBefore}</p>
      </div>
      ${uploader(t, { admin: false })}
    </section>

    <section class="wrap album-bar">
      <div class="segmented" role="group" aria-label="${a.filterLabel}">
        <button type="button" aria-pressed="true" data-filter="us">${a.ours}</button>
        <button type="button" aria-pressed="false" data-filter="all">${a.everyone}</button>
      </div>
      <a class="link" href="${url('album/download.zip')}" data-zip>${a.zip}</a>
    </section>

    <section class="wrap">
      <div class="grid" data-grid></div>
      <p class="grid-empty" hidden data-empty>${a.empty}</p>
      <div class="grid-more"><button type="button" class="btn btn--outline" hidden data-more>${a.more}</button></div>
    </section>
    ${adminName ? html`<p class="wrap admin-hint"><a class="link" href="${url('admin')}">Review guest uploads</a></p>` : ''}
  </main>
  ${lightbox(t, { comments: true })}
  ${footer(t)}`;
  return layout({ t, lang, notice, title: t.meta.albumTitle, body, bodyClass: 'page-album', scripts: ['js/album.js'] });
}

export function galleryPage({ t, lang, notice }) {
  const g = t.gallery;
  const body = html`
  ${header({ t, lang, links: navLinks('album', t) })}
  <main data-album data-api="${url('api/public-photos')}" data-photo="${url('photos')}" data-like="${url('api/photos')}">
    <section class="wrap page-title">
      <h1 class="page-title__h">${g.h}</h1>
      <p class="lede">${g.textBefore}<a class="link link--inline" href="${url('album')}">${g.albumLink}</a>${g.textAfter}</p>
    </section>
    <section class="wrap">
      <div class="grid" data-grid></div>
      <p class="grid-empty" hidden data-empty>${g.empty}</p>
      <div class="grid-more"><button type="button" class="btn btn--outline" hidden data-more>${t.album.more}</button></div>
    </section>
  </main>
  ${lightbox(t)}
  ${footer(t)}`;
  return layout({ t, lang, notice, title: `${t.meta.photosTitle} · ${couple()}`, body, bodyClass: 'page-gallery', scripts: ['js/album.js'] });
}

// ---- RSVP ----
// A guest on the guest list replies through their own link (/rsvp/CODE) and only sees the parts of the day
// they're invited to. Without a code, /rsvp shows the open form if it's on (open parts only), and a box for the
// code on their invitation.

function rsvpCodeBox(t, error) {
  const r = t.rsvp;
  return html`<form class="rsvp__code" method="post" action="${url('rsvp/code')}">
    <label class="rsvp__label" for="r-code">${r.codeH}</label>
    <p class="rsvp__hint" id="r-code-hint">${r.codeHint}</p>
    ${error ? html`<p class="lock__error rsvp__error" role="alert">${error}</p>` : ''}
    <div class="rsvp__code-row">
      <input class="input rsvp__code-input" id="r-code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" required aria-describedby="r-code-hint">
      <button class="btn btn--outline" type="submit">${r.codeButton}</button>
    </div>
  </form>`;
}

export function rsvpPage({ t, lang, notice, invite = null, reply = null, sent = false, error = '', codeError = '', values = {}, closed = false, open = false }) {
  const r = t.rsvp;
  const ask = c.rsvp || {};
  const events = invite ? invite.events : (ask.openEvents || []);
  const maxParty = invite ? invite.max || 1 : 10;
  const v = reply && !values.name ? reply : { ...values, name: values.name ?? invite?.name ?? '' };
  const opt = html` <span class="rsvp__opt">(${r.optional})</span>`;
  const deadline = ask.deadline ? fill(r.replyBy, { date: longDateFor(ask.deadline, lang) }) : '';
  const showForm = !closed && (invite || open);
  const chosen = (i) => !reply || (v.events || []).map(Number).includes(i);
  const body = html`
  ${header({ t, lang, links: navLinks('rsvp', t) })}
  <main class="wrap rsvp">
    <section class="page-title">
      <h1 class="page-title__h">${invite ? fill(r.hello, { name: invite.name }) : r.h}</h1>
      <p class="lede">${r.intro}${deadline ? html` ${deadline}` : ''}</p>
    </section>
    ${sent ? html`<p class="rsvp__thanks" role="status">${r.thanks}</p>` : ''}
    ${reply ? html`<div class="rsvp__mine">
      <p class="rsvp__mine-h">${r.yourReply}</p>
      <p>${reply.attending ? fill(r.youSaidYes, { n: reply.party || 1 }) : r.youSaidNo}</p>
    </div>` : ''}
    ${closed ? html`<p class="rsvp__closed">${r.closed}</p>` : ''}
    ${!closed && !invite && !open ? html`<p class="rsvp__closed">${r.inviteOnly}</p>` : ''}
    ${showForm ? html`
    <form class="rsvp__form" method="post" action="${invite ? url(`rsvp/${invite.code}`) : url('rsvp')}">
      ${reply ? html`<h2 class="rsvp__change">${r.change}</h2>` : ''}
      ${error ? html`<p class="lock__error rsvp__error" role="alert">${error}</p>` : ''}
      <div class="rsvp__field">
        <label class="rsvp__label" for="r-name">${r.name}</label>
        <p class="rsvp__hint" id="r-name-hint">${r.nameHint}</p>
        <input class="input" id="r-name" name="name" maxlength="120" autocomplete="name" required aria-describedby="r-name-hint" value="${v.name || ''}">
      </div>
      <fieldset class="rsvp__field">
        <legend class="rsvp__label">${r.attending}</legend>
        <div class="rsvp__choices">
          <label class="rsvp__choice"><input type="radio" name="attending" value="yes" required ${v.attending === true || v.attending === 'yes' ? 'checked' : ''}><span>${r.yes}</span></label>
          <label class="rsvp__choice"><input type="radio" name="attending" value="no" ${v.attending === false || v.attending === 'no' ? 'checked' : ''}><span>${r.no}</span></label>
        </div>
      </fieldset>
      <div class="rsvp__if-yes">
        ${maxParty > 1 ? html`<div class="rsvp__field">
          <label class="rsvp__label" for="r-party">${r.party}</label>
          ${invite ? html`<p class="rsvp__hint">${fill(r.upTo, { n: maxParty })}</p>` : ''}
          <input class="input rsvp__party" id="r-party" name="party" type="number" min="1" max="${maxParty}" inputmode="numeric" value="${Math.min(v.party || 1, maxParty)}">
        </div>` : ''}
        ${ask.askEvents !== false && events.length > 1 ? html`<fieldset class="rsvp__field">
          <legend class="rsvp__label">${r.events}</legend>
          ${events.filter((i) => t.timeline[i]).map((i) => html`<label class="rsvp__check"><input type="checkbox" name="events" value="${i}" ${chosen(i) ? 'checked' : ''}>
            <span><strong>${c.times[i] || ''}</strong> ${t.timeline[i].title}</span></label>`)}
        </fieldset>` : ''}
        ${ask.askDiet !== false ? html`<div class="rsvp__field">
          <label class="rsvp__label" for="r-diet">${r.diet}${opt}</label>
          <input class="input" id="r-diet" name="diet" maxlength="300" value="${v.diet || ''}">
        </div>` : ''}
      </div>
      ${ask.askEmail !== false ? html`<div class="rsvp__field">
        <label class="rsvp__label" for="r-email">${r.email}${opt}</label>
        <p class="rsvp__hint" id="r-email-hint">${r.emailHint}</p>
        <input class="input" id="r-email" name="email" type="email" maxlength="200" autocomplete="email" aria-describedby="r-email-hint" value="${v.email || ''}">
      </div>` : ''}
      <div class="rsvp__field">
        <label class="rsvp__label" for="r-msg">${r.message}${opt}</label>
        <textarea class="input rsvp__msg" id="r-msg" name="message" maxlength="1000" rows="3">${v.message || ''}</textarea>
      </div>
      <div class="rsvp__hp" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>
      <button class="btn btn--red" type="submit">${reply ? r.update : r.send}</button>
    </form>` : ''}
    ${!invite && !closed ? rsvpCodeBox(t, codeError) : ''}
  </main>
  ${footer(t)}`;
  return layout({ t, lang, notice, title: `${r.h} · ${couple()}`, body, bodyClass: 'page-rsvp' });
}

export function maintenancePage({ t, lang, notice, soon = false }) {
  const m = soon ? { ...t.maintenance, title: t.maintenance.soonTitle, text: t.maintenance.soonText } : t.maintenance;
  const body = html`
  <header class="site-header">
    <span class="site-header__home">${couple()}</span>
    ${langSwitchOnly(t, lang)}
  </header>
  <main class="lock">
    <div class="lock__inner">
      <h1 class="lock__h">${m.title}</h1>
      <p>${m.text}</p>
      <p><a class="btn btn--on-red" href="">${m.retry}</a></p>
    </div>
  </main>`;
  return layout({ t, lang, notice, title: `${m.title} · ${couple()}`, body, bodyClass: 'page-lock' });
}

export function notFoundPage({ t, lang, notice }) {
  const n = t.notFound;
  const body = html`
  ${header({ t, lang, links: navLinks('album', t) })}
  <main class="wrap page-title">
    <h1 class="page-title__h">${n.h}</h1>
    <p class="lede">${n.text}</p>
    <p><a class="link" href="${url()}">${n.link}</a></p>
  </main>
  ${footer(t)}`;
  return layout({ t, lang, notice, title: t.meta.notFoundTitle, body });
}

// ---- Admin: English only ----

// Read on every render: the editor replaces the dictionaries when it saves.
const en = () => dictionaries.en;

export function adminLoginPage({ error = '' } = {}) {
  const body = html`
  <main class="lock">
    <div class="lock__inner">
      <h1 class="lock__h">Admin</h1>
      <p>For the couple and anyone helping them. Each admin has their own password.</p>
      <form class="lock__form" method="post" action="${url('admin/login')}">
        <label class="lock__label" for="pw">Your password</label>
        <input id="pw" name="password" type="password" class="input" autocomplete="current-password" required>
        ${error ? html`<p class="lock__error" role="alert">${error}</p>` : ''}
        <button class="btn btn--on-red btn--block" type="submit">Sign in</button>
      </form>
    </div>
  </main>`;
  return layout({ t: en(), lang: 'en', title: 'Admin', body, bodyClass: 'page-lock' });
}

// One shell for the admin pages: who's signed in, and a small menu.
function adminShell({ section, adminName, counts, maintenance, content, scripts = [], styles = [] }) {
  const tabs = [
    { id: 'photos', href: url('admin'), label: 'Photos', badge: counts.pending ? html`<span class="admin-nav__badge">${counts.pending}<span class="admin-nav__wide"> waiting</span></span>` : '' },
    { id: 'comments', href: url('admin/comments'), label: 'Comments', badge: counts.comments ? html`<span class="admin-nav__badge">${counts.comments}<span class="admin-nav__wide"> waiting</span></span>` : '' },
    { id: 'visitors', href: url('admin/visitors'), label: 'Visitors' },
    { id: 'rsvp', href: url('admin/rsvp'), label: 'RSVPs', badge: counts.rsvps ? html`<span class="admin-nav__badge">${counts.rsvps}</span>` : '' },
    { id: 'share', href: url('admin/share'), label: 'Share' },
    { id: 'content', href: url('admin/content'), label: 'Content' },
    { id: 'settings', href: url('admin/settings'), label: 'Settings', badge: maintenance ? html`<span class="admin-nav__badge admin-nav__badge--red">${maintenance === 'soon' ? 'Not open yet' : 'Maintenance on'}</span>` : '' },
  ];
  const links = [{ href: url(), label: 'Website' }, { href: url('album'), label: 'Album' }];
  const body = html`
  ${header({ t: en(), lang: 'en', links, switcher: false })}
  <main class="wrap admin">
    <div class="admin-bar">
      <p class="admin-bar__who">Signed in as ${adminName}</p>
      <form method="post" action="${url('admin/logout')}"><button class="link link--button" type="submit">Sign out</button></form>
    </div>
    <nav class="admin-nav" aria-label="Admin">
      ${tabs.filter(Boolean).map((tab) => html`<a class="admin-nav__link" href="${tab.href}" ${tab.id === section ? html`aria-current="page"` : ''}>${tab.label}${tab.badge || ''}</a>`)}
    </nav>
    ${content}
  </main>`;
  return layout({ t: en(), lang: 'en', title: 'Admin', body, bodyClass: 'page-admin', scripts, styles });
}

export function adminPhotosPage({ adminName, counts, maintenance }) {
  const content = html`
    <div class="admin-section" data-admin data-api="${url('admin/api/photos')}" data-photo="${url('album/photo')}">
      <div class="admin-section__head">
        <div class="segmented admin__tabs" role="group" aria-label="Show">
          ${[['pending', 'Waiting'], ['approved', 'Approved'], ['rejected', 'Hidden']].map(([s, label], i) => html`<button type="button" aria-pressed="${i === 0}" data-status-tab="${s}">
            ${label} <span class="count" data-count="${s}">${counts[s]}</span>
          </button>`)}
        </div>
        <details class="admin-add">
          <summary class="btn btn--outline">Add photos</summary>
          ${uploader(en(), { admin: true, name: adminName })}
        </details>
      </div>
      <p class="muted admin-section__hint">Guests’ photos wait here until an admin approves them. Hiding keeps the photo, nothing is deleted.</p>
      <ul class="admin__list" data-list></ul>
      <p class="muted" hidden data-empty>Nothing here.</p>
      <div class="grid-more"><button type="button" class="btn btn--outline" hidden data-more>Show more</button></div>
    </div>`;
  return adminShell({ section: 'photos', adminName, counts, maintenance, content, scripts: ['js/admin.js'] });
}

export function adminCommentsPage({ adminName, counts, maintenance, social }) {
  const c = social.counts();
  const content = html`
    <div class="admin-section" data-comments-admin data-api="${url('admin/api/comments')}" data-photo="${url('album/photo')}">
      <div class="admin-section__head">
        <div class="segmented admin__tabs" role="group" aria-label="Show">
          ${[['pending', 'Waiting'], ['approved', 'Approved'], ['rejected', 'Hidden']].map(([st, label], i) => html`<button type="button" aria-pressed="${i === 0}" data-status-tab="${st}">
            ${label} <span class="count" data-count="${st}">${c[st]}</span>
          </button>`)}
        </div>
      </div>
      <p class="muted admin-section__hint">Guests’ comments on album photos wait here until an admin approves them. Until then only the guest who wrote one can see it.</p>
      <ul class="comment-admin" data-list></ul>
      <p class="muted" hidden data-empty>Nothing here.</p>
      <div class="grid-more"><button type="button" class="btn btn--outline" hidden data-more>Show more</button></div>
    </div>`;
  return adminShell({ section: 'comments', adminName, counts, maintenance, content, scripts: ['js/admin.js'] });
}

function shareCard({ title, text, link, qr, extra = '', languages = '', shareText }) {
  return html`<section class="share-card">
    <h2 class="share-card__title">${title}</h2>
    <p>${text}</p>
    <img class="share-card__qr" src="${qr}.svg" alt="QR code for ${link}" width="220" height="220">
    <p class="share-card__url"><a class="link" href="${link}" target="_blank" rel="noopener">${link}</a></p>
    ${extra}
    <div class="share-card__actions">
      <button type="button" class="btn btn--outline" data-copy="${link}">Copy link</button>
      <button type="button" class="btn btn--outline" data-share data-share-title="${title}" data-share-text="${shareText}" data-share-url="${link}">Share</button>
    </div>
    ${languages}
    <p class="share-card__downloads">Download QR code: <a class="link" href="${qr}.png?download=1">PNG</a> or <a class="link" href="${qr}.svg?download=1">SVG for printing</a></p>
  </section>`;
}

// The same link with ?lang= on the end opens the site in that language, whatever the guest's phone is set to.
function languageLinks(link, kind) {
  const langs = activeLangs();
  if (langs.length < 2) return '';
  return html`<div class="share-langs">
    <p class="share-langs__h">Opens in one language, whatever the guest’s phone is set to</p>
    <ul class="share-langs__list">
      ${langs.map((code) => {
        const name = LANGUAGES[code].name;
        const href = `${link}?lang=${code}`;
        return html`<li class="share-langs__row">
          <span class="share-langs__name">${name}</span>
          <span class="share-langs__actions">
            <button type="button" class="btn btn--outline btn--small" data-copy="${href}">Copy link</button>
            <button type="button" class="btn btn--outline btn--small" data-share data-share-title="${name}" data-share-text="${dictionaries[code].share[kind]}" data-share-url="${href}">Share</button>
          </span>
        </li>`;
      })}
    </ul>
  </div>`;
}

export function adminSharePage({ adminName, counts, maintenance, share }) {
  const content = html`
    <div class="admin-section share" data-share-section>
      <div class="share__cards">
        ${shareCard({
          title: 'Website',
          text: 'The invitation, the day and how to get there.',
          link: share.site,
          qr: url('admin/qr/site'),
          shareText: 'Our wedding website, with everything for the day:',
          languages: languageLinks(share.site, 'site'),
        })}
        ${shareCard({
          title: 'Photo album',
          text: 'This link and QR code sign guests straight in, no password needed. Put it on the tables at dinner.',
          link: share.album,
          qr: url('admin/qr/album'),
          extra: html`<p class="share-card__password">Password: <strong>${share.albumPassword}</strong>
            <button type="button" class="link link--button" data-copy="${share.albumPassword}">Copy password</button></p>`,
          languages: languageLinks(share.album, 'album'),
          shareText: `Add your photos from our wedding here. If it asks, the password is ${share.albumPassword}.`,
        })}
      </div>
      <p class="muted">Changing the album password turns off the old album link and QR code. Download new ones afterwards.</p>
      <p class="share__status" role="status" aria-live="polite" data-share-status></p>
    </div>`;
  return adminShell({ section: 'share', adminName, counts, maintenance, content, scripts: ['js/admin.js'] });
}

const longDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });

// ---- Admin page furniture: sub-pages, tips and panels ----

// Sub-page links above a page's content, like Content → Home page.
function subNav(label, items, current) {
  return html`<nav class="subnav" aria-label="${label}">
    ${items.map((x) => html`<a class="subnav__item" href="${x.href}" ${x.id === current ? html`aria-current="page"` : ''}>${x.title}</a>`)}
  </nav>`;
}

// The page's form on the left and a short "what this is for" beside it (above it on phones).
function withTips(tips, main) {
  return html`<div class="apage">
    <div class="apage__main">${main}</div>
    ${tips?.length ? html`<details class="tips" open data-tips>
      <summary class="tips__h">Good to know</summary>
      <ul class="tips__list">${tips.map((tip) => html`<li>${tip}</li>`)}</ul>
    </details>` : ''}
  </div>`;
}

// A titled block on a page, separated by a rule.
function panel(id, title, body, intro = '') {
  return html`<section class="panel" id="${id}" aria-labelledby="${id}-h">
    <h2 class="panel__h" id="${id}-h">${title}</h2>
    ${intro ? html`<p class="panel__intro">${intro}</p>` : ''}
    ${body}
  </section>`;
}

// A small form the admin script posts as JSON. `confirm` asks before sending.
// `confirm` is { title, text, action, danger } for a dialog before sending.
function apiForm({ api, button, fields, confirm = null, reload = true }) {
  return html`<form class="aform" data-api-form data-api="${api}" ${confirmAttrs(confirm)} ${reload ? 'data-reload' : ''}>
    ${fields}
    <div class="aform__actions">
      <button class="btn btn--red btn--small" type="submit">${button}</button>
      <p class="aform__status" role="status" aria-live="polite" data-status></p>
    </div>
  </form>`;
}

// The admin script reads these to ask before a form is sent (public/js/dialog.js).
const confirmAttrs = (cf) => (cf ? html`data-confirm="${cf.text}" data-confirm-title="${cf.title}" data-confirm-action="${cf.action}" ${cf.danger ? 'data-danger' : ''}` : '');

let fieldId = 0;
function aField(label, name, { type = 'text', value = '', hint = '', autocomplete = 'off', required = true, placeholder = '' } = {}) {
  const id = `af${++fieldId}`;
  return html`<div class="cfield">
    <label class="cfield__label" for="${id}">${label}</label>
    ${hint ? html`<p class="cfield__hint" id="${id}-hint">${hint}</p>` : ''}
    <input class="cfield__input" id="${id}" name="${name}" type="${type}" value="${value}" autocomplete="${autocomplete}"
      ${placeholder ? html`placeholder="${placeholder}"` : ''} ${hint ? html`aria-describedby="${id}-hint"` : ''} ${required ? 'required' : ''}>
  </div>`;
}
const currentPassword = () => aField('Your current password', 'current', { type: 'password', autocomplete: 'current-password', hint: 'To check it’s really you.' });

// ---- Settings: five short pages ----

const SETTINGS_PAGES = [
  { id: 'wedding', title: 'Wedding' },
  { id: 'look', title: 'Look' },
  { id: 'languages', title: 'Languages' },
  { id: 'people', title: 'People' },
  { id: 'website', title: 'Website' },
];
export const SETTINGS_PAGE_IDS = SETTINGS_PAGES.map((p) => p.id);
// The schema sections edited in Settings rather than on the Content pages.
export const SETTINGS_SECTIONS = ['languages', 'details', 'look', 'sections'];

function peoplePanel(adminId) {
  return panel('admins', 'Admins', html`
    <ul class="people">
      ${accounts.admins().map((a) => html`<li class="people__row">
        <span class="people__avatar" aria-hidden="true">${[...a.name][0]}</span>
        <div class="people__who">
          <p class="people__name">${a.name}${a.id === adminId ? html` <span class="people__you">you</span>` : ''}</p>
          <p class="people__since">Added ${longDate(a.createdAt)}</p>
        </div>
        <div class="people__actions">
          <details class="disclose">
            <summary class="disclose__btn">Rename</summary>
            ${apiForm({ api: url(`admin/api/admins/${a.id}`), button: 'Save name', fields: aField('Name', 'name', { value: a.name }) })}
          </details>
          <details class="disclose">
            <summary class="disclose__btn">Password</summary>
            ${apiForm({ api: url(`admin/api/admins/${a.id}`), button: 'Save password', fields: html`
              ${aField(a.id === adminId ? 'Your new password' : `New password for ${a.name}`, 'password', { type: 'password', autocomplete: 'new-password', hint: 'At least 10 characters. A few random words work well.' })}
              ${currentPassword()}` })}
          </details>
          ${a.id !== adminId ? html`<form data-api-form data-api="${url(`admin/api/admins/${a.id}/remove`)}" data-reload
            ${confirmAttrs({ title: `Remove ${a.name}?`, text: 'They won’t be able to sign in any more. Photos and comments they approved stay as they are.', action: `Remove ${a.name}`, danger: true })}>
            <button class="disclose__btn disclose__btn--danger" type="submit">Remove</button>
            <p class="aform__status" role="status" data-status></p>
          </form>` : ''}
        </div>
      </li>`)}
    </ul>
    <details class="disclose disclose--add">
      <summary class="btn btn--outline btn--small">Add an admin</summary>
      ${apiForm({ api: url('admin/api/admins'), button: 'Add admin', fields: html`
        ${aField('Their name', 'name', { hint: 'Shown next to the photos and comments they approve.' })}
        ${aField('A password for them', 'password', { type: 'password', autocomplete: 'new-password', hint: 'At least 10 characters. Tell them it; they can change it once they’ve signed in.' })}
        ${currentPassword()}` })}
    </details>
    <form class="signout-all" data-api-form data-api="${url('admin/api/sign-out-everyone')}" data-reload
      ${confirmAttrs({ title: 'Sign everyone out?', text: 'Every admin is signed out on every phone and computer, except you here. Use it after a phone is lost or a login was shared. Guests stay signed in.', action: 'Sign everyone out', danger: true })}>
      <button class="disclose__btn" type="submit">Sign out all other devices</button>
      <p class="aform__status" role="status" data-status></p>
    </form>`, 'Everyone here can sign in and change anything. Each person has their own password.');
}

function albumPanel() {
  return panel('album-password', 'Album password', html`
    <p class="bigvalue">${accounts.albumPassword}</p>
    <details class="disclose">
      <summary class="disclose__btn">Change it</summary>
      ${apiForm({
        api: url('admin/api/album-password'), button: 'Change password',
        confirm: { title: 'Change the album password?', text: 'The old password, album link and QR codes stop working, and guests who are signed in will need the new one.', action: 'Change password', danger: true },
        fields: html`${aField('New album password', 'password', { hint: 'Easy to type from an invitation. At least 4 characters.' })}${currentPassword()}`,
      })}
    </details>`, 'What guests type to see and add photos. Capitals and spaces don’t matter.');
}

function addressPanel(publicUrl) {
  return panel('address', 'Website address', publicUrl.env
    ? html`<p class="bigvalue">${publicUrl.env}</p><p class="muted">Set on the server with PUBLIC_URL. Change it in the server’s .env file.</p>`
    : apiForm({ api: url('admin/api/address'), button: 'Save address', fields: aField('Address', 'url', { type: 'url', value: publicUrl.saved, required: false, placeholder: publicUrl.detected, hint: `Leave it blank to use the address you’re on now (${publicUrl.detected}).` }) }),
  'Used in the share links and QR codes, so it should be the address guests type.');
}

function maintenancePanel(maintenance, launched, launchPing) {
  if (!launched) {
    return html`<section class="panel launch" id="maintenance" aria-labelledby="maint-h" data-maintenance data-api="${url('admin/api/maintenance')}">
      <h2 class="panel__h" id="maint-h">Open your website</h2>
      <p class="maintenance-admin__state">Not open yet. Guests see a “Coming soon” page in their language, so nobody sees the example text while you write your own.</p>
      <p class="panel__intro">When your text, photo and details are ready, open it. You can still change anything afterwards.</p>
      ${launchPing ? html`<fieldset class="cchoice launch__ping">
        <legend class="cfield__label">Say hello to the maker <span class="muted">(optional)</span></legend>
        <label class="cchoice__item"><input type="checkbox" name="launchPing" checked data-launch-ping> Let the maker know a new wedding website went live</label>
        <p class="cfield__hint">Sent once, when you open the website: the app version, how many languages you have, and a random number. Nothing about you or your guests.</p>
        <label class="cchoice__item"><input type="checkbox" name="shareAddress" data-share-address> Also share our website’s address</label>
        <p class="cfield__hint">Only so the maker can see the real weddings it’s used for, and feel proud. It’s never published or passed on.</p>
      </fieldset>` : ''}
      <button type="button" class="btn btn--red" data-maintenance-toggle data-on="true" data-launch>Open the website to guests</button>
    </section>`;
  }
  return html`<section class="panel maintenance-admin ${maintenance ? 'is-on' : ''}" id="maintenance" aria-labelledby="maint-h" data-maintenance data-api="${url('admin/api/maintenance')}">
    <h2 class="panel__h" id="maint-h">Maintenance mode</h2>
    <p class="maintenance-admin__state">${maintenance
      ? 'On. Guests see a “Back soon” page in their language. Admins can still use the whole site.'
      : 'Off. The website is open to guests.'}</p>
    <p class="panel__intro">Use it while you change things, so guests don’t see half-finished pages. It stays on until you turn it off.</p>
    <button type="button" class="btn ${maintenance ? 'btn--outline' : 'btn--red'} btn--small" data-maintenance-toggle data-on="${maintenance}">
      ${maintenance ? 'Turn off and reopen the website' : 'Turn on maintenance mode'}
    </button>
  </section>`;
}

function mailPanel(mail) {
  const kinds = [['photos', 'New photos waiting for approval'], ['comments', 'New comments'], ['rsvps', 'RSVP replies']];
  const when = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
  return panel('email', 'Email notifications', html`
    ${mail.lastError ? html`<p class="setup__error" role="status">The last email didn’t send: ${mail.lastError}</p>`
      : mail.lastSent ? html`<p class="muted">Last email sent ${when(mail.lastSent)}.</p>` : ''}
    ${apiForm({ api: url('admin/api/mail'), button: 'Save', fields: html`
      <fieldset class="cchoice">
        <legend class="cfield__label">Email me about</legend>
        ${kinds.map(([id, label]) => html`<label class="cchoice__item"><input type="checkbox" name="kind_${id}" value="on" ${mail.kinds?.[id] !== false ? 'checked' : ''}> ${label}</label>`)}
      </fieldset>
      <fieldset class="cchoice">
        <legend class="cfield__label">How often</legend>
        <div class="chips">
          <label class="chip"><input type="radio" name="mode" value="batch" ${mail.mode !== 'daily' ? 'checked' : ''}><span>Soon after, at most every 15 minutes</span></label>
          <label class="chip"><input type="radio" name="mode" value="daily" ${mail.mode === 'daily' ? 'checked' : ''}><span>Once a day, at 8:00</span></label>
        </div>
      </fieldset>
      ${aField('Send to', 'to', { value: mail.to, required: false, hint: 'Your email addresses, separated by commas. Up to 5.' })}
      <h3 class="cform__h">Your email service</h3>
      <p class="cfield__hint">The details your email provider gives for sending from apps (SMTP). With Gmail, turn on 2-step verification and make an app password; the server is smtp.gmail.com and the port 587.</p>
      ${aField('Server', 'host', { value: mail.host, required: false, placeholder: 'smtp.gmail.com' })}
      ${aField('Port', 'port', { type: 'number', value: String(mail.port || 587), required: false, hint: 'Usually 587, or 465.' })}
      ${aField('Username', 'user', { value: mail.user, required: false, autocomplete: 'off' })}
      ${aField('Password', 'pass', { type: 'password', required: false, autocomplete: 'new-password', placeholder: mail.hasPassword ? 'Saved. Leave blank to keep it.' : '' })}
      ${aField('From address', 'from', { type: 'email', value: mail.from, required: false, hint: 'Usually the same as the username.' })}` })}
    <div class="aform__actions">
      <form data-api-form data-api="${url('admin/api/mail/test')}">
        <button class="btn btn--outline btn--small" type="submit">Send a test email</button>
        <p class="aform__status" role="status" data-status></p>
      </form>
      ${mail.host ? html`<form data-api-form data-api="${url('admin/api/mail/remove')}" data-reload ${confirmAttrs({ title: 'Turn off email notifications?', text: 'The email service details are forgotten. You can set them up again any time.', action: 'Turn off', danger: true })}>
        <button class="disclose__btn disclose__btn--danger" type="submit">Turn off and forget</button>
        <p class="aform__status" role="status" data-status></p>
      </form>` : ''}
    </div>`, 'Optional. Emails go only to the addresses here, never to guests. Without them, check the admin pages now and then.');
}

function backupPanel() {
  return panel('backup', 'Backup', html`
    <p><a class="btn btn--outline btn--small" href="${url('admin/backup.zip')}" download>Download a backup</a></p>`,
  'Everything in one file: photos, text, comments, settings and logins. Keep a copy somewhere safe, especially after the wedding.');
}

function coverPanel(cover, custom) {
  return html`<section class="panel" id="cover" aria-labelledby="cover-h" data-cover data-api="${url('admin/api/cover')}">
    <h2 class="panel__h" id="cover-h">Cover photo</h2>
    <p class="panel__intro">The big photo on the home page. A landscape photo works best; the top and bottom are trimmed on phones.</p>
    <div class="cover-admin">
      ${cover ? html`<img class="cover-admin__img" src="${cover.src}" alt="The current cover photo" width="${cover.width}" height="${cover.height}">`
        : html`<div class="cover-admin__empty">No cover photo. The home page shows your names on their own.</div>`}
      <div class="aform__actions">
        <button type="button" class="btn btn--outline btn--small" data-cover-choose>${cover ? 'Choose a different photo' : 'Choose a photo'}</button>
        ${custom ? html`<button type="button" class="disclose__btn disclose__btn--danger" data-cover-remove>Remove</button>` : ''}
        <p class="aform__status" role="status" aria-live="polite" data-status></p>
      </div>
    </div>
    <input class="visually-hidden" type="file" accept="image/*" data-cover-file tabindex="-1" aria-hidden="true">
  </section>`;
}

// Colour swatches that save as soon as one is picked. The preview shows the names and a button in that colour.
function colourPanel(siteContent) {
  const current = c.accent || DEFAULT_ACCENT;
  const custom = isHex(current) ? current : '';
  return panel('colour', 'Colour and fonts', html`
    <form class="cform" data-content-form data-autosave data-reload data-api="${url('admin/api/content/look')}" novalidate>
      <div class="swatches" role="radiogroup" aria-label="Colour">
        ${Object.entries(PRESETS).map(([id, p]) => html`<label class="swatch">
          <input type="radio" name="accent" data-key="accent" value="${id}" ${current === id ? 'checked' : ''}>
          <span class="swatch__chip" data-color="${p.accent}"></span>
          <span class="swatch__name">${p.name}</span>
        </label>`)}
        <label class="swatch">
          <input type="radio" name="accent" data-key="accent" value="${custom || '#5B3A8E'}" ${custom ? 'checked' : ''} data-custom-radio>
          <span class="swatch__chip swatch__chip--custom" data-color="${custom || '#5B3A8E'}"><input type="color" value="${custom || '#5B3A8E'}" aria-label="Pick your own colour" data-custom-color></span>
          <span class="swatch__name">Your own</span>
        </label>
      </div>
      ${fontCards(c.font)}
      <div class="accent-preview" data-accent-preview data-color="${palette(current).accent}" aria-hidden="true">
        <p class="accent-preview__names">${c.names[0]} &amp; ${c.names[1]}</p>
        <p class="accent-preview__date">${c.dateShort}</p>
        <span class="accent-preview__btn">Open the album</span>
      </div>
      <p class="cform__status" role="status" aria-live="polite" data-form-status>${savedLine(siteContent.saved('look'))}</p>
    </form>`, 'The colour is used for the names, buttons and the album banner, and every one keeps white text easy to read. Languages in other scripts, like Thai, get a matching font automatically.');
}

// One card per font pair, each showing the couple's names in it. The page loads every pair to show them.
function fontCards(current) {
  return html`<fieldset class="cchoice">
    <legend class="cfield__label">Fonts</legend>
    <div class="fontcards">${Object.entries(FONTS).map(([id, f]) => html`<label class="fontcard">
      <input type="radio" name="font" data-key="font" value="${id}" ${(current || DEFAULT_FONT) === id ? 'checked' : ''}>
      <span class="fontcard__names" data-font="${f.display}">${c.names[0]} &amp; ${c.names[1]}</span>
      <span class="fontcard__text" data-font="${f.text}">We’d love you to join us.</span>
      <span class="fontcard__name">${f.name} <small>${f.display} and ${f.text}</small></span>
    </label>`)}</div>
  </fieldset>`;
}
const allFontsUrl = () => `https://fonts.googleapis.com/css2?${Object.values(FONTS).flatMap((f) => f.families).map((x) => `family=${x}`).join('&')}&display=swap`;

function sectionsPanel(siteContent) {
  const s = section('sections');
  return panel('sections', 'Sections', html`
    <form class="cform" data-content-form data-autosave data-api="${url('admin/api/content/sections')}" novalidate>
      <ul class="switches">
        ${s.fields.map((f) => html`<li class="switch-row">
          <label class="switch-row__label" for="sw-${f.key}">${f.label}<span class="switch-row__hint">${f.hint}</span></label>
          <input class="switch" type="checkbox" role="switch" id="sw-${f.key}" data-key="${f.key}" value="on" ${siteContent.value(f) !== false ? 'checked' : ''}>
        </li>`)}
      </ul>
      <p class="cform__status" role="status" aria-live="polite" data-form-status>${savedLine(siteContent.saved('sections'))}</p>
    </form>`, 'Switch off the parts you don’t need. Their text is kept, so you can switch them back on later.');
}

function languagesPanel(siteContent) {
  const custom = Object.entries(LANGUAGES).filter(([, l]) => l.custom);
  return html`${panel('languages', 'Languages', html`
    <form class="cform" data-content-form data-reload data-api="${url('admin/api/content/languages')}" novalidate>
      <fieldset class="cchoice">
        <legend class="cfield__label">On the website</legend>
        <p class="cfield__hint">Pick up to three.</p>
        <div class="langcards">
          ${Object.entries(LANGUAGES).map(([id, l]) => html`<label class="langcard">
            <input type="checkbox" data-key="langs" value="${id}" ${c.langs.includes(id) ? 'checked' : ''}>
            <span class="langcard__native" lang="${id}">${l.label}</span>
            <span class="langcard__en">${l.name}${l.custom ? ' · added by you' : ''}</span>
          </label>`)}
        </div>
      </fieldset>
      <fieldset class="cchoice">
        <legend class="cfield__label">Main language</legend>
        <p class="cfield__hint">For guests whose phone is in a language the website doesn’t have, and for any text you haven’t translated.</p>
        <div class="chips">
          ${Object.entries(LANGUAGES).map(([id, l]) => html`<label class="chip">
            <input type="radio" name="mainLang" data-key="mainLang" value="${id}" ${c.mainLang === id ? 'checked' : ''}><span>${l.name}</span></label>`)}
        </div>
      </fieldset>
      <div class="cform__bar">
        <button class="btn btn--red" type="submit">Save</button>
        <p class="cform__status" role="status" aria-live="polite" data-form-status>${savedLine(siteContent.saved('languages'))}</p>
      </div>
    </form>`, 'Guests switch between these at the top of every page, and get their phone’s language automatically when it’s one of them.')}
  ${panel('add-language', 'Add another language', html`
    ${apiForm({ api: url('admin/api/languages/add'), button: 'Add language', fields: aField('Language code', 'code', { placeholder: 'th', hint: 'Two letters, like th for Thai, de for German or es for Spanish. Its name fills in by itself.' }) })}
    ${custom.length ? html`<ul class="people">${custom.map(([id, l]) => html`<li class="people__row">
      <span class="people__avatar" aria-hidden="true">${l.short}</span>
      <div class="people__who"><p class="people__name" lang="${id}">${l.label}</p><p class="people__since">${l.name}</p></div>
      <div class="people__actions">
        <a class="disclose__btn" href="${url('admin/content')}?section=interface">Write its text</a>
        <form data-api-form data-api="${url(`admin/api/languages/${id}/remove`)}" data-reload ${confirmAttrs({ title: `Remove ${l.name}?`, text: `Everything written in ${l.name} is deleted. Download its language file first if you might want it again.`, action: `Remove ${l.name}`, danger: true })}>
          <button class="disclose__btn disclose__btn--danger" type="submit">Remove</button>
          <p class="aform__status" role="status" data-status></p>
        </form>
      </div>
    </li>`)}</ul>` : ''}`, 'A language you add starts empty. Write its text on the Content pages (each box gets a line for it), or upload a translated file below. Anything left empty shows the main language.')}
  ${panel('language-files', 'Language files', html`
    <ol class="steps">
      <li>Download the file for a language you’ve already written, like English.</li>
      <li>Translate it. An AI chat does this well: ask it to translate the text into your language, keeping every key on the left and words in {curly brackets} exactly as they are.</li>
      <li>Upload the translated file to your language.</li>
    </ol>
    <ul class="langfiles">${Object.entries(LANGUAGES).map(([id, l]) => html`<li class="langfiles__row" data-langfile data-api="${url(`admin/api/text/${id}`)}">
      <span class="langfiles__name">${l.name}</span>
      <a class="disclose__btn" href="${url(`admin/text/${id}.json`)}" download>Download</a>
      <button type="button" class="disclose__btn" data-langfile-choose>Upload</button>
      <input class="visually-hidden" type="file" accept=".json,application/json" data-langfile-input tabindex="-1" aria-hidden="true">
      <p class="aform__status langfiles__status" role="status" aria-live="polite" data-status></p>
    </li>`)}</ul>`, 'Each file holds all of a language’s text: yours and the website’s own buttons and messages. Uploading replaces that language’s text, and the previous version is kept, so a mistake can be undone.')}`;
}

const SETTINGS_TIPS = {
  wedding: [
    'The wedding date also decides when the album changes from “Our album” to “Thank you”.',
    'Contacts appear under Questions on The day page. Leave an email blank to hide it.',
    'The text on each page is under Content.',
  ],
  look: [
    'Colour changes show on every page straight away.',
    'Photos from your phone are turned the right way up, and their location data is removed.',
    'Switching a section off hides it from guests and from the menu. Nothing is deleted.',
  ],
  languages: [
    'A blank translation shows the main language, so you can add translations bit by bit.',
    'Turning a language off keeps its text, ready for if you turn it back on.',
    'The Share page has links that open the website in each language, whatever the guest’s phone is set to.',
  ],
  people: [
    'Sign-in is by password alone, so everyone needs a different one.',
    'Changing the album password stops the old album link and QR codes working. Download new ones from Share.',
    'Forgotten every password? Whoever runs the server can reset one: see the README.',
  ],
  website: [
    'Email notifications are optional: save your email service, then send a test.',
    'Turn on maintenance mode before big changes, and off again when you’re done.',
    'Download a backup after the wedding, once guests have added their photos.',
  ],
};

// ---- The maker's "buy me a coffee" link (admins only, see supportFor in server.js) ----

// A coffee cup in the accent colour with steam rising (CSS only; still under reduced motion). Decorative: the link
// text says what it is.
const cupIcon = html`<svg class="cup" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
  <g class="cup__steam"><path class="cup__wisp" d="M11.5 11.5c-1.6-1.8 1.6-3.2 0-5"/><path class="cup__wisp" d="M16 11.5c-1.6-1.8 1.6-3.2 0-5"/><path class="cup__wisp" d="M20.5 11.5c-1.6-1.8 1.6-3.2 0-5"/></g>
  <g class="cup__body"><path d="M6 15h18v4.5a7.5 7.5 0 0 1-7.5 7.5h-3A7.5 7.5 0 0 1 6 19.5V15Z"/><path d="M24 17h1.5a3 3 0 0 1 0 6h-2.3"/></g>
</svg>`;
const supportLink = (s, text) => html`<a class="link link--inline" href="${s.url}" target="_blank" rel="noopener noreferrer">${text}<span class="visually-hidden"> ${s.t.newTab}</span></a>`;

// One quiet line under "Your website is ready".
function supportNote(s) {
  if (!s?.on) return '';
  const [before, after = ''] = s.t.setup.split('{link}');
  return html`<p class="support support--note" lang="${s.lang}" data-support>${cupIcon}<span>${before}${supportLink(s, s.t.setupLink)}${after}</span></p>`;
}

// "Made by … · Buy me a coffee" at the foot of the Settings pages.
function supportFoot(s) {
  if (!s?.on) return '';
  return html`<p class="support support--foot" lang="${s.lang}" data-support>${s.maker ? html`<span>${fill(s.t.madeBy, { name: s.maker })}</span><span aria-hidden="true">·</span>` : ''}${cupIcon}${supportLink(s, s.t.coffee)}</p>`;
}

// Settings → Website: the switch that hides both lines. Not shown at all without SUPPORT_URL.
function supportPanel(s) {
  if (!s) return '';
  return html`<section class="panel" id="support" aria-labelledby="support-h" lang="${s.lang}">
    <h2 class="panel__h" id="support-h">${s.t.panelTitle}</h2>
    <form class="cform" data-content-form data-autosave data-reload data-api="${url('admin/api/support')}" novalidate>
      <ul class="switches">
        <li class="switch-row">
          <label class="switch-row__label" for="sw-support">${s.t.switchLabel}<span class="switch-row__hint">${s.t.switchHint}</span></label>
          <input class="switch" type="checkbox" role="switch" id="sw-support" data-key="showSupport" value="on" ${s.on ? 'checked' : ''}>
        </li>
      </ul>
      <p class="cform__status" role="status" aria-live="polite" data-form-status></p>
    </form>
  </section>`;
}

export function adminSettingsPage({ adminName, counts, maintenance, launched, launchPing, siteContent, adminId, cover, coverCustom, publicUrl, welcome, settingsPage, mail, support }) {
  const pageId = SETTINGS_PAGE_IDS.includes(settingsPage) ? settingsPage : 'wedding';
  const pages = {
    wedding: () => panel('details', 'Wedding details', contentForm(section('details'), siteContent)),
    look: () => html`${colourPanel(siteContent)}${coverPanel(cover, coverCustom)}${sectionsPanel(siteContent)}`,
    languages: () => languagesPanel(siteContent),
    people: () => html`${peoplePanel(adminId)}${albumPanel()}`,
    website: () => html`${launched ? '' : maintenancePanel(maintenance, launched, launchPing)}${addressPanel(publicUrl)}${mailPanel(mail)}${launched ? maintenancePanel(maintenance, launched) : ''}${backupPanel()}${supportPanel(support)}`,
  };
  const content = html`
    <div class="admin-section settings">
      ${welcome ? html`<div class="welcome-note" role="status">
        <h2 class="panel__h">Your website is ready</h2>
        <ol class="welcome-note__list">
          <li>Write your own text on the <a class="link link--inline" href="${url('admin/content')}">Content</a> pages. They start with example text.</li>
          <li>Add your partner on <a class="link link--inline" href="${url('admin/settings')}?page=people">Settings → People</a>, so they have their own login.</li>
          <li>When you’re happy, get your links and QR codes from <a class="link link--inline" href="${url('admin/share')}">Share</a>.</li>
          <li>Open the website to guests in <a class="link link--inline" href="${url('admin/settings')}?page=website">Settings → Website</a>. Until then they see “Coming soon”.</li>
        </ol>
        ${supportNote(support)}
      </div>` : ''}
      ${subNav('Settings', SETTINGS_PAGES.map((p) => ({ ...p, href: `${url('admin/settings')}?page=${p.id}` })), pageId)}
      ${withTips(SETTINGS_TIPS[pageId], pages[pageId]())}
      ${supportFoot(support)}
      ${versionFoot()}
    </div>`;
  return adminShell({ section: 'settings', adminName, counts, maintenance, content, scripts: ['js/admin.js'], styles: pageId === 'look' ? [allFontsUrl()] : [] });
}

// "Version 1.0.0 · What's new" at the very foot of the Settings pages, for every admin.
function versionFoot() {
  return html`<p class="version-foot">${config.version ? html`<span>Version ${config.version}</span><span aria-hidden="true">·</span>` : ''}<a class="link link--inline" href="${url('admin/whats-new')}">What’s new</a></p>`;
}

// ---- What's new: the releases in CHANGELOG.md (see changelog.js) ----

export function adminWhatsNewPage({ adminName, counts, maintenance }) {
  const entries = changelog();
  const intro = html`What changed in each version of Wedding website, newest first.${config.version ? html` This website runs version ${config.version}.` : ''}`;
  const body = entries.length
    ? html`<ol class="releases">${entries.map((e) => {
      const id = e.version || e.date;
      return html`<li class="release" id="${id}" aria-labelledby="${id}-h">
        <h3 class="release__h" id="${id}-h">${e.version ? html`<span class="release__version">${e.version}</span>` : ''}<time class="release__date" datetime="${e.date}">${changelogDate(e.date)}</time></h3>
        ${e.for ? html`<p class="release__for">For: ${e.for}</p>` : ''}
        <ul class="release__list">${e.items.map((item) => html`<li>${item}</li>`)}</ul>
      </li>`;
    })}</ol>`
    : html`<p class="muted">Nothing to show yet.</p>`;
  const content = html`
    <div class="admin-section settings">
      ${withTips([
        html`Newer versions are listed on <a class="link link--inline" href="${PROJECT_URL}/blob/main/CHANGELOG.md" target="_blank" rel="noopener noreferrer">GitHub<span class="visually-hidden"> (opens in a new tab)</span></a>.`,
        html`To update, follow <a class="link link--inline" href="${PROJECT_URL}#looking-after-it" target="_blank" rel="noopener noreferrer">Looking after it<span class="visually-hidden"> (opens in a new tab)</span></a> in the guide. Your text and photos stay as they are.`,
      ], panel('whats-new', 'What’s new', body, intro))}
    </div>`;
  return adminShell({ section: 'settings', adminName, counts, maintenance, content });
}

// ---- Content editor ----
// Every translated field shows each of the website's languages together, so none gets forgotten.

const INPUT_TYPES = { url: 'url', email: 'email', date: 'date', time: 'time' };

// `guide` is the main language's text, shown faintly in an empty translation box.
function editorInput(f, value, { lang, label, guide = '' }) {
  const type = f.type || 'text';
  const attrs = html`class="cfield__input" data-key="${f.key}" ${lang ? html`data-lang="${lang}" lang="${lang}"` : ''} aria-label="${label}"`;
  if (type === 'textarea' || type === 'lines') {
    const text = Array.isArray(value) ? value.join('\n') : value || '';
    const rows = Math.min(14, Math.max(2, Math.ceil(text.length / 64) + text.split('\n').length - 1));
    const hint = Array.isArray(guide) ? guide.join('\n') : guide;
    return html`<textarea ${attrs} rows="${rows}" maxlength="4000" ${hint ? html`placeholder="${hint}"` : ''}>${text}</textarea>`;
  }
  return html`<input ${attrs} type="${INPUT_TYPES[type] || 'text'}" value="${value ?? ''}" maxlength="300" ${f.required && !lang ? 'required' : ''}
    ${type === 'url' ? html`placeholder="https://" inputmode="url"` : guide ? html`placeholder="${guide}"` : ''} autocomplete="off">`;
}

function editorField(f, value) {
  const langs = activeLangs();
  if (f.type === 'dateStyle') {
    return html`<fieldset class="cchoice">
      <legend class="cfield__label">${f.label}</legend>
      <div class="chips">${Object.entries(DATE_STYLES).map(([id, d]) => html`<label class="chip">
        <input type="radio" name="dateStyle" data-key="${f.key}" value="${id}" ${(value || DEFAULT_DATE_STYLE) === id ? 'checked' : ''}><span>${d.name}${d.hint ? html` <small>${d.hint}</small>` : ''}</span></label>`)}</div>
    </fieldset>`;
  }
  if (f.type === 'toggle') {
    return html`<div class="switch-row">
      <label class="switch-row__label" for="sw-${f.key}">${f.label}${f.hint ? html`<span class="switch-row__hint">${f.hint}</span>` : ''}</label>
      <input class="switch" type="checkbox" role="switch" id="sw-${f.key}" data-key="${f.key}" value="on" ${value !== false ? 'checked' : ''}>
    </div>`;
  }
  return html`<div class="cfield">
    <p class="cfield__label">${f.label}</p>
    ${f.hint ? html`<p class="cfield__hint">${f.hint}</p>` : ''}
    ${f.shared
      ? editorInput(f, value, { label: f.label })
      : langs.length === 1 ? editorInput(f, value?.[langs[0]], { lang: langs[0], label: f.label })
      : html`<div class="cfield__langs">${langs.map((l, i) => html`<label class="cfield__lang">
          <span class="cfield__tag" aria-hidden="true">${LANGUAGES[l].short}</span>
          ${editorInput(f, value?.[l], { lang: l, label: `${f.label}, ${LANGUAGES[l].name}`, guide: i > 0 ? value?.[langs[0]] : '' })}
        </label>`)}</div>`}
  </div>`;
}

// A one-line summary of a list item for its folded card, like "12:30 Ceremony".
function rowSummary(g, row) {
  const main = activeLangs()[0];
  const parts = g.fields.slice(0, 2).map((f) => (f.shared ? row[f.key] : row[f.key]?.[main])).map((v) => (Array.isArray(v) ? v[0] : v)).filter(Boolean);
  return parts.join(' · ');
}

function groupRow(g, row, i, { open = false } = {}) {
  return html`<li class="cgroup__row" data-row>
    <details class="cgroup__card" ${open ? 'open' : ''}>
      <summary class="cgroup__summary">
        <span class="cgroup__n" data-row-n>${g.item} ${i + 1}</span>
        <span class="cgroup__title" data-row-title>${rowSummary(g, row)}</span>
      </summary>
      <div class="cgroup__body">
        ${g.fields.map((f) => editorField(f, row[f.key]))}
        <div class="cgroup__tools">
          <button type="button" class="disclose__btn" data-move-up>Move up</button>
          <button type="button" class="disclose__btn disclose__btn--danger" data-remove-row>Remove ${g.item.toLowerCase()}</button>
        </div>
      </div>
    </details>
  </li>`;
}

function editorGroup(g, siteContent) {
  const blank = Object.fromEntries(g.fields.map((f) => [f.key, f.shared ? '' : {}]));
  return html`<fieldset class="cgroup" data-group="${g.group}" data-item="${g.item}">
    <legend class="cgroup__label">${g.label}</legend>
    <ol class="cgroup__rows" data-rows>${siteContent.rows(g).map((row, i) => groupRow(g, row, i))}</ol>
    <template data-row-template>${groupRow(g, blank, 0, { open: true })}</template>
    <button type="button" class="btn btn--outline btn--small" data-add-row>Add ${g.item.toLowerCase()}</button>
  </fieldset>`;
}

function savedLine(saved) {
  if (!saved) return '';
  const at = new Date(saved.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
  return `Last saved by ${saved.by === 'setup' ? 'the setup wizard' : accounts.name(saved.by)}, ${at.replace(',', ' at')}.`;
}

function contentForm(s, siteContent) {
  return html`<form class="cform" data-content-form data-api="${url(`admin/api/content/${s.id}`)}" novalidate>
    ${s.intro ? html`<p class="panel__intro">${s.intro}</p>` : ''}
    ${s.fields.map((f) => (f.heading ? html`<h3 class="cform__h">${f.heading}</h3>`
      : f.group ? editorGroup(f, siteContent) : editorField(f, siteContent.value(f))))}
    <div class="cform__bar">
      <button class="btn btn--red" type="submit">Save</button>
      <p class="cform__status" role="status" aria-live="polite" data-form-status>${savedLine(siteContent.saved(s.id))}</p>
    </div>
  </form>`;
}

function editorTips() {
  const names = activeLangs().map((l) => LANGUAGES[l].name);
  const langTip = names.length === 1
    ? `The website is in ${names[0]} only. Add languages in Settings → Languages.`
    : `Each field is in ${names.slice(0, -1).join(', ')} and ${names.at(-1)}. Leave a translation blank and guests see the ${names[0]}.`;
  return [langTip, 'Changes show on the website as soon as you save. The last 50 versions are kept on the server.'];
}

export function adminContentPage({ adminName, counts, maintenance, siteContent, contentSection }) {
  const s = section(contentSection);
  const items = SECTIONS.filter((x) => !SETTINGS_SECTIONS.includes(x.id)).map((x) => ({ id: x.id, title: x.title, href: `${url('admin/content')}?section=${x.id}` }));
  const content = html`
    <div class="admin-section editor">
      ${subNav('Pages to edit', items, s.id)}
      ${withTips([...(s.tips || []), ...editorTips()], html`<h2 class="panel__h">${s.title}</h2>${contentForm(s, siteContent)}`)}
    </div>`;
  return adminShell({ section: 'content', adminName, counts, maintenance, content, scripts: ['js/admin.js'] });
}

// ---- RSVPs: the guest list, replies and the open form ----

function eventChecks(main, chosen, name = 'events') {
  return html`<div class="evchecks">${main.timeline.map((e, i) => html`<label class="chip chip--check">
    <input type="checkbox" name="${name}" value="${i}" ${chosen.includes(i) ? 'checked' : ''}><span>${c.times[i] ? html`<b>${c.times[i]}</b> ` : ''}${e.title}</span>
  </label>`)}</div>`;
}

function replyStatus(reply) {
  if (!reply) return html`<span class="reply__badge is-wait">Waiting</span>`;
  return reply.attending ? html`<span class="reply__badge is-yes">Coming · ${reply.party || 1}</span>` : html`<span class="reply__badge is-no">Can’t come</span>`;
}

function replyDetails(reply, main) {
  if (!reply) return '';
  return html`
    ${reply.attending && reply.events?.length ? html`<p class="reply__line"><span>Joining</span> ${reply.events.map((i) => main.timeline[i]?.title).filter(Boolean).join(', ')}</p>` : ''}
    ${reply.diet ? html`<p class="reply__line"><span>Diet</span> ${reply.diet}</p>` : ''}
    ${reply.email ? html`<p class="reply__line"><span>Email</span> <a class="link link--inline" href="mailto:${reply.email}">${reply.email}</a></p>` : ''}
    ${reply.message ? html`<p class="reply__msg">${reply.message}</p>` : ''}`;
}

export function adminRsvpPage({ adminName, counts, maintenance, rsvps, share }) {
  const sum = rsvps.summary();
  const main = dictionaries[activeLangs()[0]];
  const guests = rsvps.guestList();
  const openReplies = rsvps.openReplies();
  const when = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
  const perEvent = main.timeline.map((e, i) => ({
    title: e.title, time: c.times[i],
    invited: rsvps.invites.filter((inv) => inv.events.includes(i)).reduce((n, inv) => n + (inv.max || 1), 0),
    coming: rsvps.list().filter((r) => r.attending && (r.events || []).includes(i)).reduce((n, r) => n + (r.party || 1), 0),
  }));
  const allEvents = main.timeline.map((_, i) => i);
  const status = (inv) => (!inv.reply ? 'waiting' : inv.reply.attending ? 'coming' : 'no');

  const on = c.sections?.rsvp === true;
  const deadline = c.rsvp?.deadline;
  const closed = Boolean(deadline) && dayKey() > deadline;
  const content = html`
    <div class="admin-section" data-guestlist>
      <section class="rsvp-state ${on ? (closed ? 'is-closed' : 'is-on') : 'is-off'}" data-maintenance data-api="${url('admin/api/rsvp/enable')}">
        <div class="rsvp-state__text">
          <p class="rsvp-state__h">${!on ? 'RSVP is off' : closed ? 'Replies have closed' : 'RSVP is on'}</p>
          <p>${!on ? 'Guests can’t reply yet, and invitation links show “page not found”. You can add your guest list first and turn it on when you send the invitations.'
            : html`Guests reply at <a class="link link--inline" href="${url('rsvp')}" target="_blank" rel="noopener">${share.site}/rsvp</a> or with their own link below.
              ${deadline ? (closed ? ` The reply-by date, ${longDate(`${deadline}T12:00:00Z`)}, has passed.` : ` Replies close after ${longDate(`${deadline}T12:00:00Z`)}.`) : ' There’s no reply-by date.'}
              <a class="link link--inline" href="${url('admin/content')}?section=rsvp">Change the date and questions</a>`}</p>
        </div>
        <button type="button" class="btn ${on ? 'btn--outline' : 'btn--red'} btn--small" data-maintenance-toggle data-on="${on}" data-rsvp-toggle>${on ? 'Turn off RSVP' : 'Turn on RSVP'}</button>
      </section>
      ${withTips([
        'Each invitation has its own link and code. Guests only see the parts of the day you ticked for them, and can change their reply any time.',
        'Print the code on paper invitations: guests type it on the RSVP page.',
        html`Change the questions and wording on <a class="link link--inline" href="${url('admin/content')}?section=rsvp">Content → RSVP</a>.`,
        'If you reorder the timetable, check the ticks here still match.',
      ], html`
        <div class="stats">
          ${stat('People coming', sum.people, `${number(sum.coming)} ${sum.coming === 1 ? 'reply' : 'replies'}`)}
          ${stat('Can’t come', sum.notComing)}
          ${stat('Waiting for', sum.waiting, `of ${number(sum.invitations)} ${sum.invitations === 1 ? 'invitation' : 'invitations'}`)}
        </div>

        <section class="panel">
          <h2 class="panel__h">By part of the day</h2>
          <table class="evtable">
            <thead><tr><th scope="col">Part of the day</th><th scope="col">Invited</th><th scope="col">Coming</th></tr></thead>
            <tbody>${perEvent.map((e) => html`<tr><th scope="row">${e.time ? html`<b>${e.time}</b> ` : ''}${e.title}</th><td>${number(e.invited)}</td><td>${number(e.coming)}</td></tr>`)}</tbody>
          </table>
          <p class="panel__intro">Invited counts everyone each invitation allows; coming counts the people in replies.</p>
        </section>

        <section class="panel" id="guests">
          <div class="panel__row">
            <h2 class="panel__h">Guest list</h2>
            ${guests.length || openReplies.length ? html`<a class="btn btn--outline btn--small" href="${url('admin/rsvp.csv')}" download>Download spreadsheet</a>` : ''}
          </div>
          <div class="addbar">
            <details class="disclose">
              <summary class="btn btn--red btn--small">Add an invitation</summary>
              ${apiForm({ api: url('admin/api/rsvp/invites'), button: 'Add invitation', fields: html`
                ${aField('Name on the invitation', 'name', { hint: 'A person or a household, like “Anna and Piotr Nowak”.' })}
                <fieldset class="cchoice"><legend class="cfield__label">Invited to</legend>${eventChecks(main, allEvents)}</fieldset>
                ${aField('Up to how many people?', 'max', { type: 'number', value: '2', hint: 'Including children and plus-ones.' })}` })}
            </details>
            <details class="disclose">
              <summary class="btn btn--outline btn--small">Add several</summary>
              ${apiForm({ api: url('admin/api/rsvp/invites'), button: 'Add all', fields: html`
                <div class="cfield">
                  <label class="cfield__label" for="bulk-names">Names, one invitation per line</label>
                  <p class="cfield__hint">Add a comma and a number for how many people, like “Anna and Piotr Nowak, 2”. Without a number, it’s the number below.</p>
                  <textarea class="cfield__input" id="bulk-names" name="names" rows="6" required></textarea>
                </div>
                <fieldset class="cchoice"><legend class="cfield__label">All invited to</legend>${eventChecks(main, allEvents)}</fieldset>
                ${aField('Up to how many people each?', 'max', { type: 'number', value: '1' })}` })}
            </details>
          </div>
          ${guests.length ? html`
            <div class="filters" role="group" aria-label="Show">
              ${[['all', 'All', guests.length], ['waiting', 'Waiting', sum.waiting], ['coming', 'Coming', guests.filter((g) => status(g) === 'coming').length], ['no', 'Can’t come', guests.filter((g) => status(g) === 'no').length]]
                .map(([id, label, n], i) => html`<button type="button" class="chip-btn" aria-pressed="${i === 0}" data-guest-filter="${id}">${label} <span class="count">${n}</span></button>`)}
            </div>
            <ul class="guests">
              ${guests.map((inv) => {
                const link = `${share.site}/rsvp/${inv.code}`;
                return html`<li class="guest" data-status="${status(inv)}">
                  <div class="guest__head">
                    <p class="guest__name">${inv.name}</p>
                    ${replyStatus(inv.reply)}
                  </div>
                  <p class="guest__meta">Up to ${inv.max} · ${inv.events.map((i) => main.timeline[i]?.title).filter(Boolean).join(', ')}</p>
                  ${inv.reply && inv.reply.name !== inv.name ? html`<p class="reply__line"><span>Replied as</span> ${inv.reply.name}</p>` : ''}
                  ${replyDetails(inv.reply, main)}
                  <div class="guest__tools">
                    <span class="guest__code" title="Code for paper invitations">${formatCode(inv.code)}</span>
                    <button type="button" class="disclose__btn" data-copy="${link}">Copy link</button>
                    <button type="button" class="disclose__btn" data-share data-share-title="RSVP" data-share-text="${`${inv.name}, please let us know if you can come:`}" data-share-url="${link}">Share</button>
                    <details class="disclose">
                      <summary class="disclose__btn">Edit</summary>
                      ${apiForm({ api: url(`admin/api/rsvp/invites/${inv.id}`), button: 'Save', fields: html`
                        ${aField('Name on the invitation', 'name', { value: inv.name })}
                        <fieldset class="cchoice"><legend class="cfield__label">Invited to</legend>${eventChecks(main, inv.events)}</fieldset>
                        ${aField('Up to how many people?', 'max', { type: 'number', value: String(inv.max) })}` })}
                    </details>
                    <form data-api-form data-api="${url(`admin/api/rsvp/invites/${inv.id}/remove`)}" data-reload
                      ${confirmAttrs({ title: `Remove the invitation for ${inv.name}?`, text: `Their link stops working${inv.reply ? ' and their reply is deleted' : ''}.`, action: 'Remove invitation', danger: true })}>
                      <button class="disclose__btn disclose__btn--danger" type="submit">Remove</button>
                      <p class="aform__status" role="status" data-status></p>
                    </form>
                  </div>
                  <p class="guest__link"><a class="link link--inline" href="${link}" target="_blank" rel="noopener">${link}</a></p>
                  ${inv.reply ? html`<p class="guest__when">Replied ${when(inv.reply.updatedAt)}</p>` : ''}
                </li>`;
              })}
            </ul>` : html`<p class="empty-note">No invitations yet. Add your guests to give each one their own RSVP link.</p>`}
          <p class="share__status" role="status" aria-live="polite" data-share-status></p>
        </section>

        <section class="panel" id="open-form">
          <h2 class="panel__h">Open form</h2>
          <p class="panel__intro">Lets anyone reply at ${url('rsvp')} without a link from you, but only for the parts of the day you tick here. Leave it off if everyone has a personal link.</p>
          ${apiForm({ api: url('admin/api/rsvp/open'), button: 'Save', fields: html`
            <div class="switch-row">
              <label class="switch-row__label" for="open-on">Anyone can reply</label>
              <input class="switch" type="checkbox" role="switch" id="open-on" name="open" value="on" ${c.rsvp?.open ? 'checked' : ''}>
            </div>
            <fieldset class="cchoice"><legend class="cfield__label">Parts of the day open to everyone</legend>${eventChecks(main, c.rsvp?.openEvents || [], 'openEvents')}</fieldset>` })}
          ${openReplies.length ? html`<h3 class="cform__h">Replies from the open form</h3>
            <ul class="replies">${openReplies.map((r) => html`<li class="reply">
              <div class="reply__head"><p class="reply__name">${r.name}</p>${replyStatus(r)}</div>
              ${replyDetails(r, main)}
              <div class="reply__foot">
                <span>${r.updatedAt !== r.createdAt ? `Changed ${when(r.updatedAt)}` : `Sent ${when(r.createdAt)}`}</span>
                <form data-api-form data-api="${url(`admin/api/rsvp/${r.id}/remove`)}" data-reload ${confirmAttrs({ title: `Delete ${r.name}’s reply?`, text: 'This can’t be undone.', action: 'Delete reply', danger: true })}>
                  <button class="disclose__btn disclose__btn--danger" type="submit">Delete</button>
                  <p class="aform__status" role="status" data-status></p>
                </form>
              </div>
            </li>`)}</ul>` : ''}
        </section>`)}
    </div>`;
  return adminShell({ section: 'rsvp', adminName, counts, maintenance, content, scripts: ['js/admin.js'] });
}

// ---- Visitors dashboard ----
// Bar sizes travel as data-* attributes: the CSP blocks inline styles, so admin.js applies them.

const LANG_NAMES = { en: 'English', pl: 'Polish', vi: 'Vietnamese' };
const shortDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });
const number = (n) => n.toLocaleString('en-GB');

// A round axis maximum whose half is a whole number: 4, 6, 10, 20, 40, 60, 100…
function niceMax(value) {
  for (let k = 1; ; k *= 10) for (const m of [4, 6, 10]) if (m * k >= value) return m * k;
}

function dailyChart(days, weddingDay) {
  const max = niceMax(Math.max(...days.map((d) => d.visitors)));
  const ticks = [max, max / 2, 0];
  return html`<figure class="vchart">
    <figcaption class="vchart__title">Visitors per day</figcaption>
    <div class="vchart__plot" data-chart>
      ${ticks.map((v) => html`<div class="vchart__grid" data-bottom="${(v / max) * 100}"><span>${number(v)}</span></div>`)}
      <div class="vchart__bars">
        ${days.map((d, i) => html`<div class="vchart__col ${d.date === weddingDay ? 'is-wedding' : ''} ${i > days.length * 0.85 ? 'is-end' : i < days.length * 0.15 ? 'is-start' : ''}"
          data-tip="${shortDate(d.date)}${d.date === weddingDay ? ', wedding day' : ''}: ${number(d.visitors)} ${d.visitors === 1 ? 'visitor' : 'visitors'}, ${number(d.views)} page ${d.views === 1 ? 'view' : 'views'}">
          ${d.date === weddingDay ? html`<span class="vchart__mark">Wedding</span>` : ''}
          <div class="vchart__bar" data-height="${(d.visitors / max) * 100}"></div>
        </div>`)}
      </div>
      <div class="vchart__tip" role="status" hidden data-tip-box></div>
    </div>
    <div class="vchart__x"><span>${shortDate(days[0].date, { day: 'numeric', month: 'short' })}</span><span>Today</span></div>
    <details class="vchart__table">
      <summary class="link">Show as a table</summary>
      <table>
        <thead><tr><th scope="col">Day</th><th scope="col">Visitors</th><th scope="col">Page views</th></tr></thead>
        <tbody>${[...days].reverse().map((d) => html`<tr><th scope="row">${shortDate(d.date)}</th><td>${number(d.visitors)}</td><td>${number(d.views)}</td></tr>`)}</tbody>
      </table>
    </details>
  </figure>`;
}

function breakdown(title, rows, { names = {}, note = '' } = {}) {
  const top = rows.slice(0, 6);
  const rest = rows.slice(6).reduce((acc, [, n]) => acc + n, 0);
  if (rest) top.push(['Other', rest]);
  const max = Math.max(1, ...top.map(([, n]) => n));
  return html`<section class="hbars">
    <h3 class="hbars__title">${title}</h3>
    ${note ? html`<p class="hbars__note">${note}</p>` : ''}
    ${top.length ? html`<ol class="hbars__list">
      ${top.map(([key, n]) => html`<li class="hbars__row">
        <span class="hbars__label">${names[key] || key}</span>
        <span class="hbars__n">${number(n)}</span>
        <span class="hbars__track"><span class="hbars__bar" data-width="${(n / max) * 100}"></span></span>
      </li>`)}
    </ol>` : html`<p class="muted">Nothing yet.</p>`}
  </section>`;
}

function stat(label, value, note = '') {
  return html`<div class="stat"><p class="stat__value">${number(value)}</p><p class="stat__label">${label}</p>${note ? html`<p class="stat__note">${note}</p>` : ''}</div>`;
}

function mostLoved(social, store) {
  const top = social.mostLiked(24).map((l) => ({ ...l, photo: store.get(l.id) })).filter((l) => l.photo?.status === 'approved').slice(0, 8);
  return html`<section class="loved">
    <h3 class="hbars__title">Most loved photos</h3>
    <p class="hbars__note">All time, by hearts</p>
    ${top.length ? html`<ol class="loved__list">
      ${top.map((l) => html`<li class="loved__item">
        <a href="${url(`album/photo/${l.id}/display`)}" target="_blank" rel="noopener"><img src="${url(`album/photo/${l.id}/thumb`)}" alt="${l.photo.caption || 'Wedding photo'}" loading="lazy"></a>
        <p class="loved__n"><svg class="heart-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.2 0 3.6 1.2 5.4 3.2 1.8-2 3.2-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"/></svg>${number(l.likes)} ${l.likes === 1 ? 'heart' : 'hearts'}</p>
      </li>`)}
    </ol>` : html`<p class="muted">No hearts yet.</p>`}
  </section>`;
}

export function adminVisitorsPage({ adminName, counts, maintenance, stats, range, ranges, social, store }) {
  const s = stats.summary(range);
  const ev = s.events;
  const signIns = (ev.albumPassword || 0) + (ev.albumLink || 0);
  const weddingDay = c.date;
  const content = html`
    <div class="admin-section visitors">
      <div class="visitors__head">
        <p class="visitors__today"><strong>${number(s.today)}</strong> ${s.today === 1 ? 'visitor' : 'visitors'} so far today</p>
        <nav class="segmented" aria-label="Time range">
          ${ranges.map((n) => html`<a class="segmented__item" href="${url('admin/visitors')}?days=${n}" ${n === range ? html`aria-current="page"` : ''}>${n} days</a>`)}
        </nav>
      </div>
      <div class="stats">
        ${stat('Visitors', s.visitors, 'Each person counted once a day')}
        ${stat('Page views', s.views)}
        ${stat('Album sign-ins', signIns, signIns ? `${number(ev.albumPassword || 0)} with the password, ${number(ev.albumLink || 0)} with the QR code` : '')}
        ${stat('Photos sent by guests', ev.guestUpload || 0, ev.download ? `Album downloaded ${number(ev.download)} ${ev.download === 1 ? 'time' : 'times'}` : '')}
        ${stat('Hearts given', ev.like || 0, ev.comment ? `${number(ev.comment)} ${ev.comment === 1 ? 'comment' : 'comments'} written` : '')}
      </div>
      ${dailyChart(s.days, weddingDay)}
      ${mostLoved(social, store)}
      <div class="breakdowns">
        ${breakdown('Pages', s.pages, { note: 'Page views' })}
        ${breakdown('Where visitors came from', s.sources, { note: 'Visitors. Messaging apps and QR codes don’t say where a link came from.' })}
        ${breakdown('Language', s.langs, { names: LANG_NAMES, note: 'Page views, in the language the page was shown in' })}
        ${breakdown('Device', s.devices, { note: 'Visitors' })}
      </div>
      <p class="muted visitors__privacy">Counted on this website’s own server, without cookies or tracking scripts. IP addresses aren’t stored, and visits from admins, search engines and link previews aren’t counted.${s.since ? ` Counting since ${shortDate(s.since, { day: 'numeric', month: 'long', year: 'numeric' })}.` : ''}</p>
    </div>`;
  return adminShell({ section: 'visitors', adminName, counts, maintenance, content, scripts: ['js/admin.js'] });
}

// ---- Setup wizard: the first page a fresh install shows ----
// Six short steps beside a live preview of the home page. Without the script every step shows at once
// and the form still works.

const SETUP_STEPS = [
  { id: 'code', title: 'Setup code', heading: 'Let’s set up your wedding website', tip: ['Why a code?', 'Until it’s set up, anyone who found this address could claim the website. The code proves you’re the person who installed it.'] },
  { id: 'couple', title: 'The two of you', tip: ['Names', 'First names work best: they’re the big heading on every page. You can change them, and the date, any time in Settings.'] },
  { id: 'languages', title: 'Languages', tip: ['Languages', 'Guests see the website in their phone’s language when it’s one of these, and can switch at the top of every page. You write the text for each language later; anything you leave blank shows the main language.'] },
  { id: 'look', title: 'Look', tip: ['Make it yours', 'The colour is used for your names, buttons and the album banner. A landscape cover photo works best; skip it to use the one in the preview, and change it any time in Settings.'] },
  { id: 'login', title: 'Your login', tip: ['Admins', 'You’ll sign in with this password to approve guests’ photos and edit the website. Add your partner afterwards, so they get their own login.'] },
  { id: 'guests', title: 'For your guests', tip: ['The album', 'Guests type the album password to see and add photos. Print it on your invitations. The website address goes into the share links and QR codes you’ll make later.'] },
];

export function setupPage({ values = {}, error = '', step = 'code' } = {}) {
  const v = values;
  const accent = v.accent || DEFAULT_ACCENT;
  const checked = (on) => (on ? 'checked' : '');
  const stepBlock = (i, body) => {
    const st = SETUP_STEPS[i];
    return html`<fieldset class="wiz__step" data-step="${st.id}" ${error && st.id === step ? 'data-error' : ''}>
      <legend class="wiz__legend ${st.heading ? 'wiz__legend--big' : ''}"><span class="wiz__n">Step ${i + 1} of ${SETUP_STEPS.length}</span>${st.heading || st.title}</legend>
      ${error && st.id === step ? html`<p class="setup__error" role="alert">${error}</p>` : ''}
      ${body}
      <aside class="wiz__tip"><p class="wiz__tip-h">${st.tip[0]}</p><p>${st.tip[1]}</p></aside>
    </fieldset>`;
  };
  const announce = Object.fromEntries(Object.keys(LANGUAGES).map((l) => [l, dictionaries[l].home.announce]));
  const body = html`
  <div class="wiz" data-setup>
    <header class="wiz__top">
      <p class="wiz__brand">Wedding website setup</p>
      <ol class="wiz__progress" aria-hidden="true">
        ${SETUP_STEPS.map((st, i) => html`<li class="wiz__dot" data-dot="${i}"><span>${st.title}</span></li>`)}
      </ol>
    </header>
    <div class="wiz__layout">
      <main class="wiz__main">
        <form class="wiz__form" method="post" action="${url('setup')}" enctype="multipart/form-data">
          ${stepBlock(0, html`
            <p class="wiz__lede">Six quick steps. Everything can be changed later.</p>
            <p>First, the setup code. It’s printed in the server log when the website starts:</p>
            <pre class="setup__cmd">docker logs wedding</pre>
            ${aField('Setup code', 'code', { value: v.code || '', autocomplete: 'one-time-code', placeholder: 'XXXX-XXXX-XXXX' })}`)}
          ${stepBlock(1, html`
            <div class="wiz__pair">
              ${aField('Your first name', 'name1', { value: v.name1 || '', autocomplete: 'given-name' })}
              ${aField('Your partner’s first name', 'name2', { value: v.name2 || '' })}
            </div>
            ${aField('Wedding date', 'date', { type: 'date', value: v.date || '', hint: 'From this day the album says “Thank you” instead of “Our album”.' })}
            <fieldset class="cchoice">
              <legend class="cfield__label">How the date is written</legend>
              <div class="chips">${Object.entries(DATE_STYLES).map(([id, d]) => html`<label class="chip">
                <input type="radio" name="dateStyle" value="${id}" ${(v.dateStyle || DEFAULT_DATE_STYLE) === id ? 'checked' : ''}><span>${d.name}${d.hint ? html` <small>${d.hint}</small>` : ''}</span></label>`)}</div>
            </fieldset>`)}
          ${stepBlock(2, html`
            <fieldset class="cchoice">
              <legend class="cfield__label">Languages on the website</legend>
              <p class="cfield__hint">Pick up to three.</p>
              <div class="langcards">
                ${Object.entries(LANGUAGES).map(([id, l]) => html`<label class="langcard">
                  <input type="checkbox" name="langs" value="${id}" ${checked(v.langs?.includes(id))}>
                  <span class="langcard__native" lang="${id}">${l.label}</span><span class="langcard__en">${l.name}</span>
                </label>`)}
              </div>
            </fieldset>
            <div class="cfield">
              <label class="cfield__label" for="other-lang">Another language? <span class="muted">(optional)</span></label>
              <p class="cfield__hint" id="other-lang-hint">Type its code, like th for Thai or de for German. You’ll write its text later, or upload a translation; until then it shows your main language.</p>
              <div class="otherlang">
                <input class="cfield__input otherlang__input" id="other-lang" name="otherLang" value="${v.otherLang || ''}" maxlength="12" autocomplete="off" spellcheck="false" aria-describedby="other-lang-hint" data-other-lang>
                <span class="otherlang__name" data-other-lang-name aria-live="polite"></span>
              </div>
            </div>
            <fieldset class="cchoice" data-main-lang>
              <legend class="cfield__label">Main language</legend>
              <p class="cfield__hint">For guests whose phone is in another language, and for any text you haven’t translated.</p>
              <div class="chips">
                ${Object.entries(LANGUAGES).map(([id, l]) => html`<label class="chip" data-main-option="${id}">
                  <input type="radio" name="mainLang" value="${id}" ${checked(v.mainLang === id)}><span>${l.name}</span></label>`)}
                <label class="chip" data-main-option="other" hidden><input type="radio" name="mainLang" value="" data-other-main><span data-other-main-name></span></label>
              </div>
            </fieldset>`)}
          ${stepBlock(3, html`
            <fieldset class="cchoice">
              <legend class="cfield__label">Colour</legend>
              <div class="swatches">
                ${Object.entries(PRESETS).map(([id, p]) => html`<label class="swatch">
                  <input type="radio" name="accent" value="${id}" ${checked(accent === id)}>
                  <span class="swatch__chip" data-color="${p.accent}"></span><span class="swatch__name">${p.name}</span>
                </label>`)}
              </div>
            </fieldset>
            <fieldset class="cchoice">
              <legend class="cfield__label">Fonts</legend>
              <div class="fontcards fontcards--wiz">${Object.entries(FONTS).map(([id, f]) => html`<label class="fontcard">
                <input type="radio" name="font" value="${id}" ${(v.font || DEFAULT_FONT) === id ? 'checked' : ''}>
                <span class="fontcard__names" data-font="${f.display}" data-font-names>Alex &amp; Sam</span>
                <span class="fontcard__name">${f.name}</span>
              </label>`)}</div>
            </fieldset>
            <div class="cfield">
              <p class="cfield__label">Cover photo <span class="muted">(optional)</span></p>
              <label class="dropzone" for="cover">
                <input id="cover" name="cover" type="file" accept="image/*" class="visually-hidden" data-cover-input>
                <span class="dropzone__text" data-cover-label>Choose a photo</span>
                <span class="dropzone__hint">Landscape works best. Without one, the site uses the photo in the preview.</span>
              </label>
            </div>
            <div class="wiz__caption" data-cover-text hidden>
              ${aField('Caption', 'caption', { value: v.caption || '', required: false, hint: 'Optional, shown on the photo. Like “Lake Como, where we got engaged”.' })}
              ${aField('Description', 'alt', { value: v.alt || '', required: false, hint: 'For people who can’t see the photo. Like “The two of us on a boat”.' })}
            </div>`)}
          ${stepBlock(4, html`
            ${aField('Your name', 'adminName', { value: v.adminName || '', hint: 'Shown next to the photos and comments you approve.' })}
            ${aField('Password', 'password', { type: 'password', autocomplete: 'new-password', hint: 'At least 10 characters. A few random words work well, like “maple-river-quiet-lamp”.' })}
            ${aField('Password again', 'password2', { type: 'password', autocomplete: 'new-password' })}`)}
          ${stepBlock(5, html`
            ${aField('Album password', 'albumPassword', { value: v.albumPassword || '', hint: 'Short and easy to type from an invitation, like a place or a flower. At least 4 characters.' })}
            ${aField('Website address', 'url', { type: 'url', value: v.url || '', required: false, hint: 'Usually the address you’re on now. Change it if guests will use a different one.' })}`)}
          <div class="wiz__bar">
            <button type="button" class="btn btn--outline" data-back hidden>Back</button>
            <button type="button" class="btn btn--red" data-next hidden>Continue</button>
            <button type="submit" class="btn btn--red" data-finish>Create our website</button>
          </div>
        </form>
      </main>
      <aside class="wiz__preview" aria-label="Preview of your home page">
        <p class="wiz__preview-label">Preview</p>
        <div class="mini" data-mini data-color="${palette(accent).accent}">
          <div class="mini__bar"><span></span><span></span><span></span></div>
          <div class="mini__page">
            <p class="mini__names" data-mini-font><span data-mini-name1>${v.name1 || 'Alex'}</span> &amp; <span data-mini-name2>${v.name2 || 'Sam'}</span></p>
            <p class="mini__meta"><span class="mini__date" data-mini-date>12.06.2027</span><span class="mini__announce" data-mini-announce></span></p>
            <div class="mini__photo" data-mini-photo data-default="${asset('img/hero.jpg')}"><img src="${asset('img/hero.jpg')}" alt=""></div>
            <div class="mini__banner"><span>Our album</span></div>
          </div>
        </div>
      </aside>
    </div>
  </div>
  <script type="application/json" id="setup-data">${json({ announce, presets: Object.fromEntries(Object.entries(PRESETS).map(([id, p]) => [id, p.accent])) })}</script>`;
  return layout({ t: en(), lang: 'en', title: 'Set up your wedding website', body, bodyClass: 'page-setup', scripts: ['js/setup.js'], styles: [allFontsUrl()] });
}
