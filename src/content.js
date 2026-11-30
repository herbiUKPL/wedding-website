// Facts that are the same in every language. All wording lives in src/i18n/{en,pl,vi}.js.
// These are the defaults: anything changed on the admin Content and Settings pages is saved in /data/content.json.

export const content = {
  names: ['Alex', 'Sam'],
  // The wedding day (London). The short and long forms on the pages are made from it.
  date: '2027-06-12',

  // The languages guests can choose (each needs a file in src/i18n), and the one used when a guest's phone
  // asks for none of them. A blank translation shows the main language.
  langs: ['en'],
  mainLang: 'en',

  // Matches the order of `timeline` in each language file.
  times: ['13:00', '14:30', '17:00', '19:00'],

  // Map links for the Directions buttons, in the order of `venues` in each language file.
  maps: ['', ''],

  // Parts of the website that can be switched off in Settings.
  sections: {
    timetable: true, venues: true, story: true, note: true, travel: true, dress: true, venueNotes: true, questions: true, gifts: true,
    rsvp: false,
  },

  // The RSVP form (Content → RSVP): an optional last day for replies, and which questions to ask. Guests on the
  // guest list reply with their own link; `open` also lets anyone reply, for the parts of the day in `openEvents`.
  rsvp: { deadline: '', askEvents: true, askDiet: true, askEmail: true, open: false, openEvents: [0, 1] },

  // The colour of headings, buttons and the album banner, and the fonts (Settings → Look; src/theme.js).
  accent: 'red',
  font: 'modern',

  // How the big date is written (src/theme.js DATE_STYLES), and whether long dates use a language's own
  // calendar (Buddhist years in Thai, for example) instead of the Gregorian one.
  dateStyle: 'dots',
  localCalendar: false,

  // Languages added in Settings → Languages: { id, short, label, name }. Their text is in /data/content.json.
  customLangs: [],

  // Matches the order of `day.contactLangs` in each language file.
  contacts: [
    { name: 'Alex', email: 'alex@example.com' },
    { name: 'Sam', email: 'sam@example.com' },
  ],

  charityUrl: '',
};
