# Vidya — workspace

The signed-in product behind the landing site, for students following university courses: the dashboard, course folders, folder sources, lesson and tutorial sessions, and the session workstation. It uses the same stack and design system as the landing site: Next.js 16, React 19, TypeScript, CSS Modules, Hanken Grotesk, ultramarine on paper, no rounding, no shadows.

It lives in `product/` inside the landing site's repository but is a separate app: its own dependencies, build and deployment, on its own subdomain (`app.vidya.<domain>`). The landing site's **Log in** link points here. Learners sign up and log in with email and password (Supabase Auth, through [`../auth`](../auth/README.md), the sign-in package next to this folder); everything they make is kept in Supabase: records in Postgres, files in Storage. See [Accounts and data](#accounts-and-data-supabase).

```bash
npm --prefix ../auth install   # once: the sign-in package's own dependencies
npm install
npx supabase start             # the local Supabase (Docker), with every migration applied
npm run dev                    # http://localhost:3100
npm run typecheck
npm run build
```

From the repository root, `npm run product:dev` (and `product:install`, `product:build`, `product:typecheck`) does the same.

## What it does

| Screen | Route | What's there |
| --- | --- | --- |
| Dashboard | `/` | "Good day, [user]". A grid of folders with a dashed "New folder" tile that is always there. The new-folder dialog asks for a name and an optional description. Every new folder is a university course; the toggle can be switched to self-learning project, which is in beta and can't be created yet. |
| Folder | `/folders/[folderId]` | The folder name as the heading, with edit and delete. **Folder sources**: every lecture, tutorial sheet, note and link for the course (drop or pick files, add a link, write a note; preview; remove). A **Sessions** list. |
| Start session | dialog | **Lesson** or **Tutorial**. For a lesson, how to take it: **Study it myself** or **Teach me the lesson** (Vidya teaches it as one connected story). Then a title and the folder sources it covers. |
| Workstation | `/folders/[folderId]/sessions/[sessionId]` | Split in half. Left: the open source. PDFs and PowerPoint decks are read a page (or slide) at a time, with the previous and next ones peeking out above and below and a rail to scrub through; other sources show their preview. The menu button lists the session's sources (switch, or take one out of the chats) and every page as a thumbnail to jump to. The page on screen, and its text, go with every question; each question is marked with its page, and the mark opens it again. Right: the chats, by default the **Lesson chat** (or **Tutorial chat**) and **Extra notes**, each with its own history. Bottom: a status bar. On a phone, a switcher shows one half at a time. |

Records are kept in Supabase Postgres and files in Supabase Storage, as the signed-in learner (row-level security keeps each learner to their own); the browser keeps only the chosen model and a cached copy of files it has read. The tutor is Claude, called through the app's own API routes (`/api/tutor`), which hold the API key; see [Teach me the lesson: how it works](#teach-me-the-lesson-how-it-works). Without a key, swap in `OfflineTutor`, which says it isn't connected and names the sources a real answer would use.

## Teach me the lesson: how it works

"Teach me the lesson" is a lesson session in which the tutor leads. The flow:

1. **Planning.** The session opens on a loading screen: the Vidya mark,
   animated in the middle, "Vidya is planning…", and one sentence on what it
   is doing that changes as it goes ("Reading the slides…", "Finding what
   this lecture builds on", "Working out the red thread…", "Checking the
   plan"). Meanwhile the slides are read and the plan is worked out: the
   lesson's red thread through the slides, and what the lecture builds on,
   found in the rest of the course folder. There are no intro messages.
2. **The check.** In place of the chat, the student answers open questions
   on what the lecture builds on, in their own words (no choices), as many
   as the lecture needs.
3. **The review.** Then they go through their answers one by one: the
   question, their answer, and Vidya's feedback on it (what was right, what
   to correct or add), with the slide where the concept is taught open on
   the left, picked from the course folder; or where it is usually learnt
   when the folder doesn't have it. Then the lesson begins: the earlier
   lectures leave the left side, and nothing of the check goes into the chat.
4. **Slide by slide, reading first.** The source half shows the slide the
   student is on, and the chat says to read it first. They press **Explain**
   (the tutor explains it in short messages, one at a time with
   **Continue…**) or **Next step** (on to the next slide, without the tutor).
   Questions can be asked any time; when a question shows the gap is an
   earlier slide, the tutor goes back to it.
5. **The end.** On the last slide, **Finish the lesson**: the tutor retells
   the whole story, and the lesson's buttons go away.

### 1. Reading the slides (in the browser)

The files live in the browser, so the browser reads them
(`infrastructure/tutor/SourceTextReader.ts`). For each PDF or PowerPoint deck:

1. **Text.** Every page's text, in reading order (deck speaker notes
   included), up to about 100k tokens per source.
2. **Text or picture.** For every page, whether its text alone carries it
   (`PagedDocument.layouts()`; the rule is in `lib/page-viewer/layout.ts`).
   The rule is strict. A page goes as **text only** when it is plain lines of
   text running down from the left, in one colour, with nothing drawn on it
   but its design. It also gets a **picture** when it has a picture, a
   drawing, box or highlight, a table or chart, text side by side, text
   placed off to the right, coloured or highlighted words, or no copyable
   text at all (a scan, handwriting).
   - *Design doesn't count:* what repeats in the same place on most pages, or
     on pages spread through the deck (logo, footer, page number, the artwork
     of every section's title slide), small icons and emoji, and dots such as
     drawn bullets. A section title slide that differs from the others only
     in its text goes as text.
   - PDFs are measured from their content (`lib/page-viewer/pdfFeatures.ts`:
     where each run of text sits, the colour it is painted in, what is
     drawn). Decks are read from the slide's own shapes.
3. **Builds.** Decks exported to PDF put each animation step on a slide of
   its own. A page *continues* the one before when it has the same title and
   keeps most of its text, or shows the same picture or most of the same
   drawing again. Runs of such pages are builds.
4. **Pictures.** Each page that needs one is drawn as a JPEG at most 1280 px
   on its long side (about 1,200 tokens for a 16:9 slide), at most 150 per
   source. They are drawn off-screen in pdf.js's print mode, which doesn't
   wait for the screen to repaint, so reading also runs at full speed in a
   background tab. They are uploaded once through `POST /api/tutor/images` to
   the Claude Files API (kept 7 days), so later requests name them by file
   id. If the upload fails, they are sent inline instead.
5. **Saved.** All of this is saved next to the file in Supabase Storage
   (`<user id>/<source id>.reading.json`, with a copy in IndexedDB), so each file is read once; reopening a session
   doesn't read it again. A saved reading carries a version
   (`READING_VERSION`): when the rules change, the version goes up and every
   file is read again the next time it is used. Pictures are uploaded again
   after 6 days. Removing a source removes its reading.

### 2. Planning (once per session)

When a "Teach me the lesson" session opens without a plan, the lesson chat
shows the planning screen (`PlanningScreen` in
`ui/features/workstation/LessonPlanning.tsx`) and `LessonService.prepare`
sends all of the session's sources (ticked "Use in chat" or not) to
`POST /api/tutor/plan`, with the rest of the course folder as earlier
material: every other source in the folder, text only (no pictures), in title
order, up to about 150k tokens (`SourceTextReader.textOnly`). The prompt
(`prompt/composePrompt.ts`, `composePlanPrompt`) is `prompts/lesson/plan.md`,
then an `<earlier_material>` block (keys `E1`, `E2`, …), a `<sources>` block,
and `prompts/lesson/plan-request.md`. In `<sources>` each source has a key
(`S1`, `S2`, …) and each page comes as
`<slide number="4" build="2-5">`, its picture if it has one, its text, and
`</slide>`.

The model plans at high effort. Its thinking is streamed to the planning
screen, which turns the newest part of it into one sentence on what it is
doing (the topic it mentions last: earlier lectures, questions, builds, the
route, checking, writing), each held a few seconds so it doesn't flicker. It answers in a fixed JSON shape
(`prompt/planSchema.ts`): the destination, what the lesson assumes, its
prerequisites, the order note, the whole story, the route (one step per
slide: title, purpose, what it builds on, what it leads to, what to point
at), the slides left out with a reason, and the builds. Each prerequisite is
a concept the lecture builds on, which slides need it, one open question that
checks it, and where it is taught: a slide of the earlier material, or where
it is usually learnt (one per concept the lecture leans on, as many as that
takes, at most 12; none for a first lecture). For each build
the plan records its first and
last slide, the one aspect all its slides are about, and how it is taught:
step by step (one route step per slide, when the order is the point, such as
a transaction trace) or on its last slide (when the steps only reveal more of
the same). The plan is checked (slides that don't exist are dropped) and
stored as a `LessonPlan` (`core/lesson/LessonPlan.ts`) in Postgres
(`lesson_plans`, under the session's id), with the step the lesson is on
and the check's answers and results. Before it is sent, the server places
each step's concepts and each prerequisite's concept in the shared concept
tree (`conceptIds`, `conceptId`).

### 3. The check, and the review

When the plan has prerequisites, the lesson chat shows the check instead
(`ui/features/workstation/PrerequisiteCheck.tsx`).

**Answering.** One question at a time: the concept, the question, a text box,
Back / Next (Next only once the question has an answer), and "Hand in my
answers" once every question has one. Answers are saved with the plan a
moment after the student stops typing (`LessonService.saveAnswers`), so a
reload keeps them.

**Judging.** Handing in (`LessonService.submit`) fixes the answers, and each
one is judged on its own, all in parallel (`LessonService.checkAnswer` →
`POST /api/tutor/check`, one question per request): `prompts/lesson/check.md`
with the question, the answer and the earlier slide it points to, answered in
a fixed JSON shape (`CHECK_SCHEMA`): a verdict (`understood`, `partly` or
`missing`), a one-sentence note for the tutor, and feedback for the student
(2–5 sentences: what was right, what to correct or add, ending with what the
lecture needs, pointing at the slide). Each result is saved as it arrives;
after a reload, answers not judged yet are sent again.

**The review.** The panel then goes through the questions one by one: the
question, the student's answer, and Vidya's feedback with its verdict (or
"Vidya is reading your answer…" until it has come in). For each question
the source half opens the slide where the concept is taught: the earlier
lecture is shown there next to the session's sources while the review lasts
(`WorkstationView`). When the folder doesn't have it, the panel says where it
is usually learnt. "Start the lesson" on the last question, once every answer
is judged, calls `LessonService.begin`: the student is on step 1, the earlier
lectures leave the source half, and the chat starts empty. A plan without
prerequisites begins straight away.

The answers, verdicts and feedback stay stored with the plan
(`LessonPlan.check`): the tutor sees the verdicts in the `<lesson_plan>`
block while teaching, and they are kept for later use. Like the rest of the
app's data they live in the browser for now; when the product moves to a
server, this record should move with it.

### 4. Teaching (one turn at a time)

The student moves through the route; the tutor only speaks when asked.
**Next step** (`LessonService.advance`) moves to the next slide without a
model call. Whenever the lesson waits on the student (after Next step, after
going back, or once the tutor's messages are all shown), the source half
shows the slide they are on, even if the tutor showed other slides on the
way. Every other move is one turn
(`LessonService.teach`):

| Move | When | What the tutor is told (`<lesson_turn>`) |
| --- | --- | --- |
| `explain` | The student pressed **Explain** | `prompts/lesson/explain.md`: teach the current step, told which slides they went through on their own since the last explanation |
| `reply` | The student writes | `prompts/lesson/reply.md` (`reply-last.md` on the last step): answer, on this step or by going back to an earlier one |
| `finish` | **Finish the lesson** on the last step | `prompts/lesson/finish.md`: retell the whole story |

Each request (`POST /api/tutor`) is built the same way:

1. **System prompt:** `prompts/tutor.md` with `prompts/modes/teach.md` (how a
   lesson is taught from its plan) and `prompts/chats/main.md` filled in.
2. **First message:** the `<sources>` block (as for planning; for a `reply`,
   the sources ticked "Use in chat") and the plan as a `<lesson_plan>` block,
   including its builds.
3. **The conversation so far.**
4. **The latest message:** on a `reply`, the open page and ticked pages and
   the student's words; then the `<lesson_turn>` block for this move.

**Builds are always announced.** When an `explain` turn reaches a step
on a build, the code adds to its `<lesson_turn>` what the tutor must say
first: on the build's first step, that slides a to b are a build, that they
build on each other and are all about the build's aspect, and how they will be
taught; on its later steps, "part k of n of the build", then what this slide
adds. The Route list in the chat marks those steps "Build · slides a–b:
aspect".

The tutor marks its answer as it writes: `[[STEP 3]]` when it starts step 3
of the plan, and `[[S1/7]]` at the start of each part about slide 7 of
source S1. The server turns these into events (`prompt/answerParts.ts`); the
chat shows each part as its own message marked with its slide, the viewer
turns to that slide, and the plan's position moves to the last step the tutor
started in its answer. The markers never show in the chat.

**Going back.** When a question shows that the real gap is an earlier slide
(in the middle of a build, say), the tutor says so, writes that step's marker
and teaches it from the beginning; the lesson's position moves back to it,
and the student goes on from there with Next step (`prompts/modes/teach.md`,
"Going back").

**One message at a time.** The tutor writes a step (or a reply) as several
short messages in one go, but the chat shows them one at a time: the first
right away, then one more each time the student presses **Continue…**, and
the viewer turns to each message's slide as it is shown. Parts not shown yet
are saved with the chat as `held` (`ChatMessage.held`), so a reload keeps the
place; while the answer is still coming in, Continue shows the next part as
soon as it has started. Explain, Next step and Finish appear only once every
part is shown. If the student writes while parts are still held, those parts are shown
first, above the new message (`ChatService.ask`), so the chat matches what the
tutor knows it has said.

### 5. Cost and caching

The sources and the plan are the same on every turn, so they are cached: the
first request writes them to Claude's prompt cache, later ones read them at a
tenth of the price for 5 minutes after each use. Pictures can't go in a system
prompt, so for Claude the sources and plan open the conversation as its first
message, with the cache breakpoints at their end
(`infrastructure/tutor/claude/anthropicProvider.ts`). In development, every
answer and plan logs its input, cache-write and cache-read tokens to the
server console. A request carries at most 500 pictures; past the limits, the
pages with the least text keep theirs and the prompt says how many went
without.

### 6. Where things are kept, and how changes reach them

| What | Where | When it changes |
| --- | --- | --- |
| Files | Storage, bucket `sources`, `<user id>/<source id>` (cached in IndexedDB) | Never; a file stays as added |
| Each file's reading (text, layouts, builds, picture ids) | Storage, `<user id>/<source id>.reading.json` | Read again when `READING_VERSION` goes up; pictures uploaded again after 6 days |
| Pictures of pages | Claude Files API | Expire after 7 days |
| Chat messages, with which parts are still held | Postgres, `messages` | As the chat goes on |
| Lesson plans, with the check's answers and results | Postgres, `lesson_plans` (and `lesson_step_concepts`) | Made once per session; "Plan the lesson again" in the Route list makes a new one. Plans made before builds or prerequisites were tracked load without them (no check; builds are still announced from the build marks in the sources). |
| Prompts | `prompts/` | Read on every request in development, once at start in production |

### 7. Known limits

- PowerPoint slides are drawn as HTML and pictured through an SVG; Safari
  won't export that, so decks there go as text only. Charts, SmartArt and
  embedded media in decks are not drawn. PDFs work everywhere.
- Builds are only found when the title stays the same; the planner is asked
  to look out for runs the check missed.
- It takes a while before the lesson starts: for a 127-slide lecture with
  seven earlier lectures in the folder, about 15 seconds of reading and about
  5 minutes of planning. Grading the check takes about 20 seconds.
- Planning may run for at most 5 minutes (`maxDuration` in
  `api/tutor/plan`), the most Vercel's Hobby plan allows, so the longest
  lectures can time out there; on Pro it can go back up to 10 minutes.
- Earlier material goes into planning as text only, so a concept taught only
  in a diagram of an earlier lecture may be missed.

## Accounts and data (Supabase)

**Sign-in.** Email and password, through Supabase Auth (passwords never reach our tables). Sign-up sends the first and last name as metadata, and the database's `create_profile` trigger makes the learner's `profiles` row; `sync_profile_email` keeps its email in step with Auth. Learners can change only their own name (`/account`). With email confirmation on (Supabase's default), the confirmation link leads to `/auth/callback`, which signs them in. `proxy.ts` refreshes the session before every request and sends signed-out visitors to `/login?next=…`; every `/api` route also checks the session itself (`forLearner`).

**Schema.** `supabase/migrations/` (working directory `product` for Supabase's GitHub integration):

- `20261021000000_initial_schema.sql`: profiles; folders, sources, sessions (+ `session_sources`), messages, lesson plans; the concept tree and its links; explanations and their concepts and outcomes; characteristics; each learner's knowledge graph (`learner_concepts`); row-level security; the `sources` Storage bucket.
- `20261023000000_learning_server.sql`: learners only read explanations, outcomes, characteristics, concepts and their knowledge graph; the server writes them (service role), so nothing a browser writes can reach the shared library or another learner's tutor. Plus `place_concept_path`, `link_concepts`, `find_explanations`, `rebuild_learner_concepts` (server only) and `learner_standing`.
- `20261024000000_drop_later_check.sql`: outcome signals are a fixed list (`next-step`, `follow-up`, `went-back`, `feedback`); no `later-check`.

Removing a folder removes its sources and sessions; a session, its messages and plan; a source, its place in sessions. Explanations, outcomes and characteristics stay (what was learnt isn't undone), and go with the account. Files in Storage don't cascade, so `SourceService` removes them.

**Learner data.**

| When | What happens | Where |
| --- | --- | --- |
| A plan is made | Each step's concepts and each prerequisite's are placed in the shared tree (reusing nodes whose names match); the lecture's concepts *build on* its prerequisites | `api/tutor/plan`, `ConceptService` |
| The check is judged | One characteristic per answer (`origin = check`, its verdict, the tutor's note) | `api/tutor/check`, `CheckRecordService` |
| A tutor answers | The route signs what it said (a receipt). The browser reports the turn; a quick model judges whether it explained something (concepts, situation, style, language) and how the previous explanation landed. Explanations are kept and linked to their messages | `api/learning/turn`, `ExplanationService`, `prompts/learning/judge.md` |
| Next step / That helped / Still unclear | An outcome for the latest explanation (or that message's). An explanation is shared while its learner's latest outcome is `understood` | `api/learning/outcome` |
| The learner asks | Up to three shared explanations of the step's concepts (or the chat's latest explanation's) go to the tutor as examples to adapt, never copied | `api/tutor`, `find_explanations`, `prompts/learning/shared.md` |
| After any of these | The learner's knowledge graph is worked out again from characteristics and outcomes | `rebuild_learner_concepts` |

Without `SUPABASE_SERVICE_ROLE_KEY` the tutor works as before and none of this is recorded.

**Testing locally.** `npx supabase start` runs Supabase in Docker with every migration; `npx supabase status` prints its URL and keys, and Mailpit (http://127.0.0.1:54324) catches the confirmation emails. `npx supabase db reset` starts the database again from the migrations; `npx supabase stop` stops it.

**Going live.** Apply the migrations to the hosted project (GitHub integration, or `npx supabase link` then `npx supabase db push`), set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` where the app is deployed, and in Authentication → URL Configuration set the Site URL to the app's address and add `https://app.vidya.<domain>/auth/callback` to the redirect URLs. The deployment must include `../auth` (build from the repository, with `product` as the app's folder).

## Architecture

```
src/
  core/            Domain. Plain TypeScript: no React, no browser APIs.
    folder/          Folder (immutable entity), FolderKind (strategy + registry; a kind can be beta)
    source/          Source (abstract) → FileSource, LinkSource, NoteSource; SourceType codecs
    study/           StudySession; SessionKind (Lesson, Tutorial), each with its SessionModes
                     (Lesson: SelfStudy, Teach; Tutorial: one mode)
    chat/            ChatMessage, ChatThread (Main, Notes), Tutor (interface)
    lesson/          LessonPlan: a "Teach me the lesson" route (steps, skipped slides, builds)
    learning/        Concept paths, explanations, outcomes: the vocabulary of learner data
    session/         Session / User (interface) — the signed-in user, not a study session
    shared/          Registry<T>, Codec<T,S>, ids, validation
  application/     Use cases. Depends only on core and on ports.ts.
    ports.ts         Repository<T>, BlobStore, ChangeFeed, LearningLog: the interfaces infrastructure implements
    FolderService, SourceService, StudySessionService, ChatService, AccountService
    LessonService    Plans a "Teach me the lesson" session, then teaches it turn by turn
    learning/        Server only: ConceptService, ExplanationService, CheckRecordService,
                     and their ports (LearningStore, ConceptTree, TurnJudge)
  infrastructure/  Implementations of the ports.
    auth/            Supabase config, server helpers (learner and service-role clients),
                     forLearner (the API routes' session check), SupabaseSession
    supabase/        SupabaseRepository<T,S> and one repository per table
    learning/        SupabaseLearningStore, ClaudeTurnJudge, answer receipts,
                     RemoteLearningLog (browser side); server.ts is their composition root
    storage/         KeyValueStore (localStorage, for preferences only), ChangeBus (observer)
    blobs/           SupabaseBlobStore, CachedBlobStore (decorator), IndexedDbBlobStore, MemoryBlobStore
    tutor/           The tutor: RemoteTutor (browser side), SourceTextReader (what it sees of
                     each source), wire.ts (what browser and server send), prompt/ (prompt
                     building, plan schema, page and step markers), claude/ (the Claude
                     API), providers.ts, models.ts; OfflineTutor for running without an API
  lib/
    page-viewer/     Reads paged documents: PagedDocument + a DocumentLoader per format (pdf.js
                     for PDFs, JSZip for .pptx), PageViewer, PageThumbnails; per page its text,
                     a picture (snapshot.ts) and its layout (layout.ts, pdfFeatures.ts).
                     Depends on nothing else in the app, so it can become its own package.
  ui/
    di/container.ts  THE composition root: the only file that picks implementations
    di/AppProvider   Makes the container available to React
    hooks/           useLiveQuery (re-reads on data changes), useAction (pending/error)
    primitives/      Dialog, Field, Toggle, ChoiceCards, Icon, ConfirmDialog, …
    shell/           TopBar, Logo
    features/        dashboard, folder, sources, workstation
  app/             Next.js routes. Thin: each one renders a feature view.
    (auth)/          /login, /signup — no workspace, no container
    (app)/           Every workspace page; its layout checks the learner on the server
    auth/callback/   Where the link in a confirmation email leads
    api/tutor/       The tutor's server side: route.ts (answers), plan/ (a lesson's plan),
                     check/ (judges the prerequisite check), images/ (uploads pictures
                     of pages). The API key never leaves it.
    api/learning/    turn/ (keeps an answer as an explanation), outcome/ (next step, feedback)
  proxy.ts         Before every request: refreshes the session, sends signed-out visitors to /login
```

How the SOLID principles show up:

- **Single responsibility.** Entities hold rules, services hold use cases, repositories hold persistence, and views hold presentation. Every source of state change goes through a service.
- **Open/closed.** Folder kinds, session kinds and modes, chat threads and source types are strategies held in a `Registry`. The UI asks for capabilities (`folder.supportsSessions`, `kind.beta`, `mode.tutorLeads`, `presenterFor(source)`) instead of switching on ids.
- **Liskov substitution.** Every `Source` subclass works wherever a `Source` is expected: lists, pickers, the explorer, tabs.
- **Interface segregation.** Each repository interface adds only the one query its collection needs (`inFolder`, `inThread`). `Tutor` and `Session` are one method each.
- **Dependency inversion.** Services depend on `ports.ts`, never on Supabase, localStorage or IndexedDB; the learning services depend on `application/learning/ports.ts`. Views get services from the container and never construct them.

## Extending it

- **Set up the tutor:** copy `.env.example` to `.env.local` and add `ANTHROPIC_API_KEY`. The chat's model picker then offers the Claude models; set `TUTOR_DEFAULT_MODEL` to change the main teacher model.
- **Change what the tutor is told:** edit the files in `prompts/` (see `prompts/README.md`). `tutor.md` is the main system prompt, the same for every model; `modes/teach.md` is how "Teach me the lesson" is taught. In development, `POST /api/tutor?preview` returns the assembled prompt without calling a model.
- **Move storage to another backend:** implement the interfaces in `application/ports.ts` (keeping their cascade rules) and swap them in the container. No service or view changes.
- **Add a session kind or mode** (e.g. exam revision): implement `SessionKind` with its `modes` and register it in `sessionKinds`, or add a `SessionMode` to an existing kind. It appears in the start-session dialog automatically; a kind with one mode skips the mode question.
- **Add a default chat:** implement `ChatThread` and register it in `chatThreads`. Every new session opens with it as a tab.
- **Add a folder kind:** implement `FolderKind` with its `capabilities` and register it in `folderKinds`. Set `beta: true` to show it without letting folders of that kind be created.
- **Ship self-learning projects:** give `SelfLearningProject` the capabilities it needs and set `beta: false`.
- **Read another paged format** (e.g. .docx, .key): implement `DocumentLoader` / `PagedDocument` in `lib/page-viewer` and add it to `documentLoaders`. The workstation, the menu's thumbnails and the chat focus pick it up.
- **Add a tutor model:** add it to `TUTOR_MODELS` in `infrastructure/tutor/models.ts` (and its settings in its provider). Models appear in the chat's model picker when their provider's API key is set.
- **Add a model provider** (e.g. another company's API): implement `TutorProvider` in `infrastructure/tutor/providers.ts` with its own key from the environment, register it in `tutorProviders`, and list its models in `TUTOR_MODELS`. Its prompt's sources are text and image parts; `uploadImage` is optional (without it, pictures come inline).
- **Give the tutor the page:** `TutorRequest.focus` carries the open source, the page or slide and its text whenever that source is in context.
- **What the tutor sees of a source:** `infrastructure/tutor/SourceTextReader.ts` reads every page's text and, for pages that are more than plain text (`PagedDocument.layouts()`, rule in `lib/page-viewer/layout.ts`), a picture (`PagedDocument.image`, a JPEG of at most 1280 px), uploaded once through `POST /api/tutor/images` to the Claude Files API. The result is saved next to the file, so each file is read once. A new page format implements `text()`, `image()` and `layouts()`.
- **Add a source type** (e.g. YouTube video): subclass `Source`, add a `SourceType` codec to `sourceTypes`, and add a presenter (icon + preview) to `ui/features/sources/presenters.tsx`.
