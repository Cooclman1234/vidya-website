import type { Content } from "./en";

/**
 * German.
 *
 * Not en.ts rendered line by line — the same argument, made in German. The
 * first pass was literal and it showed. Four decisions had to be made once and
 * then held everywhere:
 *
 * · **Konzept, nicht Begriff.** "Concept" was coming out as "Begriff"
 *   throughout. A Begriff is a term — a word with a definition. What this
 *   product teaches is the idea behind the word, which is a Konzept. The whole
 *   depth metaphor collapses if the thing standing on a foundation turns out
 *   to be a piece of vocabulary.
 *
 * · **Fundament, nicht Boden.** "A floor you can reach" has no German
 *   equivalent. "Boden" is soil, or the surface you stand on, and "einen Boden
 *   erreichen" reads as falling rather than as arriving. German builds the
 *   same picture the other way up: a Konzept has a Fundament, and Vidya digs
 *   down to it.
 *
 * · **Vidya by name, not "es" / "ihm".** English can lean on "it" for pages at
 *   a time. A German neuter pronoun for a product reads cold, and "Was gebe
 *   ich ihm?" reads as handing something to an object. Vidya is named wherever
 *   the pronoun would otherwise have to carry the sentence.
 *
 * · **du, nicht Sie.** The audience is students and the English is direct.
 *   Sie would be correct and would kill the voice. Switching later means
 *   touching every string in this file.
 *
 * "von Grund auf" carries "from the ground up" almost exactly, idiom and all —
 * the one piece of luck in the file, and what the whole metaphor rests on.
 *
 * Strings marked `your wording` came from you and are kept to the character;
 * everything around them was rewritten to sit with them rather than the other
 * way round. Three of them had to go when the copy was brought in line with
 * the product, because they promised what it does not do yet: the hero lede
 * (learning from a bare topic name), stage 04's blurb (steps that open one
 * level deeper) and the second audience card (a subject with no syllabus).
 * Their replacements are marked `replaced your wording` — rewrite them in your
 * own words if they do not sound like you.
 *
 * The product itself is in English for now, so its buttons are described
 * here rather than named ("lässt sie dir erklären", not „Explain“), and the
 * three session titles are translated. When the product gets German labels,
 * use the same words here.
 *
 * Typed `Content`, so a key that is missing or renamed in en.ts fails the
 * build here rather than rendering English inside a German sentence.
 */
const de: Content = {
  site: {
    name: "Vidya.",
    tagline: "Lerne alles von Grund auf.",
    descriptor: "Eine Plattform, um Wissen aufzubauen.",
    summary:
      "Vidya liest die Vorlesungen deines Kurses, findet heraus, worauf jede aufbaut, prüft, was du schon weißt, und erklärt sie dir Folie für Folie — mit der Folie vor Augen.",
    ctaLabel: "Auf die Warteliste",
    url: "https://vidya.study",
  },

  nav: [
    { href: "/how-it-works", label: "Wie es funktioniert" },
    { href: "/ground-up", label: "Von Grund auf" },
    { href: "/for-anyone", label: "Lernwege" },
    { href: "/questions", label: "Fragen" },
  ],

  home: {
    hero: {
      line: "Lerne alles",
      // One chunk: "von Grund auf." holds a single line at every width.
      lineAccentParts: ["von Grund auf."],
      // replaced your wording
      lede: "Leg die Vorlesungen deines Kurses in einen Ordner und öffne die, bei der du gerade bist. Vidya liest den ganzen Ordner, findet heraus, worauf diese Vorlesung aufbaut, prüft, ob du das schon kannst, und erklärt sie dir dann Folie für Folie — mit der Folie vor Augen, in deinem Tempo.",
      note: "Kein Prompt nötig — Folien wählen und loslegen",
      secondaryCta: "So wird unterrichtet",
    },
    stats: [
      { figure: "2 Std.", label: "Verpasste Vorlesung" },
      { figure: "4 Std.+", label: "Nacharbeiten aus den Notizen" },
      { figure: "0", label: "Prompts, die du schreiben musst", accent: true },
      { figure: "0", label: "Grundlagen, nach denen du fragen musst", accent: true },
    ],
    statsEyebrow: "Das Problem",
    statsTitle: "Zwei verpasste Stunden kosten dich vier.",
    // your wording
    statsNote:
      "Angenommen, eine Vorlesung dauert 2 Stunden, das Nachholen der Vorlesung dauert meistens doppelt so lange! Warum? Weil die Vorlesungen meistens nicht detailliert genug sind oder ungenau sind. Dann kommt man zum Lernen erst später dran.",
    comparison: {
      eyebrow: "Und der übliche Versuch, das zu lösen",
      // your wording
      lede: "Also fügst du die Vorlesung in einen Chat ein. Das trägt bis zur ersten Stelle, der du nicht folgen kannst — dann schreibst du Prompts, statt zu lernen, und findest lückenweise heraus, wie die Vorlesung aufgebaut ist.",
      left: {
        title: "Eine Vorlesung in ein Chatfenster kopieren",
        points: [
          /* "die du zu stellen wusstest" was stilted. This wording also echoes
             the origin note below, which tells the same story in prose. */
          "Du bekommst eine Antwort auf die Frage, die du formulieren konntest.",
          "Jede fehlende Voraussetzung wird zum nächsten Prompt.",
          "Die halbe Mühe geht dafür drauf, dich verständlich zu machen.",
          "Der Chatverlauf scrollt weg, und mit ihm die Struktur.",
        ],
      },
      right: {
        /* Parallel to the left title on purpose — same lecture, other door.
           "Es Vidya überlassen" left the object unnamed and the pairing loose. */
        title: "Dieselbe Vorlesung an Vidya geben",
        /* Each line answers the one opposite it in the left column. Keep them
           paired and keep the counts equal — the argument is made by the two
           lists reading across, not down. */
        points: [
          "Die ganze Vorlesung ist geplant, bevor du ein Wort liest.",
          "Was sie voraussetzt, wird zuerst geprüft, ungefragt.",
          // your wording
          "Es erkennt, wo dein Wissensstand liegt — du musst dich nicht erklären und konstant nachfragen.",
          // your wording
          "Die Struktur bleibt erhalten. Man kehrt zu einem Schritt zurück, nicht zu einem Thread.",
        ],
      },
    },
    workstation: {
      eyebrow: "Der Arbeitsplatz",
      title: "Auf der einen Seite deine Folie. Auf der anderen dein Tutor.",
      lede: "Jede Sitzung öffnet sich auf demselben geteilten Bildschirm: links das Material, rechts der Chat. Vidya weiß immer, auf welcher Seite du gerade bist — du musst sie nie beschreiben.",
      points: [
        {
          n: "01",
          title: "Die Folie bleibt vor dir",
          body: "PDFs und PowerPoint-Foliensätze öffnen sich Seite für Seite, die Nachbarseiten im Blick und eine Leiste zum Durchblättern. Jede Seite ist nur eine Miniatur entfernt.",
        },
        {
          n: "02",
          title: "Jede Frage nimmt ihre Seite mit",
          body: "Die Seite auf dem Bildschirm geht mit deiner Frage mit, und jede Antwort ist mit der Folie markiert, um die es geht. Die Ansicht blättert dorthin, während Vidya erklärt, und die Markierung bringt dich später wieder hin.",
        },
        {
          n: "03",
          title: "Erst lesen, dann entscheiden",
          body: "Du liest die Folie selbst. Klar? Weiter zur nächsten, ganz ohne Tutor. Unklar? Lass sie dir erklären — in kurzen Nachrichten, eine nach der anderen, so schnell du weiterklickst.",
        },
        {
          n: "04",
          title: "Ein zweiter Chat für Nebenbei-Fragen",
          body: "Neben dem Chat der Lektion liegt ein zweiter für Notizen, mit eigenem Verlauf: eine Definition, eine Zusammenfassung, ein weiteres Beispiel, ohne die Lektion aus der Spur zu bringen.",
        },
      ],
    },
    strata: {
      eyebrow: "Der Kerngedanke",
      title: "Vorlesung nicht verstanden? Vidya fängt ganz unten an.",
      // your wording
      lede: "Ein Konzept wird erst erklärt, wenn alle Grundlagen darunter verstanden sind. Vidya geht immer tiefer in die Grundlagen und hebt dich hoch, damit du die Konzepte verstehst.",
    },
  },

  pipeline: [
    {
      n: "01",
      // your wording
      tag: "Start",
      // your wording
      title: "Dein Material hinzufügen",
      blurb:
        "Die Folien dieser Woche, die Vorlesungen davor, Übungsblätter und deine eigenen Notizen.",
      /* "Foliendeck" was the English word wearing a German coat; "Foliensatz"
         is what anyone at a German university actually says. */
      long: "Leg einen Ordner für den Kurs an und pack alles hinein: Foliensätze und PDFs der Vorlesungen, Übungsblätter, deine eigenen Notizen. Vidya liest jedes PDF und jeden PowerPoint-Foliensatz Seite für Seite und Folie für Folie — den Text, und von jeder Seite, die der Text allein nicht trägt, ein Bild. So geht kein Diagramm, keine Tabelle und keine eingescannte Seite verloren. Jede Datei wird einmal gelesen und behalten.",
    },
    {
      n: "02",
      tag: "Plan",
      title: "Der Weg, und worauf er steht",
      // your wording
      blurb:
        "Intern werden zwei Listen erstellt. Eine, die in der Vorlesung gelehrt wird und eine, die das Wissen schon erwartet.",
      long: "Bevor irgendetwas erklärt wird, plant Vidya die Lektion: den roten Faden durch die Folien — wohin die Vorlesung will und warum jede Folie da ist — und das, was die Vorlesung bei dir schon voraussetzt. Diese Fundamente sucht Vidya im Rest deines Kursordners, sodass eine frühere Vorlesung zu dem Ort wird, an dem eine Lücke geschlossen wird. Folien, die eine als mehrere Seiten exportierte Animation sind, werden erkannt und als eine erklärt. Während der Planung siehst du, woran Vidya gerade arbeitet.",
    },
    {
      n: "03",
      tag: "Prüfen",
      title: "Wo du schon stehst",
      // your wording
      blurb: "Vidya stellt dir erst Fragen und ordnet deinen Wissensstand ein.",
      long: "Dann fragt Vidya. Eine offene Frage zu allem, worauf sich die Vorlesung stützt — keine Auswahlantworten, deine eigenen Worte. Zu jeder Antwort bekommst du Feedback: was stimmte, was zu korrigieren oder zu ergänzen ist, und daneben die frühere Folie, auf der es erklärt wurde — oder wo man es üblicherweise lernt, wenn dein Ordner es nicht hat. Wo du unsicher warst, geht Vidya später besonders sorgfältig vor.",
    },
    {
      n: "04",
      tag: "Lehren",
      title: "Folie für Folie, erst lesen",
      // replaced your wording
      blurb:
        "Du liest jede Folie zuerst und lässt sie dir dann erklären oder gehst weiter.",
      long: "Auf der einen Seite die Folie, auf der anderen der Tutor. Jede Folie liest du zuerst selbst: Ist sie klar, gehst du weiter; ist sie es nicht, lässt du sie dir erklären. Die Erklärung nimmt einen anderen Blickwinkel als die Folie, zeigt dabei auf ihre Teile und kommt in kurzen Nachrichten, die du nacheinander aufrufst. Frag jederzeit — zeigt deine Frage, dass die Lücke auf einer früheren Folie liegt, geht Vidya erst dorthin zurück. Auf der letzten Folie erzählt Vidya die ganze Vorlesung noch einmal als eine Geschichte.",
    },
  ],

  principles: [
    {
      n: "01",
      title: "Vidya liest das Material wie ein Dozent",
      body: "Seite für Seite und Folie für Folie, Bilder eingeschlossen, mit der Reihenfolge und Gewichtung deines Dozenten. Die Lektion folgt deinen Folien, statt sie durch eine Zusammenfassung ihrer selbst zu ersetzen.",
    },
    {
      n: "02",
      title: "Vidya erklärt die Folie, statt sie vorzulesen",
      body: "Wenn du nach einer Erklärung fragst, hast du die Folie schon gelesen — ihre eigene Formulierung hat also nicht gereicht. Vidya nimmt einen anderen Blickwinkel, mit einem Beispiel, einer Analogie oder einer durchgerechneten Aufgabe, und zeigt dabei auf die Teile der Folie, damit Erklärung und Folie zusammenkommen.",
    },
    {
      n: "03",
      title: "Es beginnt bei dem, was du schon weißt",
      body: "Vidya prüft, worauf die Vorlesung aufbaut, bevor es unterrichtet — danach bestimmst du das Tempo: Eine Folie, der du folgst, überspringst du ohne Tutor. Fragst du zu einer, der du nicht folgst, und liegt die eigentliche Lücke früher, geht Vidya zuerst zu dieser Folie zurück.",
    },
    {
      n: "04",
      /* "Protokoll" is minutes of a meeting. What the reader is being promised
         they will not get back is a chat log. */
      title: "Es hinterlässt eine Struktur, keinen Chatverlauf",
      body: "Jede Antwort ist mit der Folie markiert, um die es geht, und die Lektion merkt sich, bei welchem Schritt du bist. Kommst du eine Woche später zurück, landest du an einer Stelle in der Vorlesung, nicht bei Nachricht vierhundert in einem Chatverlauf.",
    },
  ],

  materialOptional: "Diese Vorlesung und die davor",

  depthLevels: [
    {
      level: 0,
      name: "Das Konzept, um das es dir geht",
      body: "Wo die Vorlesung anfängt und wo jedes andere Werkzeug zu erklären beginnt. Für Vidya ist das die Mitte der Geschichte.",
      example: "„Backpropagation aktualisiert die Gewichte.“",
    },
    {
      level: 1,
      name: "Was die Folien vorausgesetzt haben",
      body: "Die Schicht, die das Material nie erwähnt, weil der Dozent sie längst verinnerlicht hat. Hier steigen die meisten aus.",
      example: "Die Kettenregel. Eine Verlustfläche. Ein Gradient.",
    },
    {
      level: 2,
      name: "Was die Folien ausgelassen haben",
      body: "Der Schritt, der laut gesagt und nie aufgeschrieben wurde — oder übersprungen, weil er dem, der vorne steht, selbstverständlich war.",
      example: "Warum eine Ableitung überhaupt irgendwohin zeigt.",
    },
    {
      level: 3,
      name: "Weitere übergreifende Konzepte",
      body: "Die größeren Ideen, in denen das ganze Thema steckt. Sitzen die, hört das Spezifische darüber auf, willkürlich zu wirken.",
      example: "Optimierung. Änderungsrate. Fehler als messbare Größe.",
    },
    {
      level: 4,
      name: "Das Fundament",
      body: "Etwas, das du schon hast. Hier setzt die Erklärung an und baut sich zurück hinauf zu dem, wonach du gefragt hast.",
      /* The English is a folk aphorism, not a sentence. German needs the
         je/desto frame to sound like one rather than like clipped grammar. */
      example: "„Je steiler der Hang, desto schneller rollst du.“",
    },
  ],

  groundUp: {
    eyebrow: "Von Grund auf",
    title: "Jedes Konzept hat ein Fundament.",
    lede: "Jede Vorlesung steht auf früheren — und auf Dingen, die nie jemand aufgeschrieben hat. Vidya findet, worauf eine Vorlesung aufbaut, prüft vor der Lektion, ob du es hast, und geht wieder hinunter, sobald eine Frage zeigt, dass die Lücke tiefer liegt als die Folie vor dir.",
    notes: [
      {
        title: "Nach unten, nicht im Kreis",
        body: "Ein Chat formuliert dieselbe Antwort immer wieder neu, bis eine Fassung sitzt. Zeigt deine Frage, dass die Lücke bei einer früheren Idee liegt, geht Vidya zu der Folie zurück, auf der sie erklärt wurde, erklärt sie von dort und bringt dich wieder hinauf.",
      },
      {
        title: "Aus deinem eigenen Kurs",
        body: "Die Fundamente, die eine Vorlesung braucht, sucht Vidya zuerst in deinen früheren Vorlesungen — eine Lücke wird also mit der Folie geschlossen, auf der dein Kurs es tatsächlich erklärt hat. Nur wenn der Ordner es nicht hat, sagt Vidya, wo man es üblicherweise lernt.",
      },
      {
        title: "Nachvollziehbar bis zur Folie",
        body: "Jeder Teil einer Erklärung ist mit der Folie markiert, um die es geht, und die Ansicht blättert beim Lesen dorthin. Du siehst immer, wovon Vidya spricht, und kannst es mit deinem Material abgleichen.",
      },
    ],
  },

  audiences: [
    {
      tag: "Vidya führt",
      title: "Bring mir die Vorlesung bei",
      body: "Vidya plant die Vorlesung, prüft, worauf sie aufbaut, und erklärt sie dann Folie für Folie als eine zusammenhängende Geschichte. Du liest jede Folie zuerst und holst dir eine Erklärung, wenn sie nicht klar ist.",
      detail:
        "Für die Vorlesung, die du verpasst hast — oder die, in der du saßt und nicht mitkamst. Auf der letzten Folie erzählt Vidya die ganze Vorlesung noch einmal als eine Geschichte, damit du mit dem roten Faden gehst und nicht nur mit den Folien.",
    },
    {
      tag: "Du führst",
      title: "Selbst durcharbeiten",
      // replaced your wording
      body: "Lies die Vorlesung auf deine Art, mit dem Tutor neben der Folie. Frag, wenn du hängst — die Antwort zeigt dir, wo dein Material es erklärt, damit du weiterlesen kannst.",
      detail:
        "Zum Wiederholen, oder für eine Vorlesung, der du größtenteils folgst. Die Seite, auf der du bist, geht mit jeder Frage mit — du musst nie beschreiben, was du gerade ansiehst.",
    },
    {
      tag: "Übungsblätter",
      title: "Übung",
      body: "Arbeite ein Übungsblatt durch, mit einem Tutor, der dir den kleinsten Hinweis gibt, der dich weiterbringt — nicht die Lösung.",
      detail:
        "Zuerst fragt er, was du schon versucht hast. Eine vollständige Lösung gibt es erst, wenn du danach fragst oder nach einem Hinweis immer noch feststeckst — und dann mit jedem Schritt erklärt, damit du die nächste Aufgabe allein schaffst.",
    },
  ],

  faqs: [
    {
      q: "Was gebe ich Vidya?",
      a: "Einen Kursordner: Vorlesungsfolien als PDF oder PowerPoint, Übungsblätter und deine eigenen Notizen. Eingescannte oder handschriftliche Seiten funktionieren als PDF, weil eine Seite mit Bildern oder ohne kopierbaren Text als Bild gelesen wird. Links kannst du ebenfalls ablegen, öffnen kann Vidya sie aber noch nicht, und Aufnahmen werden noch nicht unterstützt.",
    },
    {
      q: "Kann ich auch etwas lernen, hinter dem kein Kurs steht?",
      a: "Noch nicht. Im Moment arbeitet Vidya mit einem Kursordner. Ein Thema allein aus seinem Namen zu lernen ist in Arbeit — wer auf der Warteliste steht, erfährt es zuerst.",
    },
    {
      q: "Worin unterscheidet sich das davon, die Vorlesung in einen Chat zu kopieren?",
      a: "Ein Chat beantwortet die Frage, die du stellen konntest. Vidya ermittelt den Weg durch die Vorlesung und worauf sie aufbaut, fragt dich, wo du schon stehst, und erklärt sie dann mit der Folie vor Augen — auch die Grundlagen, nach denen zu fragen du gar nicht gewusst hättest. Die Fragen kommen von Vidya, nicht von dir.",
    },
    {
      q: "Was heißt „von Grund auf“ in der Praxis?",
      a: "Bevor eine Vorlesung erklärt wird, ermittelt Vidya, worauf sie aufbaut, prüft, ob du es hast, und zeigt dir die frühere Folie, auf der dein Kurs es erklärt hat. Während der Lektion führt eine Frage, die eine tiefere Lücke zeigt, zuerst zu dieser Folie zurück. Der Startpunkt der Vorlesung gilt als Mitte der Geschichte, nicht als Anfang.",
    },
    {
      q: "Weiß Vidya, was ich schon verstehe?",
      a: "Vidya findet es heraus, indem es fragt. Vor einer Lektion beantwortest du offene Fragen dazu, worauf die Vorlesung aufbaut, und wo du unsicher warst, geht Vidya sorgfältiger vor. Danach bestimmst du das Tempo: Eine Folie, der du folgst, überspringst du ohne Tutor.",
    },
    {
      q: "Erfindet Vidya Dinge, die mein Dozent nicht gesagt hat?",
      a: "Vidya erklärt in eigenen Worten und mit eigenen Beispielen — genau dafür fragst du nach einer Erklärung. Aber jeder Teil einer Erklärung ist mit der Folie markiert, um die es geht, sodass du ihn immer mit deinem Material abgleichen kannst, und deine Folien werden nie umgeschrieben.",
    },
    {
      q: "Wie lange dauert die Vorbereitung einer Vorlesung?",
      a: "Das Lesen der Folien dauert Sekunden, und jede Datei wird nur einmal gelesen. Die Planung einer langen Vorlesung — gut hundert Folien mit früheren Vorlesungen im Ordner — dauert etwa fünf Minuten. Währenddessen erfährst du, woran Vidya gerade arbeitet, statt auf einen Balken zu sehen.",
    },
    {
      q: "Bleibt mein Material privat?",
      a: "Deine Dateien gehören dir: Nur du kannst sie öffnen, und sie werden nicht zum Trainieren von Modellen verwendet. Um dich zu unterrichten, schickt Vidya die Seiten, die du lernst, an Claude, das KI-Modell von Anthropic. Eine Erklärung, die einer Person geholfen hat, kann angepasst einer anderen helfen — deine Dateien und deine Antworten bleiben aber deine. Löschst du einen Kursordner, werden seine Dateien mitgelöscht.",
    },
    {
      q: "Was kostet es?",
      a: "Der Preis steht noch nicht fest. Alle auf der Warteliste bekommen das erste Semester kostenlos und erfahren den Preis, bevor es losgeht, nicht danach.",
    },
  ],

  waitlist: {
    lines: ["Einmal lernen,", "von Grund auf."],
    note: "Bring eine Vorlesung mit, die du schon aufgegeben hast. Das ist der ehrliche Test.",
    noteJoined:
      "Du stehst auf der Liste. Bring die Vorlesung mit, die du schon aufgegeben hast — das ist der ehrliche Test.",
    emailLabel: "E-Mail-Adresse",
    placeholder: "du@uni.de",
    firstNameLabel: "Vorname",
    firstNamePlaceholder: "Vorname",
    lastNameLabel: "Nachname",
    lastNamePlaceholder: "Nachname",
    error: "Das hat nicht geklappt. Versuch es gleich noch einmal.",
    thanks: {
      title: "Danke, dass du auf der Warteliste stehst.",
      body:
        "Eine Bestätigung ist auf dem Weg in dein Postfach. Bring die Vorlesung mit, die du schon aufgegeben hast — das ist der ehrliche Test.",
      close: "Schließen",
    },
    email: {
      subject: "Willkommen auf der Vidya-Warteliste",
      heading: "Hey {name}, willkommen an Bord!",
      intro:
        "Wir freuen uns, dass du unserer Warteliste beitrittst. Dich erwarten exklusive Angebote und Neuigkeiten, damit du mehr über unsere Arbeit erfährst.",
      thanks:
        "Vielen Dank für dein Interesse! Wenn du Fragen oder Feedback hast, antworte einfach auf diese E-Mail — wir freuen uns über deine Nachricht.",
      sentTo: "Diese E-Mail wurde an {email} versendet.",
      why: "Du hast diese E-Mail erhalten, weil du dich für unsere Warteliste angemeldet hast.",
    },
  },

  origin: {
    eyebrow: "Warum es das gibt",
    title: "Angefangen hat es mit einer Vorlesung, die ich verpasst habe.",
    // your wording, all three
    paragraphs: [
      "Ich hatte eine zweistündige Vorlesung verpasst und ging davon aus, dass ein Abend ausreichen würde, um den Stoff nachzuholen. Was die Zeit in Anspruch nahm, war nicht das Lernen — es war das Herausfinden dessen, was mir die Notizen nicht verrieten. Jede Folie stützte sich auf etwas, das im Hörsaal laut gesagt, aber nie aufgeschrieben worden war.",
      "Also tat ich, was jeder tut, und fügte das Ganze in einen Chat ein. Das hilft, und es geht langsam voran: Man bekommt eine Antwort auf die Frage, die man formulieren konnte, und jede Antwort deckt eine weitere Grundfrage auf, nach der man zurückgehen und separat fragen muss.",
      "Was ich mir gewünscht habe, gab es nicht — etwas, das eine Vorlesung so vorliest, wie der Dozent sie vorbereitet hat, alles herausarbeitet, was still vorausgesetzt wird, und alles der Reihe nach vermittelt, ohne dass ich wissen muss, wonach ich fragen soll. Genau das ist Vidya.",
    ],
  },

  ui: {
    skipToContent: "Zum Inhalt springen",
    menuOpen: "Menü",
    menuClose: "Schließen",
    navPrimary: "Hauptnavigation",
    navFooter: "Fußzeile",
    logoHome: "Vidya — Startseite",
    withoutVidya: "Ohne Vidya",
    withVidya: "Mit Vidya",
    joined: "Du stehst auf der Liste",
    languageLabel: "Sprache",
    logIn: "Anmelden",
  },

  pages: {
    home: {
      statsSection: "Was Nacharbeiten kostet",
      workstationSection: "Der Arbeitsplatz",
      audiencesEyebrow: "Drei Wege zu lernen",
      seeAllThree: "Alle drei ansehen",
      /* "Wie es funktioniert, vollständig" was the English comma construction
         carried over; German puts it in a noun. */
      howItWorksInFull: "Der ganze Ablauf",
    },
    howItWorks: {
      metaDescription:
        "Vier Stufen: Dein Kursordner wird gelesen, die Vorlesung samt allem, worauf sie aufbaut, wird geplant, offene Fragen prüfen dein Vorwissen, und sie wird Folie für Folie erklärt, mit der Folie vor Augen.",
      eyebrow: "Wie es funktioniert",
      /* "hergibst" means surrendering something. You are handing material over,
         not giving it up. */
      titleLines: ["Von dem, was du mitbringst,", "zu dem, was du verstehst."],
      lede: "Vier Stufen, von einem Ordner voller Folien zu einer Vorlesung, die du selbst erklären könntest: gelesen, geplant, mit deinem Vorwissen abgeglichen und Folie für Folie erklärt, in deinem Tempo.",
      stagesSection: "Die vier Stufen",
      principlesEyebrow: "Was es tut und was nicht",
    },
    groundUp: {
      metaTitle: "Von Grund auf",
      metaDescription:
        "Jede Vorlesung steht auf früheren. Vidya findet, worauf sie aufbaut, prüft, ob du es hast, und geht wieder hinunter, wenn die Lücke tiefer liegt als die Folie.",
      modelSection: "Das Tiefenmodell",
    },
    forAnyone: {
      metaTitle: "Lernwege",
      metaDescription:
        "Lass dir die Vorlesung von Vidya als eine Geschichte erklären, arbeite sie selbst durch mit einem Tutor neben der Folie, oder löse ein Übungsblatt mit Hinweisen vor Lösungen.",
      eyebrow: "Drei Wege zu lernen",
      title: "Ein Kursordner. Drei Wege hindurch.",
      lede: "Jede Sitzung beginnt mit den Folien in deinem Kursordner. Was sich ändert, ist, wer führt: Vidya erklärt die Vorlesung als eine Geschichte, du liest selbst mit einem Tutor neben dir, oder ihr geht ein Übungsblatt durch — Hinweise vor Lösungen.",
      modelSection: "Kursordner rein, neben der Folie erklärt",
      listEyebrow: "Du wählst, wenn du eine Sitzung startest",
    },
    questions: {
      metaTitle: "Fragen",
      metaDescription:
        "Was du Vidya gibst, worin es sich von einem Chatfenster unterscheidet, was mit deinem Material passiert und was es kosten wird.",
      eyebrow: "Fragen",
      title: "Die Fragen, die sich vor der Anmeldung lohnen.",
      lede: "Wenn deine nicht dabei ist, ist sie es, sobald du sie stellst. Alle auf der Warteliste bekommen eine Antwort von einem Menschen.",
      listSection: "Häufig gefragt",
    },
    notFound: {
      eyebrow: "404",
      title: "Hier ist nichts — eine Grundlage, die wir nicht gelegt haben.",
      body: "Die Seite, die du gesucht hast, gibt es nicht. Die, die es gibt, stehen unten.",
      home: "Zurück zum Anfang",
    },
  },

  viz: {
    dragHint: "Zum Drehen ziehen",
    playingHint: "Läuft",
    graph: {
      title: "Jedes Konzept der Vorlesung — und was es trägt",
      /* The old hint was a word-order transcription of "hover a tier to hold
         it" and parsed as nothing at all. */
      hint: "Auf einer Ebene bleiben, um sie zu halten",
      /** Bottom of the stack is last. Order matches the tiers in the model. */
      tiers: [
        "Das Konzept, um das es dir geht",
        "Was die Folien vorausgesetzt haben",
        "Was die Folien ausgelassen haben",
        "Weitere übergreifende Konzepte",
        "Das Fundament",
      ],
    },
    lattice: {
      title: "Eine Vorlesung, vier Stufen",
      pickHint: "Stufe wählen",
    },
    strata: {
      title: "Der Stapel, vom Konzept hinunter bis zu deinem Fundament",
      interactiveTitle: "Unter ein Konzept schauen, Ebene für Ebene",
      touchedHint: "Eine Ebene hinunter oder Schicht anklicken",
      deeper: "Die Ebene darunter zeigen",
      collapse: "Zurück zum Konzept",
      atFloor: "Fundament erreicht",
      /** {n} and {of} are replaced with numbers — keep both placeholders. */
      depthOf: "Ebene {n} von {of}",
    },
    converge: {
      title: "Alles im Kursordner, auf dieselbe Weise gelesen",
      sources: ["Vorlesungsfolien", "Übungsblätter", "Deine Notizen"],
      gate: "Vidya",
      output: "Neben der Folie erklärt",
    },
  },
};

export default de;
