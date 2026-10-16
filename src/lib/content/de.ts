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
 * way round.
 *
 * Typed `Content`, so a key that is missing or renamed in en.ts fails the
 * build here rather than rendering English inside a German sentence.
 */
const de: Content = {
  site: {
    name: "Vidya.",
    tagline: "Lerne alles von Grund auf.",
    descriptor: "Eine Plattform, um Wissen aufzubauen.",
    /* The old version said "erfasst jeden Begriff ... ordnet sie", a singular
       antecedent with a plural pronoun. Plural throughout fixes it. */
    summary:
      "Vidya erfasst alle Konzepte deiner Vorlesung, ordnet sie so, dass keines vor seinem Fundament steht, und erklärt eines nach dem anderen in Schritten, die du weiter aufklappen kannst.",
    ctaLabel: "Auf die Warteliste",
    url: "https://vidya.study",
  },

  nav: [
    { href: "/how-it-works", label: "Wie es funktioniert" },
    { href: "/ground-up", label: "Von Grund auf" },
    { href: "/for-anyone", label: "Für alle" },
    { href: "/questions", label: "Fragen" },
  ],

  home: {
    hero: {
      line: "Lerne alles",
      // One chunk: "von Grund auf." holds a single line at every width.
      lineAccentParts: ["von Grund auf."],
      // your wording
      lede: "Gib eine Vorlesung, ein Kapitel, eine Abhandlung ein — oder einfach nur den Namen von etwas, das du verstehen möchtest. Vidya erarbeitet alle damit verbundenen Konzepte und deren Grundlagen und erklärt sie dann der Reihe nach: Ausgehend von dem, was du bereits weißt, und indem es überprüft, ob du es verstanden hast, bevor es weitergeht.",
      /* "keine Grundlagen erfragen" was a literal fold of the English and read
         as an instruction not to ask. The promise is the opposite: you never
         have to. */
      note: "Ein Prompt zum Start — nach Grundlagen fragst du nie",
      secondaryCta: "So wird unterrichtet",
    },
    stats: [
      { figure: "2 Std.", label: "Verpasste Vorlesung" },
      { figure: "4 Std.+", label: "Nacharbeiten aus den Notizen" },
      { figure: "1", label: "Prompt, den du schreiben musst", accent: true },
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
          "Die ganze Vorlesung ist erfasst, bevor du ein Wort liest.",
          "Grundlagen kommen zuerst, ungefragt.",
          // your wording
          "Es erkennt, wo dein Wissensstand liegt — du musst dich nicht erklären und konstant nachfragen.",
          // your wording
          "Die Struktur bleibt erhalten. Man kehrt zu einem Schritt zurück, nicht zu einem Thread.",
        ],
      },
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
        "Folien, Notizen, eine Aufnahme, ein Kapitel — oder einfach der Name eines Themas.",
      /* "Foliendeck" was the English word wearing a German coat; "Foliensatz"
         is what anyone at a German university actually says. */
      long: "Was du wirklich hast, reicht. Ein um 2 Uhr nachts exportierter Foliensatz, ein Foto von fremder Handschrift, eine Stunde Audio, ein PDF-Kapitel, ein Repository. Vidya liest es Seite für Seite und Folie für Folie, so wie ein Dozent es vorbereiten würde — und behält die Reihenfolge und die Gewichtung deiner Vorlesung bei, statt sie zu einer Zusammenfassung ihrer selbst umzubauen.",
    },
    {
      n: "02",
      tag: "Karte",
      title: "Jedes Konzept, aufgelistet",
      // your wording
      blurb:
        "Intern werden zwei Listen erstellt. Eine, die in der Vorlesung gelehrt wird und eine, die das Wissen schon erwartet.",
      /* Opens on the first list rather than re-announcing the two, which the
         blurb directly above has just done. */
      long: "Auf der ersten Liste steht jedes Konzept, das das Material vermitteln will. Auf der zweiten jedes Fundament, auf dem diese Konzepte stehen — die Notation, die frühere Vorlesung, das in einem Nebensatz abgehandelte Ergebnis. Zwischen beiden bleibt nichts unerfasst, worauf das Thema aufbaut. Erklärt wird noch nichts: Das hier ist die Bestandsaufnahme vor dem Bau.",
    },
    {
      n: "03",
      tag: "Verorten",
      title: "Wo du schon stehst",
      // your wording
      blurb: "Vidya stellt dir erst Fragen und ordnet deinen Wissensstand ein.",
      long: "Bevor irgendetwas erklärt wird, fragt Vidya. Ein paar Fragen zum Thema — und was du daraus machst — zeigen, wo dein Verständnis tatsächlich aufhört, statt dir einen Startpunkt zu unterstellen. Erst danach werden die Konzepte sortiert, sodass keines vor seinem Fundament kommt und alles, was du nachweislich schon kannst, aus dem Weg fällt.",
    },
    {
      n: "04",
      tag: "Lehren",
      title: "Schritte, die sich öffnen",
      // your wording
      blurb:
        "Jeder Schritt geht auf Wunsch eine Ebene tiefer, so weit hinunter, wie du es brauchst. Alle Grundlagen werden dir beigebracht.",
      long: "Jetzt wird unterrichtet — und weiter gefragt. Jeder Schritt lässt sich eine Ebene weiter aufklappen und geht so lange hinunter, bis er bei etwas ankommt, das du schon hast; und immer wieder wird geprüft, ob ein Schritt saß, bevor darauf aufgebaut wird. Du hängst nie im Nachfragen fest und bekommst nie eine Textwand — Tiefe ist da, wenn du nachdrückst, und weggeklappt, wenn nicht.",
    },
  ],

  principles: [
    {
      n: "01",
      title: "Vidya liest das Material wie ein Dozent",
      body: "Seite für Seite und Folie für Folie, mit der Reihenfolge und Gewichtung deines Dozenten, statt deine Vorlesung zu einer Zusammenfassung ihrer selbst umzubauen.",
    },
    {
      n: "02",
      title: "Es schreibt auf, was gemeint war, nicht nur, was dastand",
      body: "Vorlesungsnotizen lassen die Schritte aus, die laut gesagt wurden — und die, die nur vorausgesetzt waren. Vidya ergänzt sie und kennzeichnet die Ergänzung, damit du siehst, welcher Teil von der Folie kam und welcher aus der Lücke.",
    },
    {
      n: "03",
      title: "Es beginnt bei dem, was du schon weißt",
      body: "Vidya fragt, bevor es erklärt, und fragt unterwegs weiter. Antwortest du sicher, wird ein Konzept nicht mehr erklärt; klappst du einen Schritt auf, dem du nicht folgen konntest, geht die Erklärung weiter nach unten, ohne dass du deine Stelle im Material verlierst.",
    },
    {
      n: "04",
      /* "Protokoll" is minutes of a meeting. What the reader is being promised
         they will not get back is a chat log. */
      title: "Es hinterlässt eine Struktur, keinen Chatverlauf",
      body: "Wenn du eine Woche später zurückkommst, landest du bei einem Schritt in einer Karte, nicht bei Nachricht vierhundert in einem Chatverlauf. Was du verstanden hast, bleibt markiert. Was du übersprungen hast, liegt noch da, wo du es gelassen hast.",
    },
  ],

  materialOptional: "Material optional — ein Themenname genügt",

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
    lede: "Jedes Konzept setzt ein Fundament voraus, und ein Teil davon steht nirgends in deinem Material. Vidya findet diese verborgenen Fundamente und geht so tief, wie es nötig ist, um jedes Konzept zu erklären.",
    notes: [
      {
        title: "Nach unten, nicht im Kreis",
        body: "Ein Chat formuliert dieselbe Antwort immer wieder neu, bis du sie verstehst. Vidya geht stattdessen eine Ebene tiefer — eine andere Erklärung, ein Stockwerk darunter, jedes Mal, wenn du nachdrückst.",
      },
      {
        title: "Dein Fundament, nicht irgendeins",
        body: "Vidya merkt sich, was du nachweislich kannst, und fängt das nächste Thema dort an. Das zweite Thema, das du mitbringst, braucht weniger Erklärung als das erste.",
      },
      {
        title: "Nachvollziehbar, in beide Richtungen",
        body: "Jede eingeschobene Ebene ist als Ergänzung gekennzeichnet. Alles, was aus deinem Material stammt, bleibt mit der Seite verknüpft, von der es kam.",
      },
    ],
  },

  audiences: [
    {
      /* Tag and title used to be "Für ein Studium" and "Studium" — the same
         word twice, one above the other, in the same cell. */
      tag: "Im Studium",
      title: "Studienstoff",
      body: "Eine verpasste Vorlesung, ein Übungsblatt, bei dem du nicht anfangen kannst, eine Prüfung in drei Wochen. Vidya arbeitet mit demselben Material wie deine Vorlesung.",
      detail:
        "Lade die Folien der Woche und die Aufnahme hoch. Du bekommst die Vorlesung so, wie sie gehalten wurde — mit der gesprochenen Hälfte zurückgeschrieben und der vorausgesetzten darunter erklärt.",
    },
    {
      tag: "Ohne Lehrplan",
      title: "Alles, was du lernen willst",
      // your wording
      body: "Nenne ein Thema, ohne Lehrplan. Vidya findet die Quellen, legt die Reihenfolge fest und erklärt es dir Schritt für Schritt, statt dir ein Suchergebnis zurückzugeben. Von den Grundlagen bis zu deinem Thema.",
      detail:
        "„Osmanische Finanzpolitik.“ „Wie ein Compiler funktioniert.“ „Vom Blatt spielen.“ Kein Material nötig — Vidya stellt die Lektüre zusammen, bringt sie in eine Reihenfolge und beginnt bei deinem Fundament.",
    },
    {
      tag: "Im Beruf",
      title: "Was dir in die Hand gedrückt wurde",
      body: "Eine Codebasis, eine Spezifikation, eine Verordnung, ein Feld, in das du gerade gewechselt bist. Von Grund auf bleibt von Grund auf, egal welches Dokument es ist.",
      detail:
        "Eine 400-seitige Norm hat dasselbe Problem wie eine Vorlesung: Sie ist für jemanden geschrieben, der die anderen 400 Seiten schon gelesen hat. Vidya findet diesen vorausgesetzten Leser und bringt dich auf dessen Stand.",
    },
  ],

  faqs: [
    {
      q: "Was gebe ich Vidya?",
      /* "eine Arbeit" is a term paper you hand in. The English means a
         published paper, which German academia calls a Paper. */
      a: "Was auch immer du hast: Vorlesungsfolien, einen Scan handschriftlicher Notizen, eine Aufnahme, ein Lehrbuchkapitel, ein Paper, ein Repository. Wenn du nichts außer einem Thema hast, nenn einfach das Thema — Vidya stellt die Quellen selbst zusammen.",
    },
    {
      q: "Worin unterscheidet sich das davon, die Vorlesung in einen Chat zu kopieren?",
      a: "Ein Chat beantwortet die Frage, die du stellen konntest. Vidya ermittelt, was vermittelt werden muss und in welcher Reihenfolge, fragt dich, wo du schon stehst, und erklärt dann alles davon — auch die Grundlagen, nach denen zu fragen du gar nicht gewusst hättest. Die Fragen kommen von Vidya, nicht von dir.",
    },
    {
      q: "Was heißt „von Grund auf“ in der Praxis?",
      a: "Jeder Schritt einer Erklärung lässt sich eine Ebene weiter aufklappen, und es geht so lange hinunter, bis es bei etwas ankommt, das du schon hast. Der Startpunkt der Vorlesung gilt als Mitte der Geschichte, nicht als Anfang.",
    },
    {
      q: "Weiß Vidya, was ich schon verstehe?",
      a: "Vidya findet es heraus, indem es fragt. Ein paar Fragen verorten dich, bevor irgendetwas erklärt wird, und unterwegs wird weiter geprüft — ein Konzept, das du schon beherrschst, wird also nicht mehr erklärt. Das nächste Thema beginnt auf diesem Niveau statt bei null.",
    },
    {
      q: "Erfindet Vidya Dinge, die mein Dozent nicht gesagt hat?",
      a: "Vidya ergänzt die Zwischenschritte, die eine Vorlesung implizit lässt, und kennzeichnet sie als Ergänzung, statt sie unter die Folien zu mischen. Alles, was aus deinem Material stammt, bleibt bis zu der Seite nachvollziehbar, von der es kam.",
    },
    {
      q: "Wie lange dauert die Verarbeitung einer Vorlesung?",
      a: "Ein Foliensatz ist eine Sache von Minuten. Eine Stunde Audio dauert länger, weil das Transkript als Material gelesen und nicht überflogen wird. Du erfährst, an welchem Schritt es gerade ist, statt auf einen Balken zu sehen.",
    },
    {
      q: "Bleibt mein Material privat?",
      a: "Deine Uploads gehören dir. Sie werden benutzt, um dich zu unterrichten, und nicht, um gemeinsame Modelle zu trainieren. Du kannst ein Thema und sein Ausgangsmaterial zusammen und endgültig löschen.",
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
      audiencesEyebrow: "Nicht nur für Vorlesungen",
      seeAllThree: "Alle drei ansehen",
      /* "Wie es funktioniert, vollständig" was the English comma construction
         carried over; German puts it in a noun. */
      howItWorksInFull: "Der ganze Ablauf",
    },
    howItWorks: {
      metaDescription:
        "Vier Stufen: Dein Material geht rein, jedes Konzept und das Fundament darunter werden aufgelistet, Fragen verorten dein Vorwissen, und jedes Konzept wird in Schritten erklärt, die sich öffnen.",
      eyebrow: "Wie es funktioniert",
      /* "hergibst" means surrendering something. You are handing material over,
         not giving it up. */
      titleLines: ["Von dem, was du mitbringst,", "zu dem, was du verstehst."],
      /* The old lede used "abgeglichen" twice in one sentence. */
      lede: "Vier Stufen. Unterwegs wird nichts Neues erfunden: Das Material wird gelesen, gegen alles geprüft, was es stillschweigend voraussetzt, mit deinem Vorwissen abgeglichen und dir dann Schritt für Schritt zurückerklärt.",
      stagesSection: "Die vier Stufen",
      principlesEyebrow: "Was es tut und was nicht",
    },
    groundUp: {
      metaTitle: "Von Grund auf",
      metaDescription:
        "Jedes Konzept hat ein Fundament — und einen Teil davon nennt dein Material nie. Vidya findet es und erklärt von dort aus nach oben.",
      modelSection: "Das Tiefenmodell",
    },
    forAnyone: {
      metaTitle: "Für alle",
      metaDescription:
        "Studium, ein Thema ohne Lehrplan oder ein Dokument, das dir im Beruf in die Hand gedrückt wurde — von Grund auf bleibt von Grund auf.",
      eyebrow: "Nicht nur für Vorlesungen",
      /* "Behandlung" is what a doctor or a court gives you. */
      title: "Drei Arten von Material. Ein Weg.",
      lede: "Für Vidya spielt es keine Rolle, in welcher Form das Material ankommt. Folien, ein blanker Themenname oder vierhundert Seiten Spezifikation gehen alle durch dasselbe Tor und kommen der Reihe nach erklärt zurück, Schritt für Schritt.",
      modelSection: "Material rein, Erklärungen raus",
      listEyebrow: "Wo Leute anfangen",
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
      title: "Ein Satz Material, vier Anordnungen",
      pickHint: "Stufe wählen",
    },
    strata: {
      title: "Der Stapel, vom Konzept hinunter bis zu deinem Fundament",
      interactiveTitle: "Ebene für Ebene aufklappen",
      touchedHint: "Ebene aufklappen oder Schicht anklicken",
      deeper: "Eine Ebene tiefer",
      collapse: "Auf das Konzept zuklappen",
      atFloor: "Fundament erreicht",
      /** {n} and {of} are replaced with numbers — keep both placeholders. */
      depthOf: "Ebene {n} von {of}",
    },
    converge: {
      title: "Was du auch mitbringst — der Weg ist derselbe",
      sources: ["Folien & Notizen", "Ein Themenname", "Spezifikation oder Code"],
      gate: "Vidya",
      output: "Der Reihe nach erklärt",
    },
  },
};

export default de;
