# Vidya — workspace

The signed-in product behind the landing site, for students following university courses: the dashboard, course folders, folder sources, lesson and tutorial sessions, and the session workstation. It uses the same stack and design system as the landing site: Next.js 16, React 19, TypeScript, CSS Modules, Hanken Grotesk, ultramarine on paper, no rounding, no shadows.

It lives in `product/` inside the landing site's repository but is a separate app: its own dependencies, build and deployment, on its own subdomain (`app.vidya.<domain>`). The landing site's **Log in** link points here. `next.config.ts` pins this folder as the build root so the two never mix.

Authentication is not built yet. A demo session stands in for the signed-in user.

```bash
npm install
npm run dev        # http://localhost:3100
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

Everything is stored in the browser for now: records in `localStorage`, file contents in IndexedDB. The tutor is an `OfflineTutor` that says it isn't connected yet and names the sources a real answer would use.

## Architecture

```
src/
  core/            Domain. Plain TypeScript: no React, no browser APIs.
    folder/          Folder (immutable entity), FolderKind (strategy + registry; a kind can be beta)
    source/          Source (abstract) → FileSource, LinkSource, NoteSource; SourceType codecs
    study/           StudySession; SessionKind (Lesson, Tutorial), each with its SessionModes
                     (Lesson: SelfStudy, Teach; Tutorial: one mode)
    chat/            ChatMessage, ChatThread (Main, Notes), Tutor (interface)
    session/         Session / User (interface) — the signed-in user, not a study session
    shared/          Registry<T>, Codec<T,S>, ids, validation
  application/     Use cases. Depends only on core and on ports.ts.
    ports.ts         Repository<T>, BlobStore, ChangeFeed: the interfaces infrastructure implements
    FolderService, SourceService, StudySessionService, ChatService
  infrastructure/  Implementations of the ports.
    storage/         KeyValueStore (localStorage / memory), ChangeBus (observer)
    repositories/    StoredRepository<T,S>, a generic repository over any KeyValueStore
    blobs/           IndexedDbBlobStore, MemoryBlobStore
    tutor/           OfflineTutor
    DemoSession
  lib/
    page-viewer/     Reads paged documents: PagedDocument + a DocumentLoader per format (pdf.js
                     for PDFs, JSZip for .pptx), PageViewer, PageThumbnails. Depends on nothing
                     else in the app, so it can become its own package.
  ui/
    di/container.ts  THE composition root: the only file that picks implementations
    di/AppProvider   Makes the container available to React
    hooks/           useLiveQuery (re-reads on data changes), useAction (pending/error)
    primitives/      Dialog, Field, Toggle, ChoiceCards, Icon, ConfirmDialog, …
    shell/           TopBar, Logo
    features/        dashboard, folder, sources, workstation
  app/             Next.js routes. Thin: each one renders a feature view.
```

How the SOLID principles show up:

- **Single responsibility.** Entities hold rules, services hold use cases, repositories hold persistence, and views hold presentation. Every source of state change goes through a service.
- **Open/closed.** Folder kinds, session kinds and modes, chat threads and source types are strategies held in a `Registry`. The UI asks for capabilities (`folder.supportsSessions`, `kind.beta`, `mode.tutorLeads`, `presenterFor(source)`) instead of switching on ids.
- **Liskov substitution.** Every `Source` subclass works wherever a `Source` is expected: lists, pickers, the explorer, tabs.
- **Interface segregation.** Each repository interface adds only the one query its collection needs (`inFolder`, `inThread`). `Tutor` and `Session` are one method each.
- **Dependency inversion.** Services depend on `ports.ts`, never on localStorage or IndexedDB. Views get services from the container and never construct them.

## Extending it

- **Set up the tutor:** copy `.env.example` to `.env.local` and add `ANTHROPIC_API_KEY`. The chat's model picker then offers the Claude models; set `TUTOR_DEFAULT_MODEL` to change the main teacher model.
- **Change what the tutor is told:** edit the files in `prompts/` (see `prompts/README.md`). `tutor.md` is the main system prompt, the same for every model; `modes/teach.md` is how "Teach me the lesson" is taught. In development, `POST /api/tutor?preview` returns the assembled prompt without calling a model.
- **Add authentication:** implement `Session` and swap it for `DemoSession` in the container.
- **Move storage to a server:** implement the interfaces in `application/ports.ts` against your API and swap them in the container. No service or view changes.
- **Add a session kind or mode** (e.g. exam revision): implement `SessionKind` with its `modes` and register it in `sessionKinds`, or add a `SessionMode` to an existing kind. It appears in the start-session dialog automatically; a kind with one mode skips the mode question.
- **Add a default chat:** implement `ChatThread` and register it in `chatThreads`. Every new session opens with it as a tab.
- **Add a folder kind:** implement `FolderKind` with its `capabilities` and register it in `folderKinds`. Set `beta: true` to show it without letting folders of that kind be created.
- **Ship self-learning projects:** give `SelfLearningProject` the capabilities it needs and set `beta: false`.
- **Read another paged format** (e.g. .docx, .key): implement `DocumentLoader` / `PagedDocument` in `lib/page-viewer` and add it to `documentLoaders`. The workstation, the menu's thumbnails and the chat focus pick it up.
- **Add a tutor model:** add it to `TUTOR_MODELS` in `infrastructure/tutor/models.ts` (and its settings in its provider). Models appear in the chat's model picker when their provider's API key is set.
- **Add a model provider** (e.g. another company's API): implement `TutorProvider` in `infrastructure/tutor/providers.ts` with its own key from the environment, register it in `tutorProviders`, and list its models in `TUTOR_MODELS`.
- **Give the tutor the page:** `TutorRequest.focus` carries the open source, the page or slide and its text whenever that source is in context.
- **Add a source type** (e.g. YouTube video): subclass `Source`, add a `SourceType` codec to `sourceTypes`, and add a presenter (icon + preview) to `ui/features/sources/presenters.tsx`.
