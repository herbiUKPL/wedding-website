// Polski. Same shape as en.js.

export default {
  meta: {
    dayTitle: 'Ten dzień',
    albumTitle: 'Nasz album',
    photosTitle: 'Zdjęcia',
    notFoundTitle: 'Nie znaleziono strony',
  },

  nav: {
    label: 'Menu główne',
    language: 'Język',
    openMenu: 'Otwórz menu',
    closeMenu: 'Zamknij menu',
    home: 'Strona główna',
    theDay: 'Ten dzień',
    where: 'Gdzie',
    practical: 'Praktyczne',
    album: 'Album',
    whatToWear: 'Co założyć',
  },

  hero: {
    alt: 'Weselny stół nakryty na zewnątrz, z żółtymi i białymi kwiatami',
    caption: 'Zdjęcie: Bruno Ngarukiye, Unsplash',
  },

  home: {
    announce: 'Bierzemy ślub',
    welcomeH: 'Zapraszamy',
    welcome: 'Bardzo chcielibyśmy, żebyście byli z nami, kiedy tego lata weźmiemy ślub. Wszystko, czego potrzebujecie na ten dzień, znajdziecie tutaj, a po ślubie podzielimy się tu zdjęciami, także Waszymi.',
    dayH: 'Ten dzień',
    dayLink: 'Dojazd, strój i praktyczne informacje',
    whereH: 'Gdzie',
    storyH: 'Nasza historia',
    story: 'Tu jest miejsce na Waszą historię: jak się poznaliście, wspólna podróż, na co czekacie. Kilka zdań w zupełności wystarczy.\n\nNapiszcie własną w Treść → Strona główna.',
    noteH: 'Wieczór',
    // Paragraphs separated by a blank line.
    note: 'Tu wpiszcie wszystko, co goście powinni wiedzieć o wieczorze, na przykład dla kogo jest, o której się zaczyna albo jaki obowiązuje strój.\n\nJeśli potrzebujecie specjalnej diety, dajcie nam znać jak najszybciej.',
    whatToWear: 'Co założyć',
    photosH: 'Zdjęcia',
    seeAllPhotos: 'Zobacz wszystkie zdjęcia',
    albumH: 'Po ślubie to będzie nasz album ze zdjęciami',
    albumText: 'Róbcie zdjęcia w trakcie dnia. Potem możecie dodać je tutaj prosto z telefonu: bez aplikacji i bez zakładania konta, wystarczy hasło z zaproszenia.',
    openAlbum: 'Otwórz album',
  },

  // Same order as content.times.
  timeline: [
    {
      title: 'Ceremonia',
      place: 'Ratusz w Riverside',
      who: 'Zapraszamy wszystkich',
    },
    {
      title: 'Drinki i zdjęcia',
      place: 'W ogrodach za ratuszem',
      who: 'Zapraszamy wszystkich',
    },
    {
      title: 'Kolacja',
      place: 'The Old Barn, Hilltop',
      who: 'Zaproszeni goście',
    },
    {
      title: 'Tańce',
      place: 'The Old Barn, Hilltop',
      who: 'Zaproszeni goście',
    },
  ],

  directions: 'Otwórz mapę',

  // In the order of the day. Each venue's map link is in content.maps, in the same order.
  venues: [
    {
      town: 'Riverside',
      name: 'Ratusz',
      address: [
        'Market Square',
        'Riverside',
      ],
      role: 'Ceremonia o 13:00, potem drinki w ogrodach. Zapraszamy wszystkich.',
      about: 'Wejście bez schodów od strony bocznej.',
      points: [
        'Prosimy przyjść do 12:45.',
        'Bezpłatny parking przy Mill Lane.',
      ],
      // "How: where", one per line.
      travel: [
        'Pociąg: stacja Riverside, 5 minut pieszo',
        'Autobus: linie 4 i 12, przystanek Market Square',
      ],
    },
    {
      town: 'Hilltop',
      name: 'The Old Barn',
      address: [
        'Orchard Lane',
        'Hilltop',
      ],
      role: 'Kolacja o 17:00, a od 19:00 tańce, dla zaproszonych gości.',
      about: 'Około 20 minut samochodem od ratusza.',
      points: [
        'Przy stodole jest parking, a na koniec wieczoru można zamówić taksówkę.',
      ],
      // "How: where", one per line.
      travel: [
        'Samochód: jedźcie za znakami do Orchard Farm',
        'Taksówka: bliżej terminu podamy lokalne numery',
      ],
    },
  ],

  day: {
    title: 'Ten dzień',
    intro: 'Na ceremonię i drinki po niej zapraszamy wszystkich. Kolacja i tańce są dla zaproszonych gości.',
    timetableH: 'Plan dnia',
    transferH: 'Między miejscami',
    transferIntro: 'The Old Barn jest około 20 minut od ratusza.',
    transfer: [
      {
        h: 'Samochodem',
        b: 'Jedźcie za znakami do Orchard Farm. Miejsc parkingowych jest dużo.',
      },
      {
        h: 'Wspólny dojazd',
        b: 'Dajcie nam znać, a skontaktujemy Was z innymi gośćmi, którzy jadą samochodem.',
      },
    ],
    gettingThereH: 'Jak dojechać',
    dressH: 'Co założyć',
    dressIntro: 'Ubierzcie się tak, żeby dobrze się czuć. Kilka wskazówek:',
    dress: [
      { h: 'Najlepiej', b: 'Elegancko albo letnio: garnitury, sukienki, len, kolory.' },
      { h: 'Weźcie ze sobą', b: 'Wygodne buty do ogrodu i coś cieplejszego na wieczór.' },
    ],
    clubH: 'Na miejscu',
    diet: 'Jeśli potrzebujecie specjalnej diety, dajcie nam znać jak najszybciej.',
    clubNotes: [
      { h: 'Zdjęcia', b: 'Róbcie ich ile chcecie, a potem dodajcie je do albumu.' },
    ],
    questionsH: 'Pytania',
    questionsIntro: 'Napiszcie do któregoś z nas.',
    contactLangs: [
      'angielski',
      'angielski',
    ],
    giftsH: 'Prezenty',
    gifts: [
      'Wasza obecność jest dla nas największym prezentem. Jeśli mimo to chcecie coś dać, kartka w zupełności wystarczy.',
    ],
    donate: 'Wesprzyj wybraną przez nas organizację',
  },

  lock: {
    h: 'Nasz album',
    text: 'Hasło znajdziecie na zaproszeniu.',
    label: 'Hasło',
    button: 'Otwórz album',
    help: 'Zgubiliście je? Napiszcie do nas, a wyślemy je ponownie.',
    back: 'Wróć do zaproszenia',
    wrong: 'To hasło się nie zgadza. Sprawdźcie zaproszenie i spróbujcie ponownie.',
    expired: 'Ten link już nie działa. Użyjcie hasła z zaproszenia.',
  },

  album: {
    titleBefore: 'Nasz album',
    titleAfter: 'Dziękujemy',
    textBefore: 'Zdjęcia z tego dnia pojawią się tu po ślubie. Już teraz możecie dodać swoje.',
    textAfter: 'Dziękujemy, że świętowaliście z nami, na miejscu albo z daleka. To dzięki rodzinie i przyjaciołom ten dzień był tak wyjątkowy. Oto nasze ulubione zdjęcia i wszystkie, którymi się z nami podzieliliście.',
    uploadH: 'Dodajcie swoje zdjęcia',
    uploadText: 'Wybierzcie tyle, ile chcecie. Najpierw je przejrzymy, a potem pojawią się tutaj dla naszych gości. Kilka możemy też dodać do publicznej galerii na naszej stronie. Dane o lokalizacji są usuwane podczas przesyłania.',
    nameLabel: 'Imię, żebyśmy wiedzieli, komu podziękować',
    choose: 'Wybierz zdjęcia',
    filterLabel: 'Pokaż zdjęcia',
    everyone: 'Wszystkie',
    ours: 'Nasze',
    zip: 'Pobierz wszystkie zdjęcia (.zip)',
    empty: 'Nie ma jeszcze zdjęć. Dodajcie pierwsze.',
    more: 'Pokaż więcej zdjęć',
    commentsH: 'Komentarze',
    commentsEmpty: 'Nie ma jeszcze komentarzy. Napiszcie pierwszy!',
    commentName: 'Imię',
    commentText: 'Komentarz',
    commentHint: 'Czytamy komentarze, zanim zobaczą je inni goście.',
    commentSend: 'Dodaj komentarz',
  },

  rsvp: {
    codeH: 'Masz kod z zaproszenia?',
    codeLabel: 'Kod z zaproszenia',
    codeHint: 'Znajdziesz go na zaproszeniu, np. ABCD-2345.',
    codeButton: 'Dalej',
    codeWrong: 'Ten kod się nie zgadza. Sprawdź zaproszenie i spróbuj jeszcze raz.',
    inviteOnly: 'Odpowiedz, korzystając z linku lub kodu z zaproszenia.',
    hello: 'Dzień dobry, {name}',
    upTo: 'Maksymalnie {n} osoby.',
    nav: 'Potwierdź',
    h: 'Będziecie z nami?',
    intro: 'Dajcie nam znać, czy możecie przyjść, żebyśmy mogli wszystko zaplanować.',
    replyBy: 'Prosimy o odpowiedź do {date}.',
    name: 'Imię i nazwisko',
    nameHint: 'Odpowiadasz za kilka osób? Dopisz ich imiona.',
    attending: 'Czy możesz przyjść?',
    yes: 'Tak, będę',
    no: 'Niestety nie dam rady',
    party: 'Ile osób, łącznie z Tobą?',
    events: 'W których częściach dnia weźmiesz udział?',
    diet: 'Specjalna dieta?',
    message: 'Wiadomość dla nas',
    email: 'Twój e-mail',
    emailHint: 'Żebyśmy mogli się odezwać, jeśli coś się zmieni.',
    optional: 'opcjonalnie',
    send: 'Wyślij odpowiedź',
    update: 'Zmień odpowiedź',
    thanks: 'Dziękujemy! Mamy Twoją odpowiedź.',
    yourReply: 'Twoja odpowiedź',
    youSaidYes: 'Będziesz z nami. Liczba osób: {n}.',
    youSaidNo: 'Nie możesz przyjść. Będzie nam Ciebie brakowało.',
    change: 'Zmień odpowiedź',
    closed: 'Czas na odpowiedzi minął. Jeśli coś się zmieniło, odezwij się do nas.',
    needName: 'Wpisz swoje imię.',
    needAttending: 'Zaznacz, czy możesz przyjść.',
  },

  gallery: {
    h: 'Zdjęcia',
    textBefore: 'Kilka naszych ulubionych zdjęć z tego dnia. Goście mogą zobaczyć wszystkie zdjęcia w ',
    albumLink: 'albumie',
    textAfter: '.',
    empty: 'Nie ma jeszcze zdjęć. Zajrzyjcie tu po ślubie.',
  },

  maintenance: {
    title: 'Zaraz wracamy',
    text: 'Wprowadzamy kilka zmian na stronie. Zajrzyjcie tu ponownie za chwilę.',
    retry: 'Spróbuj ponownie',
    soonTitle: 'Już wkrótce',
    soonText: 'Nasza strona ślubna jest prawie gotowa. Zajrzyjcie tu niedługo.',
  },

  notFound: {
    h: 'Nic tu nie ma',
    text: 'Pod tym adresem nie ma żadnej strony. Zajrzyjcie do zaproszenia albo do albumu.',
    link: 'Przejdź do zaproszenia',
  },

  // Used by the browser scripts. {name}, {i}, {n}, {status} are filled in there.
  ui: {
    madeWith: 'Strona zrobiona w Wedding website',
    photoBy: 'Autor zdjęcia: {name}',
    weddingPhoto: 'Zdjęcie ze ślubu',
    prev: 'Poprzednie zdjęcie',
    next: 'Następne zdjęcie',
    close: 'Zamknij',
    uploading: 'Przesyłanie {i} z {n}…',
    sent: {
      one: 'Dziękujemy! Wysłano {n} zdjęcie. Pojawi się, gdy je przejrzymy.',
      few: 'Dziękujemy! Wysłano {n} zdjęcia. Pojawią się, gdy je przejrzymy.',
      many: 'Dziękujemy! Wysłano {n} zdjęć. Pojawią się, gdy je przejrzymy.',
      other: 'Dziękujemy! Wysłano {n} zdjęcia. Pojawią się, gdy je przejrzymy.',
    },
    added: {
      one: 'Dodano {n} zdjęcie do albumu.',
      few: 'Dodano {n} zdjęcia do albumu.',
      many: 'Dodano {n} zdjęć do albumu.',
      other: 'Dodano {n} zdjęcia do albumu.',
    },
    failed: 'Nie udało się przesłać ({n}):',
    connection: 'Utracono połączenie. Spróbujcie ponownie.',
    uploadFailed: 'Przesyłanie nie powiodło się ({status}).',
    like: 'Lubię to',
    commentPending: 'Ten komentarz widzicie tylko wy, dopóki go nie zatwierdzimy.',
    commentThanks: 'Dziękujemy! Komentarz pojawi się dla wszystkich, gdy go przeczytamy.',
    commentFailed: 'Nie udało się wysłać komentarza. Spróbujcie ponownie.',
  },

  // Ready-made messages for sharing links in this language (admin → Share).
  share: {
    site: 'Nasza strona ślubna, ze wszystkim, co trzeba wiedzieć o tym dniu:',
    album: 'Zdjęcia z naszego ślubu. Ten link otwiera album bez hasła:',
  },

  errors: {
    busy: 'Strona jest teraz zajęta. Spróbuj ponownie za chwilę.',
    signIn: 'Zalogujcie się ponownie.',
    noPhoto: 'Nie otrzymaliśmy zdjęcia.',
    unsupported: 'Nie możemy odczytać pliku „{file}”. Najlepiej działają JPEG, PNG i WebP.',
    tooBig: 'To zdjęcie ma ponad 40 MB.',
    uploadFailed: 'Przesyłanie nie powiodło się.',
    server: 'Coś poszło nie tak po naszej stronie.',
    tooMany: 'Zbyt wiele prób. Odczekajcie kilka minut i spróbujcie ponownie.',
    commentEmpty: 'Wpiszcie imię i komentarz.',
  },

  support: {
    setup: 'Podoba się? Jeśli oszczędziło Ci to czasu, możesz {link}.',
    setupLink: 'postawić twórcy kawę',
    madeBy: 'Autor: {name}',
    coffee: 'Postaw mi kawę',
    newTab: '(otwiera się w nowej karcie)',
    panelTitle: 'Wesprzyj twórcę',
    switchLabel: 'Pokazuj „postaw mi kawę” administratorom',
    switchHint: 'Mały link z podziękowaniem dla twórcy aplikacji. Widzą go tylko administratorzy, nigdy goście.',
  },
};
