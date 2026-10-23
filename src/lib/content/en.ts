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
 *
 * A third, for the copy itself: it describes the product in `product/` as it
 * ships today. Learning a subject from its name alone, recordings and work
 * documents are not in it yet, so they are not promised here — the FAQ says
 * what is coming. When one of them ships, this is where it goes back in.
 */

const site = {
  name: "Vidya.",
  tagline: "Learn anything from the ground up.",
  /** The footer sign-off. Short enough to sit under the wordmark. */
  descriptor: "A knowledge acquisition platform.",
  /** The one-sentence version, for search results and shared links. */
  summary:
    "Vidya reads your course's lectures, works out what each one builds on, checks what you already know, and teaches it slide by slide with the slide in front of you.",
  ctaLabel: "Join the waitlist",
  url: "https://vidya.study",
};

/* The third page keeps its /for-anyone address — links to it are already out
   there — but it now holds the three ways to study, and its label says so. */
const nav = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/ground-up", label: "Ground up" },
  { href: "/for-anyone", label: "Ways to study" },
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
    /* The headline is the ambition; the lede is what the product does today.
       It used to offer "just the name of something you want to understand",
       which is the self-learning project the product has in beta and cannot
       create yet. What it does do is work from a course folder, so that is
       what the lede describes — in the order the reader will meet it. */
    lede: "Put your course's lectures in one folder and open the one you are on. Vidya reads the whole folder, works out what that lecture builds on, checks you already have it, and then teaches it slide by slide — with the slide in front of you, at your pace.",
    /* The claim under the buttons has to survive contact with the product.
       "One prompt to start" did not: a session starts from the slides you
       pick, and nothing is typed at all. */
    note: "No prompt to write — pick the slides and start",
    secondaryCta: "See how it teaches",
  },
  /* Two figures for what it costs now, two in the accent for what it costs
     with Vidya. The 4h+ is one person's measured experience, not a study —
     statsNote carries that honestly rather than dressing it as research. */
  stats: [
    { figure: "2h", label: "Lecture you missed" },
    { figure: "4h+", label: "Relearning it from the notes" },
    { figure: "0", label: "Prompts you have to write", accent: true },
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
        "The whole lecture is planned before you read a word.",
        "What it builds on is checked first, unasked.",
        "The tutor already sees your slide — you never explain yourself.",
        "Every answer is pinned to its slide. You return to a step, not a thread.",
      ],
    },
  },
  /* The screen a session happens on. The demo under the hero will show it;
     this says what you are looking at, so the picture and the copy agree. */
  workstation: {
    eyebrow: "The workstation",
    title: "Your slide on one side. Your tutor on the other.",
    lede: "Every session opens on the same split screen: the material on the left, the chat on the right. The tutor always knows which page you are on, so you never have to describe it.",
    points: [
      {
        n: "01",
        title: "The slide stays in front of you",
        body: "PDFs and PowerPoint decks open a page at a time, with the pages either side in view and a rail to scrub through. Every page is a thumbnail away.",
      },
      {
        n: "02",
        title: "Every question carries its page",
        body: "The page on screen goes with what you ask, and each answer is marked with the slide it is about. The viewer turns to it as the tutor talks, and the mark takes you back to it later.",
      },
      {
        n: "03",
        title: "You read first, then decide",
        body: "Read the slide yourself. Clear? Next step, no tutor needed. Not clear? Explain — and the explanation arrives in short messages, one at a time, as fast as you press Continue.",
      },
      {
        n: "04",
        title: "A second chat for the asides",
        body: "Extra notes sits beside the lesson with its own history: a definition, a summary, another example, without pulling the lesson off course.",
      },
    ],
  },
  strata: {
    eyebrow: "The core idea",
    title: "Don't understand the lecture? Vidya starts at the bottom.",
    lede: "Before the lesson starts, Vidya finds what the lecture stands on — in your earlier lectures, or where it is usually learnt — and checks you hold it. Turn the model to see the layers under one concept.",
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

/* The four stages of a "Teach me the lesson" session, in the order the
   product runs them: read, plan, check, teach. */
const pipeline = [
  {
    n: "01",
    tag: "In",
    title: "Your course folder",
    blurb:
      "This week's slides, the lectures before them, tutorial sheets and your own notes.",
    long: "Make a folder for the course and put everything in it: lecture decks and PDFs, tutorial sheets, your own notes. Vidya reads each PDF and PowerPoint deck page by page and slide by slide — the text, and a picture of every page where the text alone does not carry it, so a diagram, a table or a scanned page is not lost. Each file is read once and kept.",
  },
  {
    n: "02",
    tag: "Plan",
    title: "The route, and what it stands on",
    blurb:
      "The thread through the slides, and everything the lecture silently assumes.",
    long: "Before anything is explained, Vidya plans the lesson. It works out the red thread through the slides — where the lecture is going and why each slide is there — and what the lecture expects you to hold already. It looks for those foundations in the rest of your course folder, so an earlier lecture becomes the place a gap gets filled. Slides that are one animation exported as several are found and taught as one. While it plans, it tells you what it is doing.",
  },
  {
    n: "03",
    tag: "Check",
    title: "Where you already stand",
    blurb: "Open questions on what the lecture builds on, answered in your own words.",
    long: "Then Vidya asks. One open question for each thing the lecture leans on — no multiple choice, your own words. Each answer comes back with feedback: what was right, what to correct or add, with the earlier slide where it was taught opened beside it, or where it is usually learnt when your folder does not have it. Wherever you were shaky, the tutor takes more care when the lecture uses it.",
  },
  {
    n: "04",
    tag: "Teach",
    title: "Slide by slide, reading first",
    blurb:
      "You read each slide first, then ask for an explanation or move on.",
    long: "The slide is on one side, the tutor on the other. You read each slide yourself: when it is clear you move on, when it is not you press Explain. The explanation takes a different angle from the slide, points at its parts as it goes, and comes in short messages you step through. Ask anything at any point — if your question shows the gap is an earlier slide, it goes back there first. On the last slide it retells the whole lecture as one story.",
  },
];

const principles = [
  {
    n: "01",
    title: "It reads the material as a lecturer would",
    body: "Page by page and slide by slide, pictures included, keeping your lecturer's order and emphasis. The lesson follows your slides; it does not replace them with a summary of themselves.",
  },
  {
    n: "02",
    title: "It explains the slide, it does not read it back",
    body: "You have already read the slide when you press Explain, so its own wording is what did not work. Vidya takes another angle — an example, an analogy, a worked case — and points at the parts of the slide as it goes, so the explanation and the slide meet.",
  },
  {
    n: "03",
    title: "It starts from what you already know",
    body: "It checks what the lecture builds on before it teaches, and after that you set the pace: a slide you follow, you pass without the tutor. Ask about one you do not, and if the real gap is earlier, it goes back to that slide first.",
  },
  {
    n: "04",
    title: "It leaves a structure behind, not a transcript",
    body: "Every answer is marked with the slide it is about, and the lesson remembers which step of the route you are on. Come back a week later and you return to a place in the lecture, not to message four hundred in a thread.",
  },
];

/**
 * Shown inside the pipeline model on stage 01 only.
 *
 * The first stage reads as "your slides go in", which undersells it: what
 * makes the check possible is that the lectures BEFORE this one are in the
 * folder too. The picture has to say that, not only the prose beside it.
 */
const materialOptional = "This lecture, and the ones before it";

/* -------------------------------------------------------------------------- */
/* Ground up                                                                   */
/* -------------------------------------------------------------------------- */

/* A model of how a concept stands on others, not a feature list: the product
   has no "level 3" button. The pages around it say what the product does
   with the idea — check the foundations first, go back down when asked. */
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
  lede: "Every lecture stands on earlier ones, and on things nobody wrote down. Vidya finds what a lecture builds on, checks you hold it before the lesson starts, and goes back down whenever a question shows the gap is lower than the slide in front of you.",
  notes: [
    {
      title: "Down, not around",
      body: "A chat rephrases the same answer until one wording lands. When your question shows the gap is an earlier idea, Vidya goes back to the slide where it was taught, teaches it from there, and brings you back up.",
    },
    {
      title: "Found in your own course",
      body: "The foundations a lecture needs are looked for in your earlier lectures first, so a gap is filled from the slide where your course actually taught it. Only when the folder does not have it does Vidya say where it is usually learnt.",
    },
    {
      title: "Traceable to the slide",
      body: "Every part of an explanation is marked with the slide it is about, and the viewer turns to it as you read. You can always see what the tutor is talking about, and check it against your material.",
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Ways to study                                                               */
/* -------------------------------------------------------------------------- */

/* Still called `audiences` because the cards and the /for-anyone page are
   built on that name, but these are now the three kinds of session the
   product offers — the choice a student actually makes when they start one.
   The titles are the product's own labels, so the card and the button
   match. */
const audiences = [
  {
    tag: "Vidya leads",
    title: "Teach me the lesson",
    body: "Vidya plans the lecture, checks what it builds on, then teaches it slide by slide as one connected story. You read each slide first and ask for an explanation when it is not clear.",
    detail:
      "For the lecture you missed, or the one you sat through and did not follow. On the last slide it retells the whole lecture as one story, so you leave with the thread and not only the slides.",
  },
  {
    tag: "You lead",
    title: "Study it myself",
    body: "Read the lecture your own way, with the tutor beside the slide. Ask when you are stuck, and the answer points you to where your material explains it, so you can carry on reading.",
    detail:
      "For revision, or a lecture you mostly follow. The page you are on goes with every question, so you never have to describe what you are looking at.",
  },
  {
    tag: "Problem sheets",
    title: "Tutorial",
    body: "Work through a tutorial sheet with a tutor that gives you the smallest hint that gets you moving, not the answer.",
    detail:
      "It asks what you have tried first. A full solution comes only when you ask for it or are still stuck after a hint — and then every step is explained, so you could do the next question alone.",
  },
];

/* -------------------------------------------------------------------------- */
/* Questions                                                                   */
/* -------------------------------------------------------------------------- */

const faqs = [
  {
    q: "What do I give it?",
    a: "A course folder: lecture slides as PDF or PowerPoint, tutorial sheets and your own notes. Scanned or handwritten pages work as PDFs, because a page with pictures or no copyable text is read as a picture. Links can sit in the folder too, but Vidya cannot open them yet, and recordings are not supported yet.",
  },
  {
    q: "Can I learn something that has no course behind it?",
    a: "Not yet. Today Vidya works from a course folder. Learning a subject from nothing but its name is being built, and people on the waitlist hear about it first.",
  },
  {
    q: "How is this different from pasting the lecture into a chat?",
    a: "A chat answers the question you were able to ask. Vidya works out the route through the lecture and what it builds on, asks you where you already are, and then teaches it with the slide in front of you — including the foundations you would not have known to ask about. The questions come from Vidya, not from you.",
  },
  {
    q: "What does “from the ground up” mean in practice?",
    a: "Before a lecture is taught, Vidya works out what it builds on, checks you hold it, and points you to the earlier slide where your course taught it. While it teaches, a question that shows the gap is lower takes it back to that slide first. The lecture's own starting point is treated as the middle of the story, not the beginning.",
  },
  {
    q: "Does it know what I already understand?",
    a: "It finds out by asking. Before a lesson you answer open questions on what the lecture builds on, and the tutor takes more care wherever you were shaky. After that you set the pace: a slide you follow, you move past without it.",
  },
  {
    q: "Will it invent things my lecturer did not say?",
    a: "It explains in its own words and with its own examples — that is the point of pressing Explain. But every part of an explanation is marked with the slide it is about, so you can always check it against your material, and your slides are never rewritten.",
  },
  {
    q: "How long does a lecture take to prepare?",
    a: "Reading the slides takes seconds, and each file is read only once. Planning a long lecture — a hundred-odd slides with earlier lectures in the folder — takes about five minutes. While it plans, you are told what it is doing rather than watching a bar.",
  },
  {
    q: "Is my material private?",
    a: "Your files are yours: only you can open them, and they are not used to train models. To teach you, Vidya sends the pages you are studying to Claude, Anthropic's AI model. An explanation that helped one student can be adapted to help another, but your files and your answers stay yours. Deleting a course folder deletes its files with it.",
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
    workstationSection: "The workstation",
    audiencesEyebrow: "Three ways to study",
    seeAllThree: "See all three",
    howItWorksInFull: "How it works, in full",
  },
  howItWorks: {
    metaDescription:
      "Four stages: your course folder is read, the lecture is planned along with everything it builds on, open questions check what you already know, and it is taught slide by slide with the slide in front of you.",
    eyebrow: "How it works",
    /** Set as separate lines; the break is deliberate, not a wrap. */
    titleLines: ["From what you hand over", "to what you understand."],
    lede: "Four stages, from a folder of slides to a lecture you could explain back: read, planned, checked against what you already know, and taught one slide at a time, at your pace.",
    stagesSection: "The four stages",
    principlesEyebrow: "What it will and will not do",
  },
  groundUp: {
    metaTitle: "From the ground up",
    metaDescription:
      "Every lecture stands on earlier ones. Vidya finds what it builds on, checks you hold it, and goes back down when the gap is lower than the slide.",
    modelSection: "The depth model",
  },
  forAnyone: {
    metaTitle: "Ways to study",
    metaDescription:
      "Let Vidya teach the lecture as one story, study it yourself with a tutor beside the slide, or work through a tutorial sheet with hints before answers.",
    eyebrow: "Three ways to study",
    title: "One course folder. Three ways through it.",
    lede: "Every session starts from the slides in your course folder. What changes is who leads: Vidya teaching the lecture as one story, you reading with a tutor beside you, or a problem sheet worked through with hints before answers.",
    modelSection: "Course folder in, explained beside the slide",
    listEyebrow: "Pick one when you start a session",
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
    title: "One lecture, four stages",
    pickHint: "Pick a stage",
  },
  /* The model's own controls. Worded as moving through the picture rather
     than as a feature, so they do not read as a button the product has. */
  strata: {
    title: "The stack, from the concept down to your ground",
    interactiveTitle: "Look under a concept, one level at a time",
    touchedHint: "Go down a level, or click a layer",
    deeper: "Show the level beneath",
    collapse: "Back to the concept",
    atFloor: "Foundations reached",
    /** {n} and {of} are replaced with numbers — keep both placeholders. */
    depthOf: "Depth {n} of {of}",
  },
  converge: {
    title: "Everything in the course folder, read the same way",
    sources: ["Lecture slides", "Tutorial sheets", "Your notes"],
    gate: "Vidya",
    output: "Taught beside the slide",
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
