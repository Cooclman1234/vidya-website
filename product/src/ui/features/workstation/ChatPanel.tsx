"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ChatMessage } from "@/core/chat/ChatMessage";
import type { ChatThread } from "@/core/chat/ChatThread";
import { describeLocation, type FocusMark, type SourceFocus } from "@/core/chat/SourceFocus";
import type { TutorAnswerPart, TutorModel } from "@/core/chat/Tutor";
import type { Source } from "@/core/source/Source";
import type { StudySession } from "@/core/study/StudySession";
import { useApp } from "../../di/AppProvider";
import { useAction } from "../../hooks/useAction";
import { useLiveQuery } from "../../hooks/useLiveQuery";
import { Icon } from "../../primitives/Icon";
import { Loading } from "../../primitives/StatusBlock";
import { formatTime } from "../../format";
import s from "./ChatPanel.module.css";

/**
 * One of the session's chats (the main lesson/tutorial chat, or extra
 * notes), and the box to ask in. Inactive chats stay mounted but hidden, so a
 * half-written message survives switching tabs.
 *
 * Every question carries the page the learner has open and the pages they
 * ticked, and is marked with them. The tutor answers in parts, one message
 * per page it explains; as each part starts, the source half turns to its
 * page. Clicking any page mark opens that page again.
 */
export function ChatPanel({
  session,
  thread,
  context,
  sources,
  focus,
  onJump,
  onTutorShows,
  attached,
  onToggleAttached,
  onSent,
  models,
  model,
  onModelChange,
  active,
}: {
  session: StudySession;
  thread: ChatThread;
  /** Sources currently in context. */
  context: readonly Source[];
  /** All of the session's sources. */
  sources: readonly Source[];
  /** What is open in the source half. */
  focus: SourceFocus | null;
  /** The learner clicked a page mark. */
  onJump: (mark: FocusMark) => void;
  /** A part of the tutor's answer starts, about this page. */
  onTutorShows: (mark: FocusMark) => void;
  /** Pages ticked to go with the next question. */
  attached: readonly FocusMark[];
  onToggleAttached: (mark: FocusMark) => void;
  /** The question went out, with the ticked pages. */
  onSent: () => void;
  /** Every model the tutor knows, and the one that will answer. */
  models: readonly TutorModel[];
  model: TutorModel | null;
  onModelChange: (id: string) => void;
  active: boolean;
}) {
  const app = useApp();
  const [draft, setDraft] = useState("");
  /** The tutor's answer so far, part by part, while it streams in. */
  const [live, setLive] = useState<readonly TutorAnswerPart[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  /** How many parts of the streaming answer have turned the viewer already. */
  const shown = useRef(0);

  const history = useLiveQuery(
    ["messages"],
    ({ chat }) => chat.history(session.id, thread.id),
    [session.id, thread.id],
  );
  const total = sources.length;
  const byId = new Map(sources.map((x) => [x.id, x]));
  const titleOf = (id: string) => byId.get(id)?.title;
  // The open page only counts while its source is in context.
  const looking = focus && context.some((x) => x.id === focus.sourceId) ? focus : null;

  const ask = useAction(async (question: string) => {
    const pointing = attached.flatMap((mark) => {
      const source = byId.get(mark.sourceId);
      return source && mark.location ? [{ source, location: mark.location }] : [];
    });
    setLive([]);
    shown.current = 0;
    onSent();
    try {
      await app.chat.ask(
        {
          session,
          threadId: thread.id,
          question,
          context,
          focus: looking,
          attached: pointing,
          modelId: model?.id,
        },
        setLive,
      );
    } finally {
      setLive([]);
    }
  });

  // Turn the source half to each new part's page as the part starts.
  useEffect(() => {
    const marked = live.filter((part) => part.shows);
    if (marked.length > shown.current) {
      shown.current = marked.length;
      onTutorShows(marked[marked.length - 1].shows!);
    }
  }, [live, onTutorShows]);

  const count = history.data?.length ?? 0;
  useEffect(() => {
    if (!active) return;
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [count, ask.pending, active]);

  // Follow a streaming answer down, unless the learner has scrolled up to read.
  useEffect(() => {
    const el = scroller.current;
    if (!el || live.length === 0) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 160) el.scrollTop = el.scrollHeight;
  }, [live]);

  // Grow with the text, up to a limit.
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [draft]);

  const send = () => {
    const question = draft.trim();
    if (!question || ask.pending) return;
    setDraft("");
    void ask.run(question);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const modelLabel = (id: string | null) => (id ? (models.find((m) => m.id === id)?.label ?? id) : undefined);

  return (
    <div className={s.chat} role="tabpanel" hidden={!active}>
      <div ref={scroller} className={s.scroll}>
        <div className={s.thread}>
          {history.status === "loading" && <Loading label="Loading chat" />}
          {history.data?.map((message) => (
            <Message
              key={message.id}
              message={message}
              tutorName={app.chat.tutorName}
              modelLabel={modelLabel(message.modelId)}
              titleOf={titleOf}
              onJump={onJump}
            />
          ))}
          {ask.pending &&
            (live.length === 0 ? (
              <div className={`${s.message} ${s.tutor}`} aria-live="polite" aria-busy="true">
                <span className={s.who}>{app.chat.tutorName}</span>
                <span className={s.thinking} aria-label="Thinking">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            ) : (
              live.map((part, i) => (
                <div key={i} className={`${s.message} ${s.tutor}`} aria-live="polite" aria-busy="true">
                  <header className={s.meta}>
                    <span className={s.who}>{app.chat.tutorName}</span>
                    {part.shows && <PageMark mark={part.shows} title={titleOf(part.shows.sourceId)} onJump={onJump} />}
                  </header>
                  {part.text && <div className={s.text}>{part.text}</div>}
                </div>
              ))
            ))}
        </div>
      </div>

      <form
        className={s.composer}
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className={s.contextRow}>
          <span className={s.contextLabel}>Answering from</span>
          {context.length === 0 ? (
            <span className={s.contextNone}>no sources — tick “Use in chat” on one</span>
          ) : (
            <span className={s.contextList}>
              {context.length === total && total > 1
                ? `all ${total} ${session.kind.label.toLowerCase()} sources`
                : context.map((x) => x.title).join(", ")}
            </span>
          )}
          {looking && (
            <span className={s.looking} title="The page open on the left goes with your question">
              {looking.location && `${describeLocation(looking.location)} · `}
              {titleOf(looking.sourceId)}
            </span>
          )}
        </div>
        {attached.length > 0 && (
          <div className={s.attachedRow}>
            <span className={s.contextLabel}>Pointing at</span>
            <ul className={s.attachedList}>
              {attached.map((mark) => (
                <li key={`${mark.sourceId}:${mark.location?.number}`} className={s.attachedChip}>
                  <button
                    type="button"
                    className={s.attachedOpen}
                    onClick={() => onJump(mark)}
                    title={`Open it: ${titleOf(mark.sourceId) ?? ""}`}
                  >
                    {mark.location && `${describeLocation(mark.location)} · `}
                    {titleOf(mark.sourceId)}
                  </button>
                  <button
                    type="button"
                    className={s.attachedRemove}
                    onClick={() => onToggleAttached(mark)}
                    aria-label={`Remove ${mark.location ? describeLocation(mark.location) : "page"} from this message`}
                  >
                    <Icon name="close" size={11} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className={s.box}>
          <textarea
            ref={input}
            className={s.input}
            rows={1}
            placeholder={thread.placeholder(session)}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label={`Message ${thread.label(session)}`}
          />
          <button type="submit" className={s.send} disabled={!draft.trim() || ask.pending} aria-label="Send">
            <Icon name="send" size={16} />
          </button>
        </div>
        <div className={s.foot}>
          <p className={s.hint}>
            Enter to send · Shift + Enter for a new line
            {ask.error && <span className="error-text"> · {ask.error}</span>}
          </p>
          {models.length > 0 && (
            <label className={s.model} title={model?.description ?? "No model is set up: add an API key to .env.local"}>
              <span className={s.modelLabel}>Model</span>
              <select
                className={s.modelSelect}
                aria-label="Model the tutor answers with"
                value={model?.id ?? ""}
                onChange={(e) => onModelChange(e.target.value)}
                disabled={ask.pending}
              >
                {!model && (
                  <option value="" disabled>
                    None set up
                  </option>
                )}
                {models.map((m) => (
                  <option key={m.id} value={m.id} disabled={!m.available} title={m.description}>
                    {m.available ? m.label : `${m.label} (needs API key)`}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </form>
    </div>
  );
}

function Message({
  message,
  tutorName,
  modelLabel,
  titleOf,
  onJump,
}: {
  message: ChatMessage;
  tutorName: string;
  /** For a tutor's answer: the model that wrote it. */
  modelLabel?: string;
  /** A source's title, if it is still in the session. */
  titleOf: (id: string) => string | undefined;
  onJump: (mark: FocusMark) => void;
}) {
  const tutor = message.role === "tutor";
  // A question's open page, or the page a part of an answer is about.
  const mark = message.focus && titleOf(message.focus.sourceId) ? message.focus : null;
  const pointed = message.attached.filter((m) => titleOf(m.sourceId));
  return (
    <article className={`${s.message} ${tutor ? s.tutor : s.learner}`}>
      <header className={s.meta}>
        <span className={s.who}>{tutor ? tutorName : "You"}</span>
        <time className={s.time} dateTime={message.createdAt.toISOString()}>
          {formatTime(message.createdAt)}
        </time>
        {tutor && modelLabel && <span className={s.time}>· {modelLabel}</span>}
        {mark && <PageMark mark={mark} title={titleOf(mark.sourceId)} onJump={onJump} />}
      </header>
      {pointed.length > 0 && (
        <p className={s.pointed}>
          <span className={s.pointedLabel}>Pointing at</span>
          {pointed.map((m) => (
            <PageMark key={`${m.sourceId}:${m.location?.number}`} mark={m} title={titleOf(m.sourceId)} onJump={onJump} />
          ))}
        </p>
      )}
      <div className={s.text}>{message.body}</div>
    </article>
  );
}

/** "Slide 4 · Lecture 3": opens that page on the left. */
function PageMark({ mark, title, onJump }: { mark: FocusMark; title?: string; onJump: (mark: FocusMark) => void }) {
  return (
    <button
      type="button"
      className={s.mark}
      onClick={() => onJump(mark)}
      title={`Open ${mark.location ? describeLocation(mark.location).toLowerCase() + " of " : ""}“${title ?? ""}”`}
    >
      {mark.location && `${describeLocation(mark.location)} · `}
      {title}
    </button>
  );
}
