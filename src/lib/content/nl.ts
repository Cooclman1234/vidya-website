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
 */
const nl: Content = {
  site: {
    name: "Vidya.",
    tagline: "Leer alles vanaf de basis.",
    descriptor: "Een platform om kennis op te bouwen.",
    summary:
      "Vidya brengt elk begrip in je college in kaart, zet ze op volgorde zodat niets vóór zijn basis komt, en legt ze stuk voor stuk uit in stappen die je verder kunt openklappen.",
    ctaLabel: "Op de wachtlijst",
    url: "https://vidya.study",
  },

  nav: [
    { href: "/how-it-works", label: "Hoe het werkt" },
    { href: "/ground-up", label: "Vanaf de basis" },
    { href: "/for-anyone", label: "Voor iedereen" },
    { href: "/questions", label: "Vragen" },
  ],

  home: {
    hero: {
      line: "Leer alles",
      // One chunk: "vanaf de basis." holds a single line at every width.
      lineAccentParts: ["vanaf de basis."],
      lede: "Geef het een college, een hoofdstuk, een paper — of gewoon de naam van iets dat je wilt begrijpen. Vidya zoekt uit welke begrippen erbij horen en waar elk daarvan op rust, en legt ze dan op volgorde uit: beginnend bij wat je al weet, en met een controle of het zit voordat het verdergaat.",
      note: "Eén prompt om te beginnen — geen basis om naar te vragen",
      secondaryCta: "Zo legt het uit",
    },
    stats: [
      { figure: "2 uur", label: "College dat je miste" },
      { figure: "4 uur+", label: "Het terughalen uit de aantekeningen" },
      { figure: "1", label: "Prompt die je moet schrijven", accent: true },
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
          "Het hele college is in kaart voordat je een woord leest.",
          "De basis komt eerst, ongevraagd.",
          "Het vraagt waar je staat — je hoeft jezelf nooit uit te leggen.",
          "De structuur blijft staan. Je keert terug naar een stap, niet naar een gesprek.",
        ],
      },
    },
    strata: {
      eyebrow: "Het kernidee",
      title: "College niet begrepen? Vidya begint helemaal onderaan.",
      lede: "Een begrip wordt pas uitgelegd als alles eronder houdt. Draai het model, klap een laag open en zie de uitleg naar beneden gaan in plaats van opzij.",
    },
  },

  pipeline: [
    {
      n: "01",
      tag: "Erin",
      title: "Jouw materiaal",
      blurb:
        "Dia's, aantekeningen, een opname, een hoofdstuk — of gewoon de naam van een onderwerp.",
      long: "Geef maar wat je werkelijk hebt. Een om 2 uur 's nachts geëxporteerde diaset, een foto van andermans handschrift, een uur audio, een pdf-hoofdstuk, een repository. Vidya leest het pagina voor pagina en dia voor dia, zoals een docent het zou voorbereiden — en houdt de volgorde en de nadruk van jouw vak aan in plaats van er een samenvatting van zichzelf van te maken.",
    },
    {
      n: "02",
      tag: "Kaart",
      title: "Elk begrip, op een rij",
      blurb:
        "Een lijst van wat het materiaal leert, en van wat het stilzwijgend veronderstelt.",
      long: "Intern worden twee lijsten opgebouwd. Op de eerste staat elk begrip dat het materiaal wil overbrengen. Op de tweede staat elke basis waar die begrippen op rusten — de notatie, het eerdere college, het resultaat dat in één zin werd afgedaan. Tussen die twee blijft niets waarvan het onderwerp afhangt buiten beeld. Er wordt nog niets uitgelegd: dit is de opname vooraf, niet de bouw.",
    },
    {
      n: "03",
      tag: "Plaatsen",
      title: "Waar je al staat",
      blurb:
        "Het stelt je eerst vragen en ordent daarna alles rond jouw antwoorden.",
      long: "Voordat er iets wordt uitgelegd, vraagt Vidya. Een korte reeks vragen over het onderwerp — en wat je ermee doet — laat zien waar jouw begrip werkelijk ophoudt, in plaats van dat er een startpunt voor je wordt aangenomen. Pas daarna worden de begrippen gesorteerd, zodat geen enkele vóór datgene komt waar hij op rust en alles wat je aantoonbaar al kunt uit het pad valt.",
    },
    {
      n: "04",
      tag: "Uitleg",
      title: "Stappen die opengaan",
      blurb:
        "Elke stap gaat op verzoek een niveau dieper, zo ver omlaag als je nodig hebt.",
      long: "Nu wordt er uitgelegd — en blijft het vragen. Elke stap kun je een niveau verder openklappen en dat gaat door tot het uitkomt bij iets dat je al hebt; en om de zoveel tijd wordt gecontroleerd of een stap zat voordat erop wordt voortgebouwd. Je blijft nooit hangen in doorvragen en krijgt nooit een muur van tekst — de diepte is er als je erop drukt, en weggeklapt als je dat niet doet.",
    },
  ],

  principles: [
    {
      n: "01",
      title: "Het leest het materiaal zoals een docent dat zou doen",
      body: "Pagina voor pagina en dia voor dia, met de volgorde en de nadruk van jouw docent, in plaats van je vak tot een samenvatting van zichzelf om te bouwen.",
    },
    {
      n: "02",
      title: "Het schrijft op wat bedoeld werd, niet alleen wat er stond",
      body: "Collegeaantekeningen slaan de stappen over die hardop werden gezegd, en die alleen werden verondersteld. Vidya vult ze aan en markeert ze, zodat je ziet welk deel van de dia kwam en welk deel uit het gat.",
    },
    {
      n: "03",
      title: "Het begint bij wat je al weet",
      body: "Het vraagt voordat het uitlegt, en blijft vragen onderweg. Antwoord je goed, dan wordt een begrip niet meer uitgelegd; klap je een stap open die je niet volgde, dan gaat de uitleg verder omlaag, zonder dat je je plek in het materiaal kwijtraakt.",
    },
    {
      n: "04",
      title: "Het laat een structuur achter, geen transcript",
      body: "Kom je een week later terug, dan land je bij een stap in een kaart, niet bij bericht vierhonderd in een gesprek. Wat je begreep blijft gemarkeerd. Wat je oversloeg ligt nog waar je het liet.",
    },
  ],

  materialOptional: "Materiaal optioneel — een onderwerpnaam is genoeg",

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
    lede: "Waar het materiaal een basis veronderstelt, schuift Vidya die ertussen. Waar je hem al hebt, slaat Vidya hem over. Daal het model niveau voor niveau af en zie een uitleg oplossen in iets dat je al begrijpt.",
    notes: [
      {
        title: "Omlaag, niet in het rond",
        body: "Een chat herformuleert op dezelfde hoogte tot een formulering toevallig aankomt. Vidya gaat in plaats daarvan een niveau lager — een andere uitleg, een verdieping omlaag, elke keer dat je doordrukt.",
      },
      {
        title: "Jouw bodem, niet een algemene",
        body: "Vidya onthoudt wat je aantoonbaar kunt en begint het volgende onderwerp daar. Het tweede onderwerp dat je meebrengt kost minder uitleg dan het eerste.",
      },
      {
        title: "Terug te volgen, beide kanten op",
        body: "Elke ingevoegde laag is gemarkeerd als toevoeging. Alles wat uit jouw materiaal komt blijft gekoppeld aan de pagina waar het vandaan kwam.",
      },
    ],
  },

  audiences: [
    {
      tag: "Voor een vak",
      title: "Studie",
      body: "Een college dat je miste, een opgavenblad waar je niet aan begint, een tentamen over drie weken. Vidya werkt met hetzelfde materiaal als je vak.",
      detail:
        "Upload de dia's van de week en de opname. Je krijgt het college zoals het gegeven werd, met de gesproken helft teruggeschreven en de veronderstelde helft eronder uitgelegd.",
    },
    {
      tag: "Zonder programma",
      title: "Alles wat je wilt leren",
      body: "Noem een onderwerp zonder studieprogramma eraan. Vidya vindt de bronnen, bepaalt de volgorde en legt het je stap voor stap uit in plaats van een zoekresultaat terug te geven.",
      detail:
        "„Ottomaans belastingbeleid.” „Hoe een compiler werkt.” „Van blad spelen.” Geen materiaal nodig — Vidya stelt de leesstof samen, zet die op volgorde en begint bij jouw bodem.",
    },
    {
      tag: "Op het werk",
      title: "Werk dat je kreeg toegeschoven",
      body: "Een codebase, een specificatie, een verordening, een vakgebied waar je net in bent gestapt. Vanaf de basis blijft vanaf de basis, wat het document ook is.",
      detail:
        "Een norm van 400 pagina's heeft hetzelfde probleem als een college: hij is geschreven voor iemand die de andere 400 pagina's al heeft gelezen. Vidya vindt die veronderstelde lezer en bouwt jou naar hem toe.",
    },
  ],

  faqs: [
    {
      q: "Wat geef ik het?",
      a: "Wat je maar hebt: collegedia's, een scan van handgeschreven aantekeningen, een opname, een hoofdstuk uit een boek, een paper, een repository. Heb je niets dan een onderwerp, geef dan het onderwerp — Vidya stelt de bronnen zelf samen.",
    },
    {
      q: "Wat is het verschil met het college in een chat plakken?",
      a: "Een chat beantwoordt de vraag die je wist te stellen. Vidya zoekt uit wat er uitgelegd moet worden en in welke volgorde, vraagt jou waar je al staat, en legt dan alles uit — ook de basis waarvan je niet had geweten dat je ernaar moest vragen. De vragen komen van hem, niet van jou.",
    },
    {
      q: "Wat betekent „vanaf de basis” in de praktijk?",
      a: "Elke stap van een uitleg kun je een niveau verder openklappen, en dat gaat door tot het uitkomt bij iets dat je al hebt. Het startpunt van het college geldt als het midden van het verhaal, niet als het begin.",
    },
    {
      q: "Weet het wat ik al begrijp?",
      a: "Het komt erachter door te vragen. Een korte reeks vragen plaatst je voordat er iets wordt uitgelegd, en onderweg blijft het controleren — een begrip dat je al aankunt wordt dus niet meer uitgelegd. Het volgende onderwerp begint op dat niveau in plaats van bij nul.",
    },
    {
      q: "Verzint het dingen die mijn docent niet heeft gezegd?",
      a: "Het vult de tussenstappen aan die een college impliciet laat, en markeert ze als toevoeging in plaats van ze door de dia's te mengen. Alles wat uit jouw materiaal komt blijft te herleiden tot de pagina waar het vandaan kwam.",
    },
    {
      q: "Hoe lang duurt het verwerken van een college?",
      a: "Een diaset is een kwestie van minuten. Een uur audio duurt langer, omdat het transcript als materiaal wordt gelezen en niet doorgebladerd. Je hoort bij welke stap het is, in plaats van naar een balk te kijken.",
    },
    {
      q: "Blijft mijn materiaal privé?",
      a: "Je uploads zijn van jou. Ze worden gebruikt om jou uitleg te geven en niet om gedeelde modellen te trainen. Je kunt een onderwerp en het bronmateriaal samen en definitief verwijderen.",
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
      audiencesEyebrow: "Niet alleen voor colleges",
      seeAllThree: "Bekijk alle drie",
      howItWorksInFull: "Hoe het werkt, volledig",
    },
    howItWorks: {
      metaDescription:
        "Vier stappen: je materiaal gaat erin, elk begrip en de basis eronder worden op een rij gezet, vragen bepalen wat je al weet, en elk begrip wordt uitgelegd in stappen die opengaan.",
      eyebrow: "Hoe het werkt",
      titleLines: ["Van wat je aanlevert", "naar wat je begrijpt."],
      lede: "Vier stappen. Onderweg wordt niets nieuws verzonnen: het materiaal wordt gelezen, afgezet tegen alles wat het stilzwijgend veronderstelt, naast jouw voorkennis gelegd, en je daarna stap voor stap teruggegeven als uitleg.",
      stagesSection: "De vier stappen",
      principlesEyebrow: "Wat het wel en niet doet",
    },
    groundUp: {
      metaTitle: "Vanaf de basis",
      metaDescription:
        "Elke uitleg heeft een bodem die je kunt bereiken. Klap een stap open en het gaat een niveau omlaag, niet een herformulering opzij.",
      modelSection: "Het dieptemodel",
    },
    forAnyone: {
      metaTitle: "Voor iedereen",
      metaDescription:
        "Studie, een onderwerp zonder programma, of een document dat je op je werk kreeg toegeschoven — vanaf de basis blijft vanaf de basis.",
      eyebrow: "Niet alleen voor colleges",
      title: "Drie soorten materiaal. Eén behandeling.",
      lede: "Het maakt Vidya niet uit in welke vorm het materiaal binnenkomt. Dia's, een kale onderwerpnaam of vierhonderd pagina's specificatie gaan allemaal door dezelfde poort en komen op volgorde uitgelegd terug, stap voor stap.",
      modelSection: "Materiaal erin, uitleg eruit",
      listEyebrow: "Waar mensen beginnen",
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
      title: "Eén set materiaal, vier ordeningen",
      pickHint: "Kies een stap",
    },
    strata: {
      title: "De stapel, van het begrip omlaag tot jouw bodem",
      interactiveTitle: "Klap het niveau voor niveau open",
      touchedHint: "Klap een niveau open, of klik een laag aan",
      deeper: "Eén niveau dieper",
      collapse: "Terug naar het begrip",
      atFloor: "Basis bereikt",
      depthOf: "Niveau {n} van {of}",
    },
    converge: {
      title: "Wat je het ook geeft, de behandeling is dezelfde",
      sources: ["Dia's & aantekeningen", "Een onderwerpnaam", "Specificatie of code"],
      gate: "Vidya",
      output: "Op volgorde uitgelegd",
    },
  },
};

export default nl;
