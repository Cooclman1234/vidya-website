/**
 * English — the source copy, and the contract every other locale is checked
 * against.
 *
 * Two rules keep this working:
 *
 * · Nothing is exported by name. Every consumer takes the dictionary it was
 *   handed for the current locale, so an accidental `import { site } from
 *   "./en"` somewhere would pin that component to English without anyone
 *   noticing. Making it a compile error is cheaper than catching it in review.
 *
 * · No `as const`. The widened types are the point — `Content` has to describe
 *   the SHAPE of the copy, not this particular set of English strings, or
 *   de.ts could never satisfy it.
 */

const site = {
  name: "Vidya.",
  tagline: "Learn anything from the ground up.",
  /** The footer sign-off. Short enough to sit under the wordmark. */
  descriptor: "A knowledge acquisition platform.",
  /** The one-sentence version, for search results and shared links. */
  summary:
    "Vidya maps every concept in your lecture, orders them so nothing arrives before its foundation, and teaches each one in steps you can open further.",
  ctaLabel: "Join the waitlist",
  url: "https://vidya.study",
};

const nav = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/ground-up", label: "Ground up" },
  { href: "/for-anyone", label: "For anyone" },
  { href: "/questions", label: "Questions" },
];

/* -------------------------------------------------------------------------- */
/* Home                                                                        */
/* -------------------------------------------------------------------------- */

const home = {
  hero: {
    line: "Learn anything",
    /** Set in ultramarine — the one place the accent lands on the headline. */
    /* The accent line as the two chunks it breaks into on a phone, joined by a
       plain space on anything wider. Kept one line as long as it fits: held to
       one line at every width the type could only ever be 38px on a 375px
       screen, which is barely larger than the body copy. Letting it break
       where WE choose — rather than where the browser would, which is after
       "ground" and orphans "up." — buys about 13px of headline. */
    lineAccentParts: ["from the", "ground up."],
    /* General on purpose. The missed-lecture story is the sharpest version of
       the problem but it is not the only one, and putting it in the headline
       position made the whole product sound like a catch-up tool for people
       who skip class. The section directly below still opens on that story —
       this says what the thing does for anyone. */
    lede: "Give Vidya a lecture, a chapter, a paper — or just the name of something you want to understand. Vidya works out every concept involved and what each one stands on, then explains them in order: starting from what you already know, and checking you have it before it moves on.",
    /* The claim under the buttons has to survive contact with the product.
       "No follow-ups required" did not: four sections down, the page sells
       steps that open one level further, which are follow-ups. What is
       actually true is that you never have to ask for the basics. */
    note: "One prompt to start — no basics to ask for",
    secondaryCta: "See how it teaches",
  },
  /* Two figures for what it costs now, two in the accent for what it costs
     with Vidya. The 4h+ is one person's measured experience, not a study —
     statsNote carries that honestly rather than dressing it as research. */
  stats: [
    { figure: "2h", label: "Lecture you missed" },
    { figure: "4h+", label: "Relearning it from the notes" },
    { figure: "1", label: "Prompt you have to write", accent: true },
    { figure: "0", label: "Basics you have to ask for", accent: true },
  ],
  statsEyebrow: "The problem",
  statsTitle: "Two hours missed costs you four to get back.",
  /* Where the four in the headline comes from, stated as arithmetic rather
     than as a cited figure — two hours doubled. The second half names the
     cost the stats cannot show: the prompting that replaces the learning. */
  statsNote:
    "Suppose one lecture is 2 hours, relearning that same lecture took double the time — so learning becomes catching up. And then the lectures are not clear enough so you continuously prompt your way deeper into the topic, wasting time.",
  comparison: {
    eyebrow: "And the way most people try to fix it",
    lede: "So you paste it into a chat. That works until the first thing you do not follow — then you are writing prompts instead of learning, one basic at a time.",
    left: {
      title: "Pasting a lecture into a chat window",
      points: [
        "You get an answer to the question you knew how to ask.",
        "Every missing prerequisite becomes another prompt.",
        "Half the effort goes into making yourself understood.",
        "The thread scrolls away and the structure is gone.",
      ],
    },
    right: {
      title: "Handing it to Vidya",
      /* Each line answers the one opposite it in the left column. Keep them
         paired and keep the counts equal — the argument is made by the two
         lists reading across, not down. */
      points: [
        "The whole lecture is mapped before you read a word.",
        "Foundations are taught first, unasked.",
        "It asks where you already are — you never explain yourself.",
        "The structure stays put. You return to a step, not a thread.",
      ],
    },
  },
  strata: {
    eyebrow: "The core idea",
    title: "Don't understand the lecture? Vidya starts at the bottom.",
    lede: "A concept is only taught once everything under it holds. Turn the model, open a layer, and watch the explanation go down instead of sideways.",
  },
};

/* --------------------------------------------------------------------------
   Why it exists.

   Written in the first person from one real account: a missed two-hour
   lecture that cost four-plus hours to recover from the notes, and the chat
   loop that followed. Nothing here is invented — if a detail is wrong, or you
   want the course named, the term given or the note signed, this is the one
   block on the site to edit in your own words.
   -------------------------------------------------------------------------- */

const origin = {
  eyebrow: "Why this exists",
  title: "This started with one lecture I missed.",
  paragraphs: [
    "I missed one two-hour lecture and assumed an evening would cover it. What ate the time was not learning — it was working out what the notes were not telling me. Every slide leaned on something that had been said out loud in the room and never written down.",
    "So I did what everyone does and pasted the whole thing into a chat. It helps, and it is slow: you get an answer to the question you were able to phrase, and each answer uncovers another basic you have to go back and ask for on its own.",
    "What I wanted did not exist — something that reads a lecture the way the lecturer prepared it, works out everything it quietly assumes, and teaches all of it in order, without me having to know what to ask for. That is what Vidya is.",
  ],
};

/* -------------------------------------------------------------------------- */
/* How it works                                                                */
/* -------------------------------------------------------------------------- */

const pipeline = [
  {
    n: "01",
    tag: "In",
    title: "Your material",
    blurb:
      "Slides, notes, a recording, a chapter — or just the name of a subject.",
    long: "Hand over whatever you actually have. A deck exported at 2am, a photograph of someone else's handwriting, an hour of audio, a PDF chapter, a repository. Vidya reads it page by page and slide by slide, the way a lecturer would prepare it — keeping your course's order and emphasis instead of rearranging it into a summary of itself.",
  },
  {
    n: "02",
    tag: "Map",
    title: "Every concept, listed",
    blurb:
      "A checklist of what the material teaches, and what it silently assumes.",
    long: "Internally two lists are built. The first is every concept the material sets out to teach. The second is every foundation those concepts stand on — the notation, the earlier lecture, the result waved at in one line. Between the two, nothing the topic depends on is left unmapped. Nothing is explained yet: this is the survey before the build.",
  },
  {
    n: "03",
    tag: "Place",
    title: "Where you already stand",
    blurb: "It asks you questions first, then orders everything around your answers.",
    long: "Before anything is explained, Vidya asks. A short run of questions on the topic — and what you make of them — shows where your understanding actually stops, instead of a starting point being assumed for you. Only then are the concepts sorted, so none arrives before the thing it stands on and anything you have already shown you hold drops out of the path.",
  },
  {
    n: "04",
    tag: "Teach",
    title: "Steps that open",
    blurb:
      "Each step goes one level deeper on demand, as far down as you need.",
    long: "Now it teaches, and it keeps asking. Every step can be opened one level further and keeps going down until it reaches something you already hold, and every so often it checks that a step landed before building on it. You are never stuck re-asking, and never handed a wall of text — depth is there when you press for it, folded away when you do not.",
  },
];

const principles = [
  {
    n: "01",
    title: "It reads the material as a lecturer would",
    body: "Page by page and slide by slide, keeping your lecturer's order and emphasis instead of rearranging your course into a summary of itself.",
  },
  {
    n: "02",
    title: "It writes down what was meant, not only what was written",
    body: "Lecture notes skip the steps that were said out loud, and the ones that were only assumed. Vidya fills those in and marks them, so you can see which part came from the slide and which part came from the gap.",
  },
  {
    n: "03",
    title: "It starts from what you already know",
    body: "It asks before it explains, and keeps asking as it goes. Answer well and a concept stops being taught; open a step you did not follow and the explanation continues downward, without losing your place in the material.",
  },
  {
    n: "04",
    title: "It leaves a structure behind, not a transcript",
    body: "When you come back a week later you return to a step in a map, not to message four hundred in a thread. What you understood stays marked. What you skipped is still where you left it.",
  },
];

/**
 * Shown inside the pipeline model on stage 01 only.
 *
 * Handing over material is the obvious way in, so a model whose first stage is
 * a pile of pages quietly implies it is the ONLY way in. It is not — a bare
 * subject name is a valid start — and that has to be visible in the picture,
 * not only in the prose beside it.
 */
const materialOptional = "Material optional — a subject name is enough";

/* -------------------------------------------------------------------------- */
/* Ground up                                                                   */
/* -------------------------------------------------------------------------- */

const depthLevels = [
  {
    level: 0,
    name: "The concept you came for",
    body: "Where the lecture opens, and where every other tool starts explaining. Vidya treats it as the middle of the story.",
    example: "“Backpropagation updates the weights.”",
  },
  {
    level: 1,
    name: "What the slides assumed",
    body: "The layer the material never mentions because the lecturer holds it without noticing. This is where most people fall out.",
    example: "The chain rule. A loss surface. A gradient.",
  },
  {
    level: 2,
    name: "What the slides missed",
    body: "The step that was said out loud and never written down, or skipped because it was obvious to the person at the front.",
    example: "Why a derivative points anywhere at all.",
  },
  {
    level: 3,
    name: "Other broad concepts",
    body: "The wider ideas the whole topic sits inside. Once these land, the specifics above stop being arbitrary.",
    example: "Optimisation. Rate of change. Error as a measurable thing.",
  },
  {
    level: 4,
    name: "Core foundations",
    body: "Something you already hold. The explanation begins here and builds back up to the thing you asked about.",
    example: "“Steeper hill, faster you roll.”",
  },
];

const groundUp = {
  eyebrow: "From the ground up",
  title: "Every concept has a foundation.",
  /* No "on the right" — the split stacks under 900px, where the model is below
     the text and the instruction points at nothing. */
  lede: "Every concept assumes a foundation, yet some of it might not be explicitly mentioned in your materials. Vidya identifies all hidden foundations and descends deeper if needed to explain all concepts.",
  notes: [
    {
      title: "Down, not around",
      body: "A chat rephrases the same answer in a different wording until you understand it. Vidya moves down a level instead — a different explanation, one storey lower, every time you press.",
    },
    {
      title: "Your floor, not a generic one",
      body: "Vidya remembers what you have shown you know and begins the next topic from there. The second subject you bring takes less explaining than the first.",
    },
    {
      title: "Traceable, both directions",
      body: "Every inserted layer is labelled as an addition. Everything drawn from your material stays linked to the page it came from.",
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* For anyone                                                                  */
/* -------------------------------------------------------------------------- */

const audiences = [
  {
    tag: "For a course",
    title: "Coursework",
    body: "A lecture you missed, a problem sheet you cannot start, an exam three weeks out. Vidya works from the same material your course does.",
    detail:
      "Upload the week's slides and the recording. You get the lecture as it was delivered, with the spoken half written back in and the assumed half taught underneath it.",
  },
  {
    tag: "No syllabus",
    title: "Anything you want to learn",
    body: "Name a subject with no syllabus attached. Vidya finds the sources, sets the order, and teaches it to you a step at a time rather than handing back a search result.",
    detail:
      "“Ottoman fiscal policy.” “How a compiler works.” “Sight-reading.” No material required — Vidya assembles the reading, sequences it, and starts from your floor.",
  },
  {
    tag: "At work",
    title: "Work you were handed",
    body: "A codebase, a spec, a regulation, a field you have just moved into. The ground-up treatment is the same, whatever the document is.",
    detail:
      "A 400-page standard has the same problem as a lecture: it is written for someone who has already read the other 400 pages. Vidya finds that assumed reader and builds you into them.",
  },
];

/* -------------------------------------------------------------------------- */
/* Questions                                                                   */
/* -------------------------------------------------------------------------- */

const faqs = [
  {
    q: "What do I give it?",
    a: "Whatever you have: lecture slides, a scan of handwritten notes, a recording, a textbook chapter, a paper, a repository. If you have nothing but a subject, give it the subject and Vidya assembles the sources itself.",
  },
  {
    q: "How is this different from pasting the lecture into a chat?",
    a: "A chat answers the question you were able to ask. Vidya works out what has to be taught and in what order, asks you where you already are, and then explains all of it — including the foundations you would not have known to ask about. The questions come from Vidya, not from you.",
  },
  {
    q: "What does “from the ground up” mean in practice?",
    a: "Every step of an explanation can be opened one level further, and it keeps going down until it reaches something you already hold. The lecture's own starting point is treated as the middle of the story, not the beginning.",
  },
  {
    q: "Does it know what I already understand?",
    a: "It finds out by asking. A short run of questions places you before anything is explained, and it keeps checking as it goes, so a concept you can already handle stops being taught. The next topic starts from that level rather than from zero.",
  },
  {
    q: "Will it invent things my lecturer did not say?",
    a: "It adds the connecting steps a lecture leaves implicit, and it labels them as additions rather than blending them into the slides. Everything drawn from your material stays traceable to the page it came from.",
  },
  {
    q: "How long does a lecture take to process?",
    a: "A slide deck is minutes. An hour of audio takes longer, because the transcript is read as material rather than skimmed. You are told what stage it is at rather than watching a bar.",
  },
  {
    q: "Is my material private?",
    a: "Your uploads are yours. They are used to teach you and are not used to train shared models. You can delete a subject and its source material together, permanently.",
  },
  {
    q: "What does it cost?",
    a: "Pricing is not set yet. Everyone on the waitlist gets the first term free and is told the price before it starts, not after.",
  },
];

/* -------------------------------------------------------------------------- */
/* Waitlist                                                                    */
/* -------------------------------------------------------------------------- */

const waitlist = {
  lines: ["Learn it once,", "from the ground up."],
  note: "Bring one lecture you have already given up on. That is the fair test.",
  noteJoined:
    "You are on the list. Bring the lecture you have already given up on — that is the fair test.",
  /* The fields have no visible labels — the placeholder is the only thing on
     screen — so these are what a screen reader announces. */
  emailLabel: "Email address",
  placeholder: "you@university.edu",
  firstNameLabel: "First name",
  firstNamePlaceholder: "First name",
  lastNameLabel: "Surname",
  lastNamePlaceholder: "Surname",
  /* Shown in the form itself when the sign-up does not reach Brevo. Says what
     to do rather than what broke: the reader cannot act on the reason. */
  error: "That did not go through. Try again in a moment.",
  thanks: {
    title: "Thank you for joining the waitlist.",
    body:
      "A confirmation is on its way to your inbox. Bring the lecture you have already given up on — that is the fair test.",
    close: "Close",
  },
  /* The confirmation email. Lives here rather than in the send code so the
     message a reader gets is in the language they were reading the site in,
     and so a translator owns the words. {name} and {email} are replaced. */
  email: {
    subject: "Welcome to the Vidya waitlist",
    heading: "Hey {name}, welcome aboard!",
    intro:
      "We are glad you are joining our waitlist. Exclusive offers and news are on their way, so you can find out more about what we are building.",
    thanks:
      "Thank you for your interest! If you have questions or feedback, just reply to this email — we would love to hear from you.",
    sentTo: "This email was sent to {email}.",
    why: "You received this email because you signed up for our waitlist.",
  },
};

/* -------------------------------------------------------------------------- */
/* Chrome — the strings that used to sit inline in components                  */
/* -------------------------------------------------------------------------- */

const ui = {
  skipToContent: "Skip to content",
  menuOpen: "Menu",
  menuClose: "Close",
  navPrimary: "Primary",
  navFooter: "Footer",
  logoHome: "Vidya — home",
  withoutVidya: "Without Vidya",
  withVidya: "With Vidya",
  joined: "You're on the list",
  languageLabel: "Language",
  logIn: "Log in",
};

/* -------------------------------------------------------------------------- */
/* Per-page headers and section labels                                         */
/* -------------------------------------------------------------------------- */

const pages = {
  home: {
    statsSection: "The cost of catching up",
    audiencesEyebrow: "Not only for lectures",
    seeAllThree: "See all three",
    howItWorksInFull: "How it works, in full",
  },
  howItWorks: {
    metaDescription:
      "Four stages: your material goes in, every concept and the foundations under it are listed, questions place what you already know, and each concept is explained in steps that open.",
    eyebrow: "How it works",
    /** Set as separate lines; the break is deliberate, not a wrap. */
    titleLines: ["From what you hand over", "to what you understand."],
    lede: "Four stages. Nothing new is invented along the way: the material is read, mapped against everything it quietly assumes, matched to what you already know, and then explained back to you a step at a time.",
    stagesSection: "The four stages",
    principlesEyebrow: "What it will and will not do",
  },
  groundUp: {
    metaTitle: "From the ground up",
    metaDescription:
      "Every explanation has a floor you can reach. Open a step and it goes one level down, not one rephrasing sideways.",
    modelSection: "The depth model",
  },
  forAnyone: {
    metaTitle: "For anyone",
    metaDescription:
      "Coursework, a subject with no syllabus, or a document you were handed at work — the ground-up treatment is the same.",
    eyebrow: "Not only for lectures",
    title: "Three kinds of material. One treatment.",
    lede: "Vidya does not care what shape the material arrives in. Slides, a bare subject name, or four hundred pages of specification all go through the same gate and come back explained in order, a step at a time.",
    modelSection: "Material in, explanations out",
    listEyebrow: "Where people start",
  },
  questions: {
    metaTitle: "Questions",
    metaDescription:
      "What to hand Vidya, how it differs from a chat window, what happens to your material, and what it will cost.",
    eyebrow: "Questions",
    title: "The ones worth answering before you sign up.",
    lede: "If yours is not here, it will be after you ask it. Everyone on the waitlist gets a reply from a person.",
    listSection: "Frequently asked",
  },
  notFound: {
    eyebrow: "404",
    title: "Nothing here — which is one foundation we did not lay.",
    body: "The page you were looking for does not exist. The ones that do are below.",
    home: "Back to the start",
  },
};

/* -------------------------------------------------------------------------- */
/* Copy that lives inside the 3D models                                        */
/* -------------------------------------------------------------------------- */

const viz = {
  dragHint: "Drag your pointer to turn it",
  playingHint: "Playing",
  graph: {
    title: "Every concept in the lecture, and what holds it up",
    hint: "Hover a tier to hold it",
    /** Bottom of the stack is last. Order matches the tiers in the model. */
    tiers: [
      "The concept you came for",
      "What the slides assumed",
      "What the slides missed",
      "Other broad concepts",
      "Core foundations",
    ],
  },
  lattice: {
    title: "One set of material, four arrangements",
    pickHint: "Pick a stage",
  },
  strata: {
    title: "The stack, from the concept down to your ground",
    interactiveTitle: "Open it one level at a time",
    touchedHint: "Open a level, or click a layer",
    deeper: "Open one level deeper",
    collapse: "Collapse to the concept",
    atFloor: "Foundations reached",
    /** {n} and {of} are replaced with numbers — keep both placeholders. */
    depthOf: "Depth {n} of {of}",
  },
  converge: {
    title: "Whatever you hand it, the treatment is the same",
    sources: ["Slides & notes", "A subject name", "A spec or codebase"],
    gate: "Vidya",
    output: "Explained in order",
  },
};

/* -------------------------------------------------------------------------- */

/**
 * The dictionary itself. Adding a key here makes it required in every other
 * locale, which is the whole point — `tsc` fails the build rather than the page
 * quietly rendering English inside a German sentence.
 */
const en = {
  site,
  nav,
  home,
  pipeline,
  principles,
  depthLevels,
  groundUp,
  audiences,
  faqs,
  waitlist,
  origin,
  materialOptional,
  ui,
  pages,
  viz,
};

export type Content = typeof en;
export default en;
