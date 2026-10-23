import type { Content } from "./en";

/**
 * Dutch.
 *
 * Same two decisions as the German file, and worth the same review:
 *
 * · It uses **je**, not u. Consistent with the German choice and with the
 *   directness of the English. For a student audience u would read as a bank
 *   letter.
 *
 * · "From the ground up" has no single Dutch idiom that keeps both the
 *   building metaphor and the everyday register. "Vanaf de basis" is the
 *   natural phrase and is what is used throughout; "van de grond af aan"
 *   is closer to the literal image but reads heavier. If the brand line
 *   matters more than the flow, that is the one to swap.
 *
 * The product itself is in English for now, so its buttons are described
 * here rather than named ("vraag om uitleg", not „Explain”), and the three
 * session titles are translated. When the product gets Dutch labels, use the
 * same words here.
 */
const nl: Content = {
  site: {
    name: "Vidya.",
    tagline: "Leer alles vanaf de basis.",
    descriptor: "Een platform om kennis op te bouwen.",
    summary:
      "Vidya leest de colleges van je vak, zoekt uit waar elk college op voortbouwt, controleert wat je al weet, en legt het dia voor dia uit — met de dia voor je neus.",
    ctaLabel: "Op de wachtlijst",
    url: "https://vidya.study",
  },

  nav: [
    { href: "/how-it-works", label: "Hoe het werkt" },
    { href: "/ground-up", label: "Vanaf de basis" },
    { href: "/for-anyone", label: "Leervormen" },
    { href: "/questions", label: "Vragen" },
  ],

  home: {
    hero: {
      line: "Leer alles",
      // One chunk: "vanaf de basis." holds a single line at every width.
      lineAccentParts: ["vanaf de basis."],
      lede: "Zet de colleges van je vak in één map en open het college waar je nu bent. Vidya leest de hele map, zoekt uit waar dat college op voortbouwt, controleert of je dat al hebt, en legt het dan dia voor dia uit — met de dia voor je neus, in jouw tempo.",
      note: "Geen prompt nodig — kies de dia's en begin",
      secondaryCta: "Zo legt het uit",
    },
    stats: [
      { figure: "2 uur", label: "College dat je miste" },
      { figure: "4 uur+", label: "Het terughalen uit de aantekeningen" },
      { figure: "0", label: "Prompts die je moet schrijven", accent: true },
      { figure: "0", label: "Basiskennis waar je om moet vragen", accent: true },
    ],
    statsEyebrow: "Het probleem",
    statsTitle: "Twee uur missen kost je er vier om terug te halen.",
    statsNote:
      "Die vier is mijn eigen cijfer. Collegeaantekeningen bevatten wat op de dia stond en niets van wat eromheen werd gezegd — bijwerken is dus geen herlezen. Het is de ontbrekende helft opnieuw opbouwen, en daarna jagen op elke basis die de aantekeningen veronderstelden.",
    comparison: {
      eyebrow: "En hoe de meesten het proberen op te lossen",
      lede: "Dus plak je het in een chat. Dat houdt stand tot het eerste dat je niet volgt — dan schrijf je prompts in plaats van te leren, één basisbegrip tegelijk.",
      left: {
        title: "Een college in een chatvenster plakken",
        points: [
          "Je krijgt antwoord op de vraag die je wist te stellen.",
          "Elke ontbrekende voorkennis wordt de volgende prompt.",
          "De helft van de moeite gaat zitten in jezelf duidelijk maken.",
          "Het gesprek scrollt weg en de structuur is verdwenen.",
        ],
      },
      right: {
        title: "Het aan Vidya geven",
        points: [
          "Het hele college is gepland voordat je een woord leest.",
          "Waar het op voortbouwt wordt eerst gecontroleerd, ongevraagd.",
          "De tutor ziet je dia al — je hoeft jezelf nooit uit te leggen.",
          "Elk antwoord hangt aan zijn dia. Je keert terug naar een stap, niet naar een gesprek.",
        ],
      },
    },
    workstation: {
      eyebrow: "De werkplek",
      title: "Aan de ene kant je dia. Aan de andere je tutor.",
      lede: "Elke sessie opent op hetzelfde gesplitste scherm: links het materiaal, rechts de chat. De tutor weet altijd op welke pagina je bent, dus je hoeft die nooit te beschrijven.",
      points: [
        {
          n: "01",
          title: "De dia blijft voor je",
          body: "Pdf's en PowerPoint-presentaties openen pagina voor pagina, met de pagina's ervoor en erna in beeld en een balk om door te bladeren. Elke pagina is één miniatuur verderop.",
        },
        {
          n: "02",
          title: "Elke vraag neemt zijn pagina mee",
          body: "De pagina op je scherm gaat mee met wat je vraagt, en elk antwoord is gemarkeerd met de dia waar het over gaat. De weergave bladert erheen terwijl de tutor praat, en de markering brengt je er later weer terug.",
        },
        {
          n: "03",
          title: "Eerst lezen, dan kiezen",
          body: "Lees de dia zelf. Duidelijk? Door naar de volgende, zonder tutor. Niet duidelijk? Vraag om uitleg — die komt in korte berichten, één voor één, zo snel als jij doorklikt.",
        },
        {
          n: "04",
          title: "Een tweede chat voor zijpaden",
          body: "Naast de chat van de les staat er een voor notities, met een eigen geschiedenis: een definitie, een samenvatting, nog een voorbeeld, zonder dat de les uit koers raakt.",
        },
      ],
    },
    strata: {
      eyebrow: "Het kernidee",
      title: "College niet begrepen? Vidya begint helemaal onderaan.",
      lede: "Voordat de les begint, zoekt Vidya uit waar het college op rust — in je eerdere colleges, of waar het meestal geleerd wordt — en controleert of je dat hebt. Draai het model om de lagen onder één begrip te zien.",
    },
  },

  pipeline: [
    {
      n: "01",
      tag: "Erin",
      title: "Je vakmap",
      blurb:
        "De dia's van deze week, de colleges ervoor, opgavenbladen en je eigen aantekeningen.",
      long: "Maak een map voor het vak en zet er alles in: collegedia's en pdf's, opgavenbladen, je eigen aantekeningen. Vidya leest elke pdf en elke PowerPoint-presentatie pagina voor pagina en dia voor dia — de tekst, en een afbeelding van elke pagina die de tekst alleen niet draagt, zodat een diagram, een tabel of een gescande pagina niet verloren gaat. Elk bestand wordt één keer gelezen en bewaard.",
    },
    {
      n: "02",
      tag: "Plan",
      title: "De route, en waar die op rust",
      blurb:
        "De rode draad door de dia's, en alles wat het college stilzwijgend veronderstelt.",
      long: "Voordat er iets wordt uitgelegd, plant Vidya de les. Het zoekt de rode draad door de dia's — waar het college naartoe wil en waarom elke dia er staat — en wat het college verwacht dat je al hebt. Die basis zoekt het in de rest van je vakmap, zodat een eerder college de plek wordt waar een gat gevuld wordt. Dia's die één animatie zijn, geëxporteerd als meerdere, worden herkend en als één uitgelegd. Terwijl het plant, zie je waar het mee bezig is.",
    },
    {
      n: "03",
      tag: "Toets",
      title: "Waar je al staat",
      blurb:
        "Open vragen over waar het college op voortbouwt, in je eigen woorden.",
      long: "Dan vraagt Vidya. Eén open vraag voor alles waar het college op leunt — geen meerkeuze, je eigen woorden. Bij elk antwoord krijg je feedback: wat klopte, wat je moet verbeteren of aanvullen, met de eerdere dia waar het werd uitgelegd ernaast, of waar het meestal geleerd wordt als je map het niet heeft. Waar je onzeker was, gaat de tutor er later zorgvuldiger mee om.",
    },
    {
      n: "04",
      tag: "Uitleg",
      title: "Dia voor dia, eerst zelf lezen",
      blurb:
        "Je leest elke dia eerst, en vraagt dan om uitleg of gaat verder.",
      long: "Aan de ene kant de dia, aan de andere de tutor. Je leest elke dia zelf: is hij duidelijk, dan ga je verder; is hij dat niet, dan vraag je om uitleg. Die uitleg kiest een andere invalshoek dan de dia, wijst onderweg naar de onderdelen ervan, en komt in korte berichten die je één voor één opent. Vraag op elk moment wat je wilt — blijkt uit je vraag dat het gat op een eerdere dia zit, dan gaat het eerst daarheen terug. Op de laatste dia vertelt het het hele college opnieuw als één verhaal.",
    },
  ],

  principles: [
    {
      n: "01",
      title: "Het leest het materiaal zoals een docent dat zou doen",
      body: "Pagina voor pagina en dia voor dia, afbeeldingen inbegrepen, met de volgorde en de nadruk van jouw docent. De les volgt je dia's, in plaats van ze te vervangen door een samenvatting van zichzelf.",
    },
    {
      n: "02",
      title: "Het legt de dia uit, het leest hem niet voor",
      body: "Als je om uitleg vraagt, heb je de dia al gelezen — de eigen formulering werkte dus niet. Vidya kiest een andere invalshoek, met een voorbeeld, een vergelijking of een uitgewerkte som, en wijst onderweg naar de onderdelen van de dia, zodat uitleg en dia elkaar vinden.",
    },
    {
      n: "03",
      title: "Het begint bij wat je al weet",
      body: "Het controleert waar het college op voortbouwt voordat het uitlegt, en daarna bepaal jij het tempo: een dia die je volgt, sla je over zonder tutor. Vraag je naar een dia die je niet volgt en zit het echte gat eerder, dan gaat het eerst terug naar die dia.",
    },
    {
      n: "04",
      title: "Het laat een structuur achter, geen transcript",
      body: "Elk antwoord is gemarkeerd met de dia waar het over gaat, en de les onthoudt bij welke stap van de route je bent. Kom je een week later terug, dan land je op een plek in het college, niet bij bericht vierhonderd in een gesprek.",
    },
  ],

  materialOptional: "Dit college, en de colleges ervoor",

  depthLevels: [
    {
      level: 0,
      name: "Het begrip waarvoor je kwam",
      body: "Waar het college begint, en waar elk ander hulpmiddel begint uit te leggen. Vidya behandelt het als het midden van het verhaal.",
      example: "„Backpropagation past de gewichten aan.”",
    },
    {
      level: 1,
      name: "Wat de dia's veronderstelden",
      body: "De laag die het materiaal nooit noemt omdat de docent hem heeft zonder het te merken. Hier vallen de meesten af.",
      example: "De kettingregel. Een verliesoppervlak. Een gradiënt.",
    },
    {
      level: 2,
      name: "Wat de dia's oversloegen",
      body: "De stap die hardop werd gezegd en nooit werd opgeschreven, of werd overgeslagen omdat hij voor degene vooraan vanzelfsprekend was.",
      example: "Waarom een afgeleide überhaupt ergens heen wijst.",
    },
    {
      level: 3,
      name: "Bredere concepten",
      body: "De grotere ideeën waar het hele onderwerp in zit. Zitten die eenmaal, dan houdt het specifieke daarboven op willekeurig te lijken.",
      example: "Optimalisatie. Veranderingssnelheid. Fout als meetbare grootheid.",
    },
    {
      level: 4,
      name: "Kernbasis",
      body: "Iets dat je al hebt. Hier begint de uitleg, en van hieruit bouwt hij terug omhoog naar waar je naar vroeg.",
      example: "„Steilere helling, sneller rol je.”",
    },
  ],

  groundUp: {
    eyebrow: "Vanaf de basis",
    title: "Elke uitleg heeft een bodem die je kunt bereiken.",
    lede: "Elk college staat op eerdere colleges, en op dingen die niemand opschreef. Vidya zoekt uit waar een college op voortbouwt, controleert vóór de les of je dat hebt, en gaat weer omlaag zodra een vraag laat zien dat het gat lager ligt dan de dia voor je.",
    notes: [
      {
        title: "Omlaag, niet in het rond",
        body: "Een chat herformuleert hetzelfde antwoord tot één formulering toevallig aankomt. Blijkt uit je vraag dat het gat bij een eerder idee zit, dan gaat Vidya terug naar de dia waar het werd uitgelegd, legt het vanaf daar uit en brengt je weer omhoog.",
      },
      {
        title: "Uit je eigen vak",
        body: "De basis die een college nodig heeft, zoekt Vidya eerst in je eerdere colleges, zodat een gat wordt gevuld vanaf de dia waar jouw vak het echt behandelde. Alleen als de map het niet heeft, zegt Vidya waar het meestal geleerd wordt.",
      },
      {
        title: "Terug te volgen tot de dia",
        body: "Elk deel van een uitleg is gemarkeerd met de dia waar het over gaat, en de weergave bladert erheen terwijl je leest. Je ziet altijd waar de tutor het over heeft, en kunt het naast je materiaal leggen.",
      },
    ],
  },

  audiences: [
    {
      tag: "Vidya leidt",
      title: "Leer me het college",
      body: "Vidya plant het college, controleert waar het op voortbouwt, en legt het dan dia voor dia uit als één samenhangend verhaal. Je leest elke dia eerst en vraagt om uitleg als hij niet duidelijk is.",
      detail:
        "Voor het college dat je miste, of het college waar je bij zat en dat je niet volgde. Op de laatste dia vertelt Vidya het hele college opnieuw als één verhaal, zodat je weggaat met de rode draad en niet alleen met de dia's.",
    },
    {
      tag: "Jij leidt",
      title: "Zelf doorwerken",
      body: "Lees het college op jouw manier, met de tutor naast de dia. Vraag het als je vastzit — het antwoord wijst je naar waar je materiaal het uitlegt, zodat je verder kunt lezen.",
      detail:
        "Om te herhalen, of voor een college dat je grotendeels volgt. De pagina waar je bent gaat mee met elke vraag, dus je hoeft nooit te beschrijven waar je naar kijkt.",
    },
    {
      tag: "Opgavenbladen",
      title: "Werkcollege",
      body: "Werk een opgavenblad door met een tutor die je de kleinste hint geeft die je verder helpt, niet het antwoord.",
      detail:
        "Eerst vraagt hij wat je al hebt geprobeerd. Een volledige uitwerking krijg je pas als je erom vraagt of na een hint nog steeds vastzit — en dan met elke stap uitgelegd, zodat je de volgende opgave zelf kunt.",
    },
  ],

  faqs: [
    {
      q: "Wat geef ik het?",
      a: "Een vakmap: collegedia's als pdf of PowerPoint, opgavenbladen en je eigen aantekeningen. Gescande of handgeschreven pagina's werken als pdf, omdat een pagina met afbeeldingen of zonder kopieerbare tekst als afbeelding wordt gelezen. Links kun je ook in de map zetten, maar Vidya kan ze nog niet openen, en opnames worden nog niet ondersteund.",
    },
    {
      q: "Kan ik ook iets leren waar geen vak achter zit?",
      a: "Nog niet. Op dit moment werkt Vidya vanuit een vakmap. Een onderwerp leren op niets dan zijn naam is in de maak, en wie op de wachtlijst staat hoort het als eerste.",
    },
    {
      q: "Wat is het verschil met het college in een chat plakken?",
      a: "Een chat beantwoordt de vraag die je wist te stellen. Vidya zoekt de route door het college uit en waar het op voortbouwt, vraagt jou waar je al staat, en legt het dan uit met de dia voor je neus — ook de basis waarvan je niet had geweten dat je ernaar moest vragen. De vragen komen van Vidya, niet van jou.",
    },
    {
      q: "Wat betekent „vanaf de basis” in de praktijk?",
      a: "Voordat een college wordt uitgelegd, zoekt Vidya uit waar het op voortbouwt, controleert of je dat hebt, en wijst je de eerdere dia waar je vak het behandelde. Tijdens de les brengt een vraag die een dieper gat laat zien je eerst terug naar die dia. Het startpunt van het college geldt als het midden van het verhaal, niet als het begin.",
    },
    {
      q: "Weet het wat ik al begrijp?",
      a: "Het komt erachter door te vragen. Voor een les beantwoord je open vragen over waar het college op voortbouwt, en waar je onzeker was gaat de tutor zorgvuldiger te werk. Daarna bepaal jij het tempo: een dia die je volgt, sla je over zonder tutor.",
    },
    {
      q: "Verzint het dingen die mijn docent niet heeft gezegd?",
      a: "Het legt uit in eigen woorden en met eigen voorbeelden — daarvoor vraag je om uitleg. Maar elk deel van een uitleg is gemarkeerd met de dia waar het over gaat, zodat je het altijd naast je materiaal kunt leggen, en je dia's worden nooit herschreven.",
    },
    {
      q: "Hoe lang duurt het voorbereiden van een college?",
      a: "Het lezen van de dia's duurt seconden, en elk bestand wordt maar één keer gelezen. Het plannen van een lang college — ruim honderd dia's met eerdere colleges in de map — duurt ongeveer vijf minuten. Ondertussen hoor je waar het mee bezig is, in plaats van naar een balk te kijken.",
    },
    {
      q: "Blijft mijn materiaal privé?",
      a: "Je bestanden zijn van jou: alleen jij kunt ze openen, en ze worden niet gebruikt om modellen te trainen. Om je les te geven stuurt Vidya de pagina's die je bestudeert naar Claude, het AI-model van Anthropic. Een uitleg die één student hielp, kan aangepast een ander helpen — maar je bestanden en je antwoorden blijven van jou. Verwijder je een vakmap, dan gaan de bestanden mee.",
    },
    {
      q: "Wat kost het?",
      a: "De prijs staat nog niet vast. Iedereen op de wachtlijst krijgt het eerste blok gratis en hoort de prijs voordat het begint, niet erna.",
    },
  ],

  waitlist: {
    lines: ["Eén keer leren,", "vanaf de basis."],
    note: "Neem een college mee dat je al had opgegeven. Dat is de eerlijke test.",
    noteJoined:
      "Je staat op de lijst. Neem het college mee dat je al had opgegeven — dat is de eerlijke test.",
    emailLabel: "E-mailadres",
    placeholder: "jij@universiteit.nl",
    firstNameLabel: "Voornaam",
    firstNamePlaceholder: "Voornaam",
    lastNameLabel: "Achternaam",
    lastNamePlaceholder: "Achternaam",
    error: "Dat is niet gelukt. Probeer het zo nog eens.",
    thanks: {
      title: "Bedankt voor je aanmelding.",
      body:
        "Een bevestiging is onderweg naar je inbox. Neem het college mee dat je al had opgegeven — dat is de eerlijke test.",
      close: "Sluiten",
    },
    email: {
      subject: "Welkom op de Vidya-wachtlijst",
      heading: "Hey {name}, welkom aan boord!",
      intro:
        "Fijn dat je je aanmeldt voor onze wachtlijst. Je krijgt exclusieve aanbiedingen en nieuws, zodat je meer te weten komt over waar we aan werken.",
      thanks:
        "Bedankt voor je interesse! Heb je vragen of feedback, beantwoord dan gewoon deze e-mail — we horen graag van je.",
      sentTo: "Deze e-mail is verzonden naar {email}.",
      why: "Je ontvangt deze e-mail omdat je je hebt aangemeld voor onze wachtlijst.",
    },
  },

  origin: {
    eyebrow: "Waarom dit bestaat",
    title: "Het begon met één college dat ik miste.",
    paragraphs: [
      "Ik miste één college van twee uur en ging ervan uit dat een avond genoeg zou zijn. Wat de tijd opslokte was niet het leren — het was uitzoeken wat de aantekeningen me níét vertelden. Elke dia leunde op iets dat in de zaal hardop was gezegd en nooit was opgeschreven.",
      "Dus deed ik wat iedereen doet en plakte het geheel in een chat. Dat helpt, en het is traag: je krijgt antwoord op de vraag die je wist te formuleren, en elk antwoord legt de volgende basis bloot waar je apart naar moet vragen.",
      "Wat ik wilde bestond niet — iets dat een college leest zoals de docent het heeft voorbereid, uitzoekt wat het stilzwijgend veronderstelt, en dat allemaal op volgorde uitlegt, zonder dat ik moet weten waar ik naar moet vragen. Dat is Vidya.",
    ],
  },

  ui: {
    skipToContent: "Naar de inhoud",
    menuOpen: "Menu",
    menuClose: "Sluiten",
    navPrimary: "Hoofdnavigatie",
    navFooter: "Voettekst",
    logoHome: "Vidya — startpagina",
    withoutVidya: "Zonder Vidya",
    withVidya: "Met Vidya",
    joined: "Je staat op de lijst",
    languageLabel: "Taal",
    logIn: "Inloggen",
  },

  pages: {
    home: {
      statsSection: "Wat bijwerken kost",
      workstationSection: "De werkplek",
      audiencesEyebrow: "Drie manieren van leren",
      seeAllThree: "Bekijk alle drie",
      howItWorksInFull: "Hoe het werkt, volledig",
    },
    howItWorks: {
      metaDescription:
        "Vier stappen: je vakmap wordt gelezen, het college wordt gepland samen met alles waar het op voortbouwt, open vragen toetsen wat je al weet, en het wordt dia voor dia uitgelegd met de dia voor je neus.",
      eyebrow: "Hoe het werkt",
      titleLines: ["Van wat je aanlevert", "naar wat je begrijpt."],
      lede: "Vier stappen, van een map vol dia's naar een college dat je zelf zou kunnen uitleggen: gelezen, gepland, getoetst aan wat je al weet, en dia voor dia uitgelegd, in jouw tempo.",
      stagesSection: "De vier stappen",
      principlesEyebrow: "Wat het wel en niet doet",
    },
    groundUp: {
      metaTitle: "Vanaf de basis",
      metaDescription:
        "Elk college staat op eerdere colleges. Vidya zoekt uit waar het op voortbouwt, controleert of je dat hebt, en gaat weer omlaag als het gat lager ligt dan de dia.",
      modelSection: "Het dieptemodel",
    },
    forAnyone: {
      metaTitle: "Leervormen",
      metaDescription:
        "Laat Vidya het college uitleggen als één verhaal, werk het zelf door met een tutor naast de dia, of werk een opgavenblad af met hints vóór antwoorden.",
      eyebrow: "Drie manieren van leren",
      title: "Eén vakmap. Drie routes erdoorheen.",
      lede: "Elke sessie begint bij de dia's in je vakmap. Wat verschilt is wie leidt: Vidya legt het college uit als één verhaal, jij leest zelf met een tutor naast je, of jullie werken een opgavenblad door — hints vóór antwoorden.",
      modelSection: "Vakmap erin, uitgelegd naast de dia",
      listEyebrow: "Je kiest als je een sessie start",
    },
    questions: {
      metaTitle: "Vragen",
      metaDescription:
        "Wat je Vidya geeft, waarin het verschilt van een chatvenster, wat er met je materiaal gebeurt en wat het gaat kosten.",
      eyebrow: "Vragen",
      title: "Die het waard zijn beantwoord te worden voordat je je aanmeldt.",
      lede: "Staat die van jou er niet bij, dan staat hij er zodra je hem stelt. Iedereen op de wachtlijst krijgt antwoord van een mens.",
      listSection: "Veelgestelde vragen",
    },
    notFound: {
      eyebrow: "404",
      title: "Hier is niets — één basis die we niet hebben gelegd.",
      body: "De pagina die je zocht bestaat niet. Die wel bestaan staan hieronder.",
      home: "Terug naar het begin",
    },
  },

  viz: {
    dragHint: "Sleep om te draaien",
    playingHint: "Loopt",
    graph: {
      title: "Elk begrip in het college, en wat het draagt",
      hint: "Houd de aanwijzer op een laag",
      tiers: [
        "Het begrip waarvoor je kwam",
        "Wat de dia's veronderstelden",
        "Wat de dia's oversloegen",
        "Bredere concepten",
        "Kernbasis",
      ],
    },
    lattice: {
      title: "Eén college, vier stappen",
      pickHint: "Kies een stap",
    },
    strata: {
      title: "De stapel, van het begrip omlaag tot jouw bodem",
      interactiveTitle: "Kijk onder een begrip, niveau voor niveau",
      touchedHint: "Ga een niveau omlaag, of klik een laag aan",
      deeper: "Toon het niveau eronder",
      collapse: "Terug naar het begrip",
      atFloor: "Basis bereikt",
      depthOf: "Niveau {n} van {of}",
    },
    converge: {
      title: "Alles in de vakmap, op dezelfde manier gelezen",
      sources: ["Collegedia's", "Opgavenbladen", "Je aantekeningen"],
      gate: "Vidya",
      output: "Uitgelegd naast de dia",
    },
  },
};

export default nl;
