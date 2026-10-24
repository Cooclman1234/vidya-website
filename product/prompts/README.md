# Tutor prompts

These files are the tutor's system prompt. They are plain text (Markdown is
fine) and are the same for every model: whichever model you pick, or make the
default, is given exactly these instructions.

Edit them and ask again: in development they are read fresh on every
question, so no restart is needed. In production they are read once.

## How they fit together

```
tutor.md                    the main prompt, sent with every question
  {{mode_instructions}}  <- modes/<mode id>.md   how this kind of session runs
  {{chat_instructions}}  <- chats/<chat id>.md   what this chat is for
```

| File | Used when |
| --- | --- |
| `modes/teach.md` | Lesson, **Teach me the lesson**: how a lesson is taught from its plan |
| `lesson/plan.md` | Lesson, **Teach me the lesson**: the system prompt for working out the plan (the red thread, and what the lecture builds on), before the lesson starts |
| `lesson/plan-request.md` | The request that goes with it |
| `lesson/check.md` | The system prompt for judging one of the student's answers to the prerequisite questions, with feedback for them |
| `lesson/explain.md` | The student read a slide and pressed Explain |
| `lesson/reply.md`, `lesson/reply-last.md` | The student wrote a message (on the last step: `reply-last`) |
| `lesson/finish.md` | The student pressed Finish on the last step |
| `modes/self-study.md` | Lesson, **Study it myself** |
| `modes/tutorial.md` | Tutorial |
| `chats/main.md` | The lesson or tutorial chat |
| `chats/notes.md` | The Extra notes chat |
| `learning/shared.md` | With a question, when explanations that worked for other students are given to the tutor as examples (`<shared_explanations>`): how to use them |
| `learning/judge.md` | After each answer, for a quick model: whether the answer explained something (what, for which trouble, how), and how the explanation before it landed |

The file name is the mode's or chat's id in the code (`SessionKind.ts`,
`ChatThread.ts`). A new mode or chat without a file here simply gets no
extra instructions.

## Placeholders

Any file can use these; they are replaced before the prompt is sent.

| Placeholder | Becomes |
| --- | --- |
| `{{session_title}}` | The session's title, e.g. Week 3 review |
| `{{session_kind}}` | lesson or tutorial |
| `{{mode_name}}` | e.g. Teach me the lesson |
| `{{mode_summary}}` | The mode's one-line description |
| `{{chat_name}}` | e.g. Lesson chat |
| `{{mode_instructions}}` | The mode file (only in `tutor.md`) |
| `{{chat_instructions}}` | The chat file (only in `tutor.md`) |

## What is added after the prompt

The code adds, after these instructions and in this order: the session's
sources (in a `<sources>` block, each source with a key like `S1`), the
conversation so far, and with the student's latest message the page they have
open (`<open_page>`) and the pages they ticked (`<attached_pages>`). You can
refer to those blocks by name here.

In `<sources>`, every page of a PDF or slide deck comes as its extracted
text. Pages that are more than plain text also come with a picture, right
after their opening tag (`<slide number="4">`). The rule is strict
(`src/lib/page-viewer/layout.ts`): a page is text only when it is plain lines
of text running down from the left, in one colour, with nothing drawn on it
but the template every page shares (logo, footer, page number). A picture, a
diagram, a table, a shape or box, a highlight, coloured words, text side by
side or text placed off to the right all get a picture. The prompts tell the
model to trust the picture where the extracted text is garbled.

The browser works this out once per file and saves it next to the file
(Supabase Storage, `<user id>/<source id>.reading.json`, with a copy in IndexedDB): each page's text, whether it needs a
picture and why, and the picture's upload id. Pictures are JPEGs at most
1280 px on the long side (about 1,200 tokens for a 16:9 slide), up to 150 per
source and 500 per request; past that, the pages with the least text get
them and the prompt says how many went without. They are uploaded through
`POST /api/tutor/images` to the Claude Files API, expire after 7 days, and are
uploaded again after 6. If the upload fails, they are sent inline instead.
Pictures can't go in a system prompt, so for Claude the sources (and a
lesson's plan) open the conversation as its first message, with the cache
breakpoints at their end; in development, every answer logs its `cache read`
tokens to the server console.

Repeated design doesn't count either: artwork that comes back on slides spread
through the deck (e.g. every section's title slide) and small icons are
ignored, so section title slides that differ only in their text go as text.

Builds: decks exported to PDF put each animation step on its own slide. Runs
of slides with the same title that add to the slide before, or show the same
diagram again, are marked in `<sources>` with `build="first-last"` on each of
their slides. The plan (`lesson/plan.md`, "Builds") decides per build whether
to walk it step by step or teach it once on its last slide, and the plan keeps
each build with the one aspect it is about. The student is always told: when a
lesson step reaches a build, its `<lesson_turn>` tells the tutor to say that
slides a to b build on each other and are all about that aspect (and, on later
steps of the build, which part of it this is), and the Route list marks those
steps "Build · slides a–b: aspect". Outside a lesson, `tutor.md` asks the same
whenever the tutor explains a build slide. `modes/teach.md` says how to teach
a build either way.

PowerPoint slides are drawn as HTML, and pictured through an SVG; Safari
won't export that, so there decks go as text only. PDFs work everywhere.

## Teach me the lesson: the plan, then slide by slide

The whole flow (planning screen, the check and its review, reading each
slide first, Explain / Next step, going back) is described in the main README
under "Teach me the lesson: how it works". The prompt side:

When a "Teach me the lesson" session opens without a plan, the app first
works one out (`POST /api/tutor/plan`) from every page of every source in the
session, whether or not it is ticked "Use in chat", and from the rest of the
course folder (text only, in an `<earlier_material>` block with keys `E1`,
`E2`, …) for what the lecture builds on. The model thinks hard
about it (high effort) and answers in a fixed JSON shape
(`src/infrastructure/tutor/prompt/planSchema.ts`: the route, the slides left
out, the builds with the aspect each is about, and the prerequisites with
their questions); meanwhile the chat shows the planning screen, with one
sentence on what it is doing, taken from its thinking. The plan is stored with
the session and shown as the route at the top of the lesson chat. Before the
first slide, the student answers the prerequisite questions and goes
through them one by one with feedback (`lesson/check.md` judges each answer
and writes the feedback).

Every lesson turn after that gets the plan in a `<lesson_plan>` block after the
sources, and ends with a `<lesson_turn>` block from `lesson/<move>.md`, which
says which step the lesson is on. These placeholders work in the `lesson/`
turn files:

| Placeholder | Becomes |
| --- | --- |
| `{{step_number}}`, `{{step_count}}` | The step this turn is about (1-based), and how many there are |
| `{{step_title}}` | Its title from the plan |
| `{{next_step_number}}`, `{{next_step_title}}` | The step after it (empty on the last step) |

When the model starts a step it writes `[[STEP 3]]` on its own line, before
the slide's marker; the app then moves the lesson to that step (also back,
when it goes back to an earlier slide). The marker never shows in the chat.
A slide marker without a step marker is a look back (`teach.md`, "Looking
back"): the viewer turns to that slide and stays there once the answer ends,
but the lesson stays on its step, and the chat offers a way back to its slide.
The `explain` turn also gets a note on the slides the student went through on
their own, added by the code (`composePrompt.ts`).

## Page markers

When the model starts a line with a marker like `[[S1/4]]` (source S1, page
4), the app starts a new chat message there, marks it with that page, and
turns the viewer to it. `tutor.md` tells the model how to use them, under
"Showing pages while you explain". The markers themselves never show in the
chat. If you rename or remove that section, the model stops moving the viewer.
