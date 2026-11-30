import en from './i18n/en.js';

// What the admin can edit, page by page. `key` is a path into the language files (src/i18n), so each field is
// written in English, Polish and Vietnamese. Fields with `shared` are the same in every language and live in
// src/content.js. In a group (a list you can add rows to), a shared field names the src/content.js list that
// runs alongside it, like the times next to the timetable rows.
//
// Types: text (one line), textarea, lines (a list, one item per line), date, time, url, email, and for
// Settings: languages (the ones turned on), language (one of them), toggle (on or off), accent (a colour).

// Pairs of a heading and a paragraph, like the dress code.
const pairs = (group, label, item) => ({
  group, label, item, fields: [
    { key: 'h', label: 'Heading' },
    { key: 'b', label: 'Text', type: 'textarea' },
  ],
});

export const SECTIONS = [
  {
    id: 'languages',
    title: 'Languages',
    fields: [
      { key: 'langs', shared: true, label: 'Languages on the website', type: 'languages' },
      { key: 'mainLang', shared: true, label: 'Main language', type: 'language' },
    ],
  },
  {
    id: 'look',
    title: 'Colour',
    fields: [
      { key: 'accent', shared: true, label: 'Colour', type: 'accent' },
      { key: 'font', shared: true, label: 'Fonts', type: 'font' },
    ],
  },
  {
    id: 'sections',
    title: 'Sections',
    fields: [
      { key: 'sections.timetable', shared: true, type: 'toggle', label: 'Timetable', hint: 'Home page and The day page' },
      { key: 'sections.venues', shared: true, type: 'toggle', label: 'Venues', hint: 'Home page and The day page' },
      { key: 'sections.story', shared: true, type: 'toggle', label: 'Our story', hint: 'Home page' },
      { key: 'sections.note', shared: true, type: 'toggle', label: 'Extra note', hint: 'Home page, like details for the evening' },
      { key: 'sections.travel', shared: true, type: 'toggle', label: 'Travel between venues', hint: 'The day page' },
      { key: 'sections.dress', shared: true, type: 'toggle', label: 'What to wear', hint: 'The day page' },
      { key: 'sections.venueNotes', shared: true, type: 'toggle', label: 'At the venue', hint: 'The day page' },
      { key: 'sections.questions', shared: true, type: 'toggle', label: 'Questions and contacts', hint: 'The day page' },
      { key: 'sections.gifts', shared: true, type: 'toggle', label: 'Gifts', hint: 'The day page' },
      { key: 'sections.rsvp', shared: true, type: 'toggle', label: 'RSVP form', hint: 'Its own page and a link in the menu. Set it up on Content → RSVP.' },
    ],
  },
  {
    id: 'details',
    title: 'Wedding details',
    intro: 'The names and date at the top of every page, and who guests can email.',
    fields: [
      { key: 'names.0', shared: true, label: 'First name', required: true },
      { key: 'names.1', shared: true, label: 'Second name', required: true },
      { key: 'date', shared: true, label: 'Wedding date', type: 'date', required: true, hint: 'Shown at the top of the website. From this day the album says “Thank you” instead of “Our album”.' },
      { key: 'dateStyle', shared: true, label: 'How the date is written', type: 'dateStyle' },
      { key: 'localCalendar', shared: true, label: 'Use each language’s own calendar', type: 'toggle', hint: 'For languages that count years differently, like Buddhist years in Thai. Off: every language uses the usual year.' },
      { heading: 'Contacts' },
      { key: 'contacts.0.name', shared: true, label: 'First contact' },
      { key: 'contacts.0.email', shared: true, label: 'Their email', type: 'email' },
      { key: 'day.contactLangs.0', label: 'Languages they speak' },
      { key: 'contacts.1.name', shared: true, label: 'Second contact' },
      { key: 'contacts.1.email', shared: true, label: 'Their email', type: 'email' },
      { key: 'day.contactLangs.1', label: 'Languages they speak' },
      { heading: 'Gifts' },
      { key: 'charityUrl', shared: true, label: 'Charity donation link', type: 'url', hint: 'Leave it blank to hide the donate link.' },
    ],
  },
  {
    id: 'home',
    title: 'Home page',
    tips: ['The names and date at the top come from Settings → Wedding.', 'Switch off Our story or the extra note in Settings → Look if you don’t need them.'],
    fields: [
      { key: 'home.announce', label: 'Line under the names', hint: 'Shown in every language at once, like “We’re getting married”.' },
      { key: 'home.welcomeH', label: 'Welcome heading' },
      { key: 'home.welcome', label: 'Welcome', type: 'textarea' },
      { key: 'hero.caption', label: 'Cover photo caption', hint: 'Leave it blank for no caption. The photo itself is in Settings.' },
      { key: 'hero.alt', label: 'Cover photo description', hint: 'Read out by screen readers for people who can’t see the photo.' },
      { key: 'home.dayH', label: 'Timetable heading' },
      { key: 'home.dayLink', label: 'Link to The day page' },
      { key: 'home.whereH', label: 'Venues heading' },
      { key: 'home.storyH', label: 'Story heading' },
      { key: 'home.story', label: 'Our story', type: 'textarea', hint: 'Leave a blank line between paragraphs.' },
      { key: 'home.noteH', label: 'Extra note heading', hint: 'Like “The evening party” or “Getting there”. Switch it off in Settings → Sections if you don’t need it.' },
      { key: 'home.note', label: 'Extra note', type: 'textarea', hint: 'Leave a blank line between paragraphs.' },
      { key: 'home.photosH', label: 'Photos heading' },
      { key: 'home.albumH', label: 'Album heading' },
      { key: 'home.albumText', label: 'Album text', type: 'textarea' },
    ],
  },
  {
    id: 'timetable',
    title: 'Timetable',
    tips: ['Events show in the order listed here. Use Move up to reorder them.', 'Keep “Who it’s for” short: it sits next to each event.'],
    intro: 'On the home page and The day page.',
    fields: [
      {
        group: 'timeline', label: 'Timetable', item: 'Event', fields: [
          { key: 'time', shared: 'times', label: 'Time', type: 'time', required: true },
          { key: 'title', label: 'What' },
          { key: 'place', label: 'Where', type: 'textarea' },
          { key: 'who', label: 'Who it’s for', hint: 'Like “Everyone welcome” or “Invited guests”.' },
        ],
      },
    ],
  },
  {
    id: 'venues',
    title: 'Venues',
    tips: ['Open a venue to edit it. Add as many as your day needs.', 'Copy a map link from Google Maps with Share → Copy link.'],
    intro: 'Shown in short on the home page, and in full on The day page.',
    fields: [
      { key: 'day.gettingThereH', label: 'Heading on The day page' },
      {
        group: 'venues', label: 'Venues', item: 'Venue', fields: [
          { key: 'town', label: 'Town or area', hint: 'The big heading.' },
          { key: 'name', label: 'Venue' },
          { key: 'address', label: 'Address', type: 'lines', hint: 'One line per line of the address.' },
          { key: 'map', shared: 'maps', label: 'Map link', type: 'url', hint: 'A Google or Apple Maps link for the Directions button. Leave it blank to hide the button.' },
          { key: 'role', label: 'What happens here', type: 'textarea' },
          { key: 'about', label: 'More about the place', type: 'textarea', hint: 'On The day page only.' },
          { key: 'points', label: 'Things to know', type: 'lines', hint: 'One per line. Shown as a list on The day page.' },
          { key: 'travel', label: 'Getting there', type: 'lines', hint: 'One per line, like “Train: Central station, a 5-minute walk”.' },
        ],
      },
    ],
  },
  {
    id: 'day',
    title: 'The day page',
    tips: ['This is the page guests check on the day, so keep it practical.', 'Any section you don’t need can be switched off in Settings → Look.'],
    fields: [
      { key: 'day.intro', label: 'Introduction', type: 'textarea', hint: 'Follows the date at the top of the page.' },
      { key: 'day.timetableH', label: 'Timetable heading' },
      { heading: 'Travel between venues' },
      { key: 'day.transferH', label: 'Heading' },
      { key: 'day.transferIntro', label: 'Introduction', type: 'textarea' },
      pairs('day.transfer', 'Ways to travel', 'Option'),
      { heading: 'What to wear' },
      { key: 'day.dressH', label: 'Heading' },
      { key: 'day.dressIntro', label: 'Introduction', type: 'textarea' },
      pairs('day.dress', 'Dress code', 'Item'),
      { heading: 'At the venue' },
      { key: 'day.clubH', label: 'Heading' },
      { key: 'day.diet', label: 'Dietary needs', type: 'textarea' },
      pairs('day.clubNotes', 'Notes', 'Note'),
      { heading: 'Questions and gifts' },
      { key: 'day.questionsH', label: 'Questions heading' },
      { key: 'day.questionsIntro', label: 'Questions introduction', hint: 'Above the contacts from Settings.' },
      { key: 'day.giftsH', label: 'Gifts heading' },
      { key: 'day.gifts', label: 'Gifts', type: 'lines', hint: 'One paragraph per line.' },
      { key: 'day.donate', label: 'Donate link text', hint: 'The link itself is in Settings.' },
    ],
  },
  {
    id: 'rsvp',
    title: 'RSVP',
    intro: 'The wording and questions of the RSVP form. Your guest list, each guest’s link and their replies are on the RSVPs page in the admin menu, where you can also turn RSVP on.',
    tips: ['Guests can come back and change their reply from the same phone.', 'Download all replies as a spreadsheet from the RSVPs page.'],
    fields: [
      { key: 'rsvp.deadline', shared: true, label: 'Reply by', type: 'date', hint: 'Optional. After this day the form closes. Leave it blank to keep it open.' },
      { key: 'rsvp.askEvents', shared: true, type: 'toggle', label: 'Ask which parts of the day', hint: 'A tick box for each event in the timetable.' },
      { key: 'rsvp.askDiet', shared: true, type: 'toggle', label: 'Ask about dietary needs' },
      { key: 'rsvp.askEmail', shared: true, type: 'toggle', label: 'Ask for an email address' },
      { key: 'rsvp.h', label: 'Heading' },
      { key: 'rsvp.intro', label: 'Introduction', type: 'textarea' },
      { key: 'rsvp.thanks', label: 'Thank-you message', hint: 'Shown after a guest sends their reply.' },
    ],
  },
  {
    id: 'album',
    title: 'Album',
    tips: ['The heading and text switch from “before” to “from the wedding day” automatically, using the date in Settings.'],
    fields: [
      { key: 'lock.text', label: 'Password page text' },
      { key: 'lock.help', label: 'Password help' },
      { key: 'album.titleBefore', label: 'Heading before the wedding' },
      { key: 'album.textBefore', label: 'Text before the wedding', type: 'textarea' },
      { key: 'album.titleAfter', label: 'Heading from the wedding day' },
      { key: 'album.textAfter', label: 'Text from the wedding day', type: 'textarea' },
      { key: 'album.uploadText', label: 'Upload instructions', type: 'textarea' },
      { key: 'gallery.empty', label: 'Empty public gallery', hint: 'Shown when no photos are public yet.' },
    ],
  },
];

// ---- Buttons and messages ----
// Every built-in piece of text that isn't on the other pages: menus, buttons, the album, RSVP form labels,
// error messages. Made from the English file, so new text in the code shows up here by itself.

const GROUPS = [
  ['nav', 'Menu'], ['meta', 'Page titles'], ['home', 'Home page'], ['day', 'The day page'], ['directions', 'Venues'],
  ['lock', 'Album password page'], ['album', 'Album'], ['gallery', 'Public gallery'], ['rsvp', 'RSVP form'],
  ['ui', 'Photo viewer and uploads'], ['errors', 'Error messages'], ['maintenance', 'Maintenance page'],
  ['notFound', 'Page not found'], ['share', 'Messages for sharing links'],
];

function leaves(obj, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out.push([key, v]);
    else if (v && typeof v === 'object' && !Array.isArray(v)) out.push(...leaves(v, key));
  }
  return out;
}

export const interfaceSection = (() => {
  const covered = new Set();
  for (const s of SECTIONS) for (const f of s.fields) if (f.key && !f.shared) covered.add(f.key); else if (f.group) covered.add(f.group);
  const all = leaves(en).filter(([key]) => !covered.has(key) && ![...covered].some((c) => key.startsWith(`${c}.`)));
  const fields = [];
  for (const [top, title] of GROUPS) {
    const mine = all.filter(([key]) => key === top || key.startsWith(`${top}.`));
    if (!mine.length) continue;
    fields.push({ heading: title });
    for (const [key, text] of mine) {
      fields.push({
        key, label: text.length > 70 ? `${text.slice(0, 68)}…` : text, type: text.length > 90 ? 'textarea' : 'text',
        hint: /\{\w+\}/.test(text) ? `Keep ${[...new Set(text.match(/\{\w+\}/g))].join(', ')} as it is: it’s filled in automatically.` : '',
        plain: true,
      });
    }
  }
  return {
    id: 'interface',
    title: 'Buttons and messages',
    intro: 'Everything else guests read: menus, buttons, the album, the RSVP form and error messages. Each label is the English text, as a guide.',
    tips: ['Built-in languages come translated, so you only need this page to change a word you don’t like, or for a language you added.', 'For a lot of text at once, download the language file in Settings → Languages, translate it (an AI chat can help), and upload it.'],
    fields,
  };
})();
SECTIONS.push(interfaceSection);

export const section = (id) => SECTIONS.find((s) => s.id === id);
