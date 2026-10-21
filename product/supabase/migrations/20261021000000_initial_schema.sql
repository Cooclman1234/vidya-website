-- Vidya's data, moved out of the browser (localStorage + IndexedDB).
--
-- Each table mirrors one repository collection; nested parts of a record
-- (plan steps, focus marks, the prerequisite check) are jsonb because they
-- are always read whole. Ids stay text, as the app makes them ("src_…").
-- File bytes and their readings live in the `sources` Storage bucket.
--
-- Passwords are not stored here: Supabase Auth keeps them, hashed, in
-- auth.users. Every row belongs to a profile, and a profile is made for each
-- new auth user by the trigger below.
--
-- Concepts are shared by every learner; what a learner knows of them is not
-- (see characteristics). Explanations are a learner's own until they have
-- worked for them; then they are shared, so that what worked for one student
-- can help the next, and stay in the library if that student leaves.

-- ---------------------------------------------------------------------------
-- Learners
-- ---------------------------------------------------------------------------

create table profiles (
  id         uuid primary key references auth.users on delete cascade,
  first_name text not null default '',
  last_name  text not null default '',
  email      text not null,                  -- a copy of auth.users.email, kept in sync below
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Sign-up passes the names as user metadata:
-- supabase.auth.signUp({ email, password, options: { data: { first_name, last_name } } })
create function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, first_name, last_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', '')
  );
  return new;
end $$;

create trigger create_profile after insert on auth.users
  for each row execute function public.create_profile();

create function public.sync_profile_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email, updated_at = now() where id = new.id;
  return new;
end $$;

create trigger sync_profile_email after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.sync_profile_email();

-- ---------------------------------------------------------------------------
-- Study material
-- ---------------------------------------------------------------------------

create table folders (
  id          text primary key,
  user_id     uuid not null default auth.uid() references profiles on delete cascade,
  name        text not null,
  description text not null default '',
  kind        text not null,                 -- 'university-course' | 'self-learning'
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table sources (
  id         text primary key,
  user_id    uuid not null default auth.uid() references profiles on delete cascade,
  folder_id  text not null references folders on delete cascade,
  type       text not null check (type in ('file', 'link', 'note')),
  title      text not null,
  added_at   timestamptz not null default now(),
  file_name  text,                           -- file
  mime_type  text,
  size_bytes bigint,
  url        text,                           -- link
  body       text,                           -- note
  check (
    (type = 'file' and file_name is not null and size_bytes is not null) or
    (type = 'link' and url is not null) or
    (type = 'note' and body is not null)
  )
);
create index on sources (folder_id, added_at desc);

create table sessions (
  id         text primary key,
  user_id    uuid not null default auth.uid() references profiles on delete cascade,
  folder_id  text not null references folders on delete cascade,
  title      text not null,
  kind       text not null,                  -- 'lesson' | 'tutorial'
  mode       text not null,                  -- 'self-study' | 'teach' | 'tutorial'
  created_at timestamptz not null default now()
);
create index on sessions (folder_id, created_at desc);

-- Replaces sessions.sourceIds: removing a source drops it from its sessions.
create table session_sources (
  session_id text not null references sessions on delete cascade,
  source_id  text not null references sources on delete cascade,
  user_id    uuid not null default auth.uid() references profiles on delete cascade,
  position   int  not null,
  primary key (session_id, source_id)
);
create index on session_sources (source_id);

-- ---------------------------------------------------------------------------
-- Concepts: one tree of everything that can be understood, shared by all
-- learners. A concept is one idea that one question can check ("what an
-- estimator is"), and lives in exactly one place in the tree, at any depth:
--
--   Statistics › Parameter estimation › Estimator: what it is
--   Statistics › Parameter estimation › Maximum likelihood › Why we maximise the likelihood
--
-- Ideas used across branches are connected by concept_links, not copied.
-- Only the server writes concepts: it walks the tutor's proposed path down
-- the tree and reuses every node that already matches, so "Stats" and
-- "Statistics" don't become two branches.
-- ---------------------------------------------------------------------------

create table concepts (
  id         uuid primary key default gen_random_uuid(),
  parent_id  uuid references concepts on delete restrict,   -- null for a top level, e.g. 'Statistics'
  name       text not null,                                  -- e.g. 'Maximum likelihood estimation'
  definition text not null,                                  -- one sentence: what you know once you understand it
  created_at timestamptz not null default now(),
  check (parent_id is distinct from id)
  -- later: embedding vector(…) of name + definition, for matching (pgvector)
);
create unique index on concepts (parent_id, lower(name)) nulls not distinct;

-- A concept can't end up under itself: walking up from its new parent must
-- never reach it, or every walk up the tree would go round forever. (Loops
-- between concepts belong in concept_links, which allows them.)
create function public.check_concept_parent() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.parent_id is not null and exists (
    with recursive up as (
      select c.id, c.parent_id from public.concepts c where c.id = new.parent_id
      union
      select c.id, c.parent_id from public.concepts c join up on c.id = up.parent_id
    )
    select 1 from up where up.id = new.id
  ) then
    raise exception 'A concept can''t be placed under itself or under one of its own sub-concepts.';
  end if;
  return new;
end $$;

create trigger check_concept_parent before insert or update of parent_id on concepts
  for each row execute function public.check_concept_parent();

-- The knowledge graph's edges, across branches of the tree. 'builds-on' has
-- a direction (from needs to); 'related' has none, and is stored once, the
-- smaller id first. The graph has cycles, as intertwined ideas do: walks
-- over it keep the concepts they have visited (Postgres' CYCLE clause on a
-- recursive query), so none is visited twice.
create table concept_links (
  from_id    uuid not null references concepts on delete cascade,
  to_id      uuid not null references concepts on delete cascade,
  kind       text not null check (kind in ('builds-on', 'related')),
  created_at timestamptz not null default now(),
  primary key (from_id, to_id, kind),
  check (from_id <> to_id),
  check (kind <> 'related' or from_id < to_id)
);
create index on concept_links (to_id);

-- ---------------------------------------------------------------------------
-- Explanations: one row per explaining tutor turn (or per concept, when a
-- turn explains two), in any chat and any mode. The text is copied out of
-- the messages, which stay private and go with their session; with what it
-- needs to be found again for the same concept and the same trouble.
-- ---------------------------------------------------------------------------

create table explanations (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid default auth.uid() references profiles on delete set null,  -- who it was written for; null once they left (shared ones stay)
  session_id text references sessions on delete set null,
  based_on   uuid references explanations on delete set null,  -- the earlier explanation it was adapted from
  situation  text not null,                  -- the trouble, in general terms, e.g. 'confuses an estimator with the estimate'
  material   text,                           -- what the slide or source already said, in short: the explanation is another angle on it
  taught_in  text,                           -- where it came up, e.g. 'Lecture 4 — Maximum likelihood'
  style      text,                           -- 'analogy' | 'worked-example' | 'step-by-step' | 'contrast' | 'visual' | 'definition'
  language   text not null,                  -- e.g. 'de', 'en'
  body       text not null,
  model_id   text,
  shared     boolean not null default false, -- may help other learners: true while it has worked for this one (see below)
  created_at timestamptz not null default now()
  -- later: embedding vector(…) of situation, for matching (pgvector)
);
create index on explanations (user_id, created_at desc);
create index on explanations (based_on);

-- What an explanation explains, and what it takes as known: it is only
-- offered to a learner who knows what it assumes.
create table explanation_concepts (
  explanation_id uuid not null references explanations on delete cascade,
  concept_id     uuid not null references concepts on delete restrict,
  role           text not null check (role in ('explains', 'assumes')),
  user_id        uuid default auth.uid() references profiles on delete set null,
  primary key (explanation_id, concept_id, role)
);
create index on explanation_concepts (concept_id, role);

-- When a learner deletes their account, their unshared explanations go with
-- it; shared ones stay in the library, without anything that points to them.
create function public.drop_unshared_explanations() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.explanations where user_id = old.id and not shared;
  return old;
end $$;

create trigger drop_unshared_explanations before delete on profiles
  for each row execute function public.drop_unshared_explanations();

-- ---------------------------------------------------------------------------
-- Chats and lessons
-- ---------------------------------------------------------------------------

-- Every chat of every session; a chat is (session_id, thread_id).
create table messages (
  id                 text primary key,
  user_id            uuid not null default auth.uid() references profiles on delete cascade,
  session_id         text not null references sessions on delete cascade,
  thread_id          text not null,          -- 'main' | 'notes'
  role               text not null check (role in ('tutor', 'learner')),
  body               text not null,
  context_source_ids text[] not null default '{}',
  focus              jsonb,                  -- { sourceId, location: { unit, number, count } }
  attached           jsonb not null default '[]',
  model_id           text,
  step               int,                    -- Teach me: which plan step this belongs to
  held               boolean not null default false,
  explanation_id     uuid references explanations on delete set null,  -- the explanation this part belongs to, if any
  created_at         timestamptz not null default now()
);
create index on messages (session_id, thread_id, created_at);
create index on messages (explanation_id);

-- One per Teach me session, keyed by the session. Each prerequisite in
-- `prerequisites` carries the concept it was matched to (conceptId).
create table lesson_plans (
  session_id         text primary key references sessions on delete cascade,
  user_id            uuid not null default auth.uid() references profiles on delete cascade,
  destination        text not null,
  assumes            text not null,
  order_note         text not null,
  story              text not null,
  steps              jsonb not null,         -- LessonStep[]
  skipped            jsonb not null default '[]',
  builds             jsonb not null default '[]',
  prerequisites      jsonb not null default '[]',
  prerequisite_check jsonb not null,         -- { answers, results, done }
  position           int  not null default 0,
  model_id           text,
  created_at         timestamptz not null default now()
);

-- The concepts each plan step teaches: a step is a unit of teaching and
-- usually covers several. Thrown away with the plan.
create table lesson_step_concepts (
  session_id text not null references lesson_plans on delete cascade,
  step       int  not null,                  -- index into lesson_plans.steps
  concept_id uuid not null references concepts on delete restrict,
  user_id    uuid not null default auth.uid() references profiles on delete cascade,
  primary key (session_id, step, concept_id)
);
create index on lesson_step_concepts (concept_id);

-- ---------------------------------------------------------------------------
-- What is learnt about a learner. Outcomes and characteristics are only ever
-- added to; learner_concepts is worked out from them.
-- ---------------------------------------------------------------------------

-- Whether an explanation worked for the learner it was given to, and what
-- showed it. Rows from several signals may add up for one explanation.
create table explanation_outcomes (
  id             uuid primary key default gen_random_uuid(),
  explanation_id uuid not null references explanations on delete cascade,
  user_id        uuid not null default auth.uid() references profiles on delete cascade,
  outcome        text not null check (outcome in ('understood', 'partly', 'not-understood')),
  signal         text not null,              -- 'next-step' | 'follow-up' | 'went-back' | 'feedback' | 'later-check'
  message_id     text references messages on delete set null,  -- the message that showed it, if one did
  created_at     timestamptz not null default now()
);
create index on explanation_outcomes (explanation_id);

-- Outcomes are kept as a history; an explanation's current verdict is its
-- learner's latest outcome. "Next step" counts as understood, until a later
-- message (asking about it again, or an answer elsewhere) shows it wasn't.
--
-- An explanation is shared while that verdict is 'understood': then it has
-- worked for at least one student. Sharing follows the verdict both ways.
create function public.share_by_outcome() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.explanations
  set shared = (new.outcome = 'understood')
  where id = new.explanation_id and user_id = new.user_id;
  return new;
end $$;

create trigger share_by_outcome after insert on explanation_outcomes
  for each row execute function public.share_by_outcome();

-- Every explanation starts unshared.
create function public.start_unshared() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.shared := false;
  return new;
end $$;

create trigger start_unshared before insert on explanations
  for each row execute function public.start_unshared();

-- Characteristics: what is learnt about how a learner learns and what they
-- know, one observation per row; the current picture of a learner (and their
-- knowledge graph) is worked out from them. Each judged prerequisite answer
-- adds one (origin 'check', kind = its verdict). They outlive the session
-- they were seen in: deleting a folder doesn't undo what was learnt.
create table characteristics (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references profiles on delete cascade,
  kind       text not null,                  -- e.g. 'understood' | 'partly' | 'missing' | 'insecure' | 'learns-best' | 'prefers'
  concept_id uuid references concepts on delete set null,  -- null for general traits
  statement  text not null,                  -- e.g. 'Got joins after one worked example, not from the definition'
  confidence real check (confidence between 0 and 1),
  origin     text not null default 'tutor',  -- who noticed it: 'tutor' | 'check' | 'learner'
  session_id text references sessions on delete set null,
  message_id text references messages on delete set null,
  created_at timestamptz not null default now()
);
create index on characteristics (user_id, created_at desc);
create index on characteristics (user_id, concept_id);

-- A learner's own knowledge graph: where they stand on each concept. The
-- concepts and their links are the shared graph; these rows are this
-- learner's layer on it. Only the server writes them, worked out from the
-- learner's characteristics and outcomes, which stay the source of truth:
-- it can always be worked out again. Goes with the account.
create table learner_concepts (
  user_id    uuid not null references profiles on delete cascade,
  concept_id uuid not null references concepts on delete cascade,
  state      text not null check (state in ('can-do', 'insecure', 'missing')),
  confidence real check (confidence between 0 and 1),
  updated_at timestamptz not null default now(),
  primary key (user_id, concept_id)
);
create index on learner_concepts (concept_id);

-- ---------------------------------------------------------------------------
-- Access: each learner sees only their own rows
-- ---------------------------------------------------------------------------

-- Profiles are made by the trigger and removed with the auth user; a learner
-- can read theirs and change their name, not their email (that goes through Auth).
alter table profiles enable row level security;
create policy read_own on profiles for select using (id = (select auth.uid()));
create policy update_own on profiles for update
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke insert, update, delete on profiles from anon, authenticated;
grant update (first_name, last_name, updated_at) on profiles to authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'folders', 'sources', 'sessions', 'session_sources', 'messages', 'lesson_plans',
    'lesson_step_concepts', 'explanations', 'explanation_concepts'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy own on %I for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      t
    );
  end loop;
end $$;

-- An explanation is fixed once written, and `shared` follows its outcomes
-- (see share_by_outcome). Other learners' shared explanations are never read
-- by the browser: the server picks them and gives them to the tutor.
revoke update on explanations from anon, authenticated;

-- Append-only: read and add, never change or delete one by one.
do $$
declare t text;
begin
  foreach t in array array['explanation_outcomes', 'characteristics'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy read_own on %I for select using (user_id = (select auth.uid()))', t);
    execute format('create policy add_own on %I for insert with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- A learner reads their own knowledge graph; only the server writes it.
alter table learner_concepts enable row level security;
create policy read_own on learner_concepts for select using (user_id = (select auth.uid()));

-- Concepts are common knowledge: every learner may read them, only the
-- server (service role, which skips these rules) writes them.
do $$
declare t text;
begin
  foreach t in array array['concepts', 'concept_links'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy read_all on %I for select to authenticated using (true)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Storage: per file source, `<user_id>/<source_id>` (the file) and
-- `<user_id>/<source_id>.reading.json` (what the tutor read from it)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('sources', 'sources', false, 52428800);   -- 50 MB, same as MAX_FILE_BYTES

create policy own_files on storage.objects for all
  using      (bucket_id = 'sources' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'sources' and (storage.foldername(name))[1] = (select auth.uid())::text);
