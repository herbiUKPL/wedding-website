// English. pl.js and vi.js must have exactly the same shape: `node scripts/check-i18n.mjs` checks it.
// Anything in [SQUARE BRACKETS] still needs writing.
// The couple's own text here is demo text: each site writes its own in admin → Content.

export default {
  meta: {
    dayTitle: 'The day',
    albumTitle: 'Our album',
    photosTitle: 'Photos',
    notFoundTitle: 'Page not found',
  },

  nav: {
    label: 'Main',
    language: 'Language',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    home: 'Home',
    theDay: 'The day',
    where: 'Where',
    practical: 'Practical',
    album: 'Album',
    whatToWear: 'What to wear',
  },

  hero: {
    alt: 'A wedding table set outdoors with yellow and white flowers',
    caption: 'Photo: Bruno Ngarukiye on Unsplash',
  },

  home: {
    announce: 'We’re getting married',
    welcomeH: 'You’re invited',
    welcome: 'We’d love you to be with us when we marry this summer. Everything you need for the day is here, and afterwards this is where we’ll share the photos, yours included.',
    dayH: 'The day',
    dayLink: 'Directions, dress code and practical details',
    whereH: 'Where',
    storyH: 'Our story',
    story: 'This is where your story goes: how you met, a trip you took together, what you’re looking forward to. A few sentences is plenty.\n\nWrite your own on Content → Home page.',
    noteH: 'The evening',
    // Paragraphs separated by a blank line.
    note: 'Use this for anything guests should know about the evening, like who it’s for, timings or a dress code.\n\nIf you need a special diet, please let us know as soon as you can.',
    whatToWear: 'What to wear',
    photosH: 'Photos',
    seeAllPhotos: 'See all photos',
    albumH: 'After the wedding, this becomes our photo album',
    albumText: 'Take photos on the day. Afterwards you can add yours here straight from your phone: no app, no account, just the password from your invitation.',
    openAlbum: 'Open the album',
  },

  // Same order as content.times.
  timeline: [
    {
      title: 'Ceremony',
      place: 'Riverside Town Hall',
      who: 'Everyone welcome',
    },
    {
      title: 'Drinks and photos',
      place: 'In the gardens behind the town hall',
      who: 'Everyone welcome',
    },
    {
      title: 'Dinner',
      place: 'The Old Barn, Hilltop',
      who: 'Invited guests',
    },
    {
      title: 'Dancing',
      place: 'The Old Barn, Hilltop',
      who: 'Invited guests',
    },
  ],

  directions: 'Directions',

  // In the order of the day. Each venue's map link is in content.maps, in the same order.
  venues: [
    {
      town: 'Riverside',
      name: 'Town Hall',
      address: [
        'Market Square',
        'Riverside',
      ],
      role: 'The ceremony at 13:00, then drinks in the gardens. Everyone is welcome.',
      about: 'Step-free access through the side entrance.',
      points: [
        'Please arrive by 12:45.',
        'Parking is free in the car park on Mill Lane.',
      ],
      // "How: where", one per line.
      travel: [
        'Train: Riverside station, a 5-minute walk',
        'Bus: routes 4 and 12 stop on Market Square',
      ],
    },
    {
      town: 'Hilltop',
      name: 'The Old Barn',
      address: [
        'Orchard Lane',
        'Hilltop',
      ],
      role: 'Dinner at 17:00 and dancing from 19:00, for invited guests.',
      about: 'About 20 minutes from the town hall by car.',
      points: [
        'There’s parking at the barn, and taxis can be booked for the end of the night.',
      ],
      // "How: where", one per line.
      travel: [
        'Car: follow the signs for Orchard Farm',
        'Taxi: we’ll share local numbers nearer the day',
      ],
    },
  ],

  day: {
    title: 'The day',
    intro: 'Everyone is welcome at the ceremony and the drinks afterwards. Dinner and dancing are for invited guests.',
    timetableH: 'Timetable',
    transferH: 'Between the venues',
    transferIntro: 'The Old Barn is about 20 minutes from the town hall.',
    transfer: [
      {
        h: 'By car',
        b: 'Follow the signs for Orchard Farm. There’s plenty of parking.',
      },
      {
        h: 'Sharing a lift',
        b: 'Ask us and we’ll put you in touch with other guests driving over.',
      },
    ],
    gettingThereH: 'Getting there',
    dressH: 'What to wear',
    dressIntro: 'Wear what makes you feel good. Here’s a rough guide.',
    dress: [
      { h: 'Ideal', b: 'Smart or summery: suits, dresses, linen, colour.' },
      { h: 'Bring', b: 'Comfortable shoes for the gardens, and a layer for the evening.' },
    ],
    clubH: 'At the venue',
    diet: 'If you need a special diet, please let us know as soon as you can.',
    clubNotes: [
      { h: 'Photos', b: 'Take as many as you like, and add them to the album afterwards.' },
    ],
    questionsH: 'Questions',
    questionsIntro: 'Email either of us.',
    contactLangs: [
      'English',
      'English',
    ],
    giftsH: 'Gifts',
    gifts: [
      'Having you with us is the biggest gift. If you’d still like to give something, a card is perfect.',
    ],
    donate: 'Donate to our chosen charity',
  },

  lock: {
    h: 'Our album',
    text: 'The password is on your invitation.',
    label: 'Password',
    button: 'Open the album',
    help: 'Lost it? Message us and we’ll send it again.',
    back: 'Back to the invitation',
    wrong: 'That password doesn’t match. Check your invitation and try again.',
    expired: 'This link no longer works. Use the password from your invitation.',
  },

  album: {
    titleBefore: 'Our album',
    titleAfter: 'Thank you',
    textBefore: 'Photos from the day will appear here after the wedding. You can already add any you’d like to share.',
    textAfter: 'Thank you for celebrating with us, whether you were there in person or with us from afar. Having our family and friends around us is what made the day. Here are our favourites, and every photo you’ve shared with us.',
    uploadH: 'Add your photos',
    uploadText: 'Choose as many as you like. We look through them first, then they appear here for our guests. We might also add a few to the public gallery on our website. Location data is removed when you upload.',
    nameLabel: 'Your name, so we know who to thank',
    choose: 'Choose photos',
    filterLabel: 'Show photos',
    everyone: 'Everyone’s',
    ours: 'Ours',
    zip: 'Download all photos (.zip)',
    empty: 'No photos yet. Be the first to add some.',
    more: 'Show more photos',
    commentsH: 'Comments',
    commentsEmpty: 'No comments yet. Be the first to leave one.',
    commentName: 'Your name',
    commentText: 'Your comment',
    commentHint: 'We read comments before other guests can see them.',
    commentSend: 'Post comment',
  },

  rsvp: {
    codeH: 'Have an invitation code?',
    codeLabel: 'Invitation code',
    codeHint: 'It’s on your invitation, like ABCD-2345.',
    codeButton: 'Continue',
    codeWrong: 'That code doesn’t match. Check your invitation and try again.',
    inviteOnly: 'Please reply using the link or code on your invitation.',
    hello: 'Hello, {name}',
    upTo: 'Up to {n} people.',
    nav: 'RSVP',
    h: 'Will you join us?',
    intro: 'Let us know if you can come, so we can plan the day.',
    replyBy: 'Please reply by {date}.',
    name: 'Your name',
    nameHint: 'Replying for more people? Add their names too.',
    attending: 'Can you come?',
    yes: 'Yes, I’ll be there',
    no: 'Sorry, I can’t make it',
    party: 'How many of you, including you?',
    events: 'Which parts of the day will you join?',
    diet: 'Any dietary needs?',
    message: 'A message for us',
    email: 'Your email',
    emailHint: 'So we can reach you if plans change.',
    optional: 'optional',
    send: 'Send reply',
    update: 'Update reply',
    thanks: 'Thank you! We’ve got your reply.',
    yourReply: 'Your reply',
    youSaidYes: 'You’re coming, {n} in your party.',
    youSaidNo: 'You can’t make it. We’ll miss you.',
    change: 'Change your reply',
    closed: 'Replies have closed. If something has changed, please get in touch.',
    needName: 'Please add your name.',
    needAttending: 'Please say whether you can come.',
  },

  gallery: {
    h: 'Photos',
    textBefore: 'A few of our favourites from the day. Guests can see every photo in ',
    albumLink: 'the album',
    textAfter: '.',
    empty: 'No photos yet. Check back after the wedding.',
  },

  maintenance: {
    title: 'Back soon',
    text: 'We’re making a few changes to the website. Please check back in a little while.',
    retry: 'Try again',
    soonTitle: 'Coming soon',
    soonText: 'Our wedding website is nearly ready. Please check back soon.',
  },

  notFound: {
    h: 'Not here',
    text: 'There’s no page at this address. Try the invitation or the album instead.',
    link: 'Go to the invitation',
  },

  // Used by the browser scripts. {name}, {i}, {n}, {status} are filled in there.
  ui: {
    madeWith: 'Made with Wedding website',
    photoBy: 'Photo by {name}',
    weddingPhoto: 'Wedding photo',
    prev: 'Previous photo',
    next: 'Next photo',
    close: 'Close',
    uploading: 'Uploading {i} of {n}…',
    sent: {
      one: 'Thank you! {n} photo sent. It’ll appear once we’ve had a look.',
      other: 'Thank you! {n} photos sent. They’ll appear once we’ve had a look.',
    },
    added: {
      one: '{n} photo added to the album.',
      other: '{n} photos added to the album.',
    },
    failed: '{n} didn’t upload:',
    connection: 'Connection lost. Please try again.',
    uploadFailed: 'Upload failed ({status}).',
    like: 'Like',
    commentPending: 'Only you can see this until we’ve approved it.',
    commentThanks: 'Thank you! Your comment will appear for everyone once we’ve read it.',
    commentFailed: 'Your comment didn’t send. Please try again.',
  },

  // Ready-made messages for sharing links in this language (admin → Share).
  share: {
    site: 'Our wedding website, with everything for the day:',
    album: 'Photos from our wedding. This link opens the album without a password:',
  },

  errors: {
    busy: 'The website is busy. Please try again in a moment.',
    signIn: 'Please sign in again.',
    noPhoto: 'No photo received.',
    unsupported: '“{file}” isn’t a photo we can read. JPEG, PNG and WebP work best.',
    tooBig: 'That photo is over 40 MB.',
    uploadFailed: 'Upload failed.',
    server: 'Something went wrong on our side.',
    tooMany: 'Too many attempts. Please wait a few minutes and try again.',
    commentEmpty: 'Please add your name and a comment.',
  },

  // Admins only, and only when SUPPORT_URL is set: a quiet thank-you link for the app's maker. {link} and {name}
  // are filled in automatically.
  support: {
    setup: 'Enjoying it? If this saved you time, you can {link}.',
    setupLink: 'buy the maker a coffee',
    madeBy: 'Made by {name}',
    coffee: 'Buy me a coffee',
    newTab: '(opens in a new tab)',
    panelTitle: 'Support the maker',
    switchLabel: 'Show “buy me a coffee” to admins',
    switchHint: 'A small thank-you link for the person who made this app. Only admins see it, never guests.',
  },
};
