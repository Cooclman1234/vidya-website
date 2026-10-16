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
| `modes/teach.md` | Lesson, **Teach me the lesson** |
| `modes/self-study.md` | Lesson, **Study it myself** |
| `modes/tutorial.md` | Tutorial |
| `chats/main.md` | The lesson or tutorial chat |
| `chats/notes.md` | The Extra notes chat |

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
sources (every page's text, in a `<sources>` block, each source with a key
like `S1`), the conversation so far, and with the student's latest message the
page they have open (`<open_page>`) and the pages they ticked
(`<attached_pages>`). You can refer to those blocks by name here.

## Page markers

When the model starts a line with a marker like `[[S1/4]]` (source S1, page
4), the app starts a new chat message there, marks it with that page, and
turns the viewer to it. `tutor.md` tells the model how to use them, under
"Showing pages while you explain". The markers themselves never show in the
chat. If you rename or remove that section, the model stops moving the viewer.
