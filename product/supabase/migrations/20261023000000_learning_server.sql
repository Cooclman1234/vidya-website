-- What feeds the shared library and the knowledge graph is written by the
-- server only, and the functions it writes them with.
--
-- The first migration let the browser add explanations, outcomes and
-- characteristics itself. That would let anyone write a text of their own as
-- an "explanation", mark it understood, and have it shared into other
-- students' tutor prompts. So the browser now only reads these; the server
-- (service role) writes them, from what the model actually said and judged.

-- ---------------------------------------------------------------------------
-- Browser access: read your own, write nothing
-- ---------------------------------------------------------------------------

drop policy own on explanations;
drop policy own on explanation_concepts;
create policy read_own on explanations for select using (user_id = (select auth.uid()));
create policy read_own on explanation_concepts for select using (user_id = (select auth.uid()));
revoke insert, update, delete on explanations, explanation_concepts from anon, authenticated;

drop policy add_own on explanation_outcomes;
drop policy add_own on characteristics;
revoke insert, update, delete on explanation_outcomes, characteristics from anon, authenticated;

revoke insert, update, delete on learner_concepts, concepts, concept_links from anon, authenticated;

-- Every learner's rows are read by user_id; the first migration only indexed some.
create index on folders (user_id, updated_at desc);
create index on explanations (session_id, created_at desc);
create index on explanation_outcomes (user_id, created_at desc);

-- For matching an explanation's situation to the trouble a learner has now,
-- until there are embeddings.
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Concepts: placing a path in the tree, and linking concepts
-- ---------------------------------------------------------------------------

-- Walks a proposed path down the tree from the top, e.g.
--   [{"name": "Statistics", "definition": "…"}, {"name": "Parameter estimation", …}]
-- reusing each node whose name matches (case and spacing don't matter) and
-- creating only the rest. Returns the ids along the path, the top first.
create function public.place_concept_path(p_path jsonb) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare
  node   jsonb;
  parent uuid := null;
  found  uuid;
  ids    uuid[] := '{}';
  label  text;
begin
  if jsonb_typeof(p_path) is distinct from 'array' or jsonb_array_length(p_path) not between 1 and 8 then
    raise exception 'A concept path has one to eight concepts.';
  end if;
  for node in select value from jsonb_array_elements(p_path) loop
    label := regexp_replace(btrim(coalesce(node ->> 'name', '')), '\s+', ' ', 'g');
    if label = '' or length(label) > 120 then
      raise exception 'Every concept in a path needs a name of at most 120 characters.';
    end if;
    found := null;
    select c.id into found from public.concepts c
    where c.parent_id is not distinct from parent and lower(c.name) = lower(label);
    if found is null then
      insert into public.concepts (parent_id, name, definition)
      values (parent, label, left(coalesce(nullif(btrim(node ->> 'definition'), ''), label), 400))
      on conflict do nothing
      returning id into found;
      if found is null then
        -- Placed by another request at the same moment.
        select c.id into found from public.concepts c
        where c.parent_id is not distinct from parent and lower(c.name) = lower(label);
      end if;
    end if;
    ids := ids || found;
    parent := found;
  end loop;
  return ids;
end $$;

-- Links two concepts. 'builds-on' goes from the one that needs to the one it
-- needs; 'related' has no direction and is stored the smaller id first.
-- Linking a concept to itself, or a link that exists, does nothing.
create function public.link_concepts(p_from uuid, p_to uuid, p_kind text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_from = p_to then return; end if;
  if p_kind = 'related' and p_to < p_from then
    insert into public.concept_links (from_id, to_id, kind) values (p_to, p_from, p_kind) on conflict do nothing;
  else
    insert into public.concept_links (from_id, to_id, kind) values (p_from, p_to, p_kind) on conflict do nothing;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Finding a shared explanation for a stuck learner
-- ---------------------------------------------------------------------------

-- Other learners' shared explanations of these concepts, best first:
--   1. the same concept and a similar situation,
--   2. the same concept, another situation,
--   3. the parent concept (a more general explanation),
--   4. for a broad concept, its children's explanations.
-- Within each, the learner's language first, then what worked for most.
-- Only explanations whose assumed concepts the learner can do are offered.
create function public.find_explanations(
  p_user      uuid,
  p_concepts  uuid[],
  p_situation text default null,
  p_language  text default null,
  p_limit     int  default 3
) returns table (
  id         uuid,
  concept_id uuid,
  tier       int,
  situation  text,
  material   text,
  taught_in  text,
  style      text,
  language   text,
  body       text,
  worked     int,
  tried      int
)
language sql stable security definer set search_path = '' as $$
  with asked as (
    select distinct unnest(p_concepts) as concept_id
  ),
  candidates as (
    select a.concept_id, 1 as tier from asked a
    union all
    select c.parent_id, 3 from asked a join public.concepts c on c.id = a.concept_id where c.parent_id is not null
    union all
    select c.id, 4 from asked a join public.concepts c on c.parent_id = a.concept_id
  ),
  known as (
    select lc.concept_id from public.learner_concepts lc where lc.user_id = p_user and lc.state = 'can-do'
  ),
  verdicts as (
    -- Each learner's latest outcome counts, once per explanation.
    select distinct on (o.explanation_id, o.user_id) o.explanation_id, o.outcome
    from public.explanation_outcomes o
    order by o.explanation_id, o.user_id, o.created_at desc
  ),
  score as (
    select v.explanation_id, count(*) filter (where v.outcome = 'understood')::int as worked, count(*)::int as tried
    from verdicts v group by v.explanation_id
  ),
  ranked as (
    select distinct on (e.id)
      e.id, ec.concept_id,
      case
        when cand.tier = 1 and p_situation is not null and extensions.similarity(e.situation, p_situation) >= 0.3 then 1
        when cand.tier = 1 then 2
        else cand.tier
      end as tier,
      e.situation, e.material, e.taught_in, e.style, e.language, e.body,
      coalesce(s.worked, 0) as worked, coalesce(s.tried, 0) as tried,
      e.created_at
    from candidates cand
    join public.explanation_concepts ec on ec.concept_id = cand.concept_id and ec.role = 'explains'
    join public.explanations e on e.id = ec.explanation_id
    left join score s on s.explanation_id = e.id
    where e.shared
      and e.user_id is distinct from p_user
      and not exists (
        select 1 from public.explanation_concepts need
        where need.explanation_id = e.id and need.role = 'assumes'
          and need.concept_id not in (select k.concept_id from known k)
      )
    order by e.id, cand.tier
  )
  select r.id, r.concept_id, r.tier, r.situation, r.material, r.taught_in, r.style, r.language, r.body, r.worked, r.tried
  from ranked r
  order by
    r.tier,
    (r.language is not distinct from p_language) desc,
    (r.worked + 1)::real / (r.tried + 2) desc,
    r.created_at desc
  limit greatest(1, least(p_limit, 10));
$$;

-- ---------------------------------------------------------------------------
-- Each learner's knowledge graph, worked out from what was learnt about them
-- ---------------------------------------------------------------------------

-- Where the learner stands on each concept: their latest observation of it
-- wins, from a characteristic (e.g. the prerequisite check) or from an
-- outcome of an explanation of it. Can always be run again from scratch.
create function public.rebuild_learner_concepts(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.learner_concepts where user_id = p_user;
  insert into public.learner_concepts (user_id, concept_id, state, confidence, updated_at)
  select p_user, latest.concept_id, latest.state, latest.confidence, now()
  from (
    select distinct on (obs.concept_id) obs.concept_id, obs.state, obs.confidence
    from (
      select c.concept_id,
             case c.kind when 'understood' then 'can-do' when 'missing' then 'missing' else 'insecure' end as state,
             coalesce(c.confidence, 0.7) as confidence,
             c.created_at
      from public.characteristics c
      where c.user_id = p_user and c.concept_id is not null
        and c.kind in ('understood', 'partly', 'insecure', 'missing')
      union all
      select ec.concept_id,
             case o.outcome when 'understood' then 'can-do' when 'partly' then 'insecure' else 'missing' end,
             case o.signal when 'feedback' then 0.8 when 'later-check' then 0.9 when 'next-step' then 0.6 else 0.7 end,
             o.created_at
      from public.explanation_outcomes o
      join public.explanation_concepts ec on ec.explanation_id = o.explanation_id and ec.role = 'explains'
      where o.user_id = p_user
    ) obs
    order by obs.concept_id, obs.created_at desc
  ) latest;
end $$;

-- How the signed-in learner stands on a concept and everything under it
-- ("how good am I at Parameter estimation"): how many concepts they can do,
-- are insecure on, or miss.
create function public.learner_standing(p_concept uuid)
returns table (state text, concepts int)
language sql stable set search_path = '' as $$
  with recursive below as (
    select c.id from public.concepts c where c.id = p_concept
    union all
    select c.id from public.concepts c join below b on c.parent_id = b.id
  )
  select lc.state, count(*)::int
  from below b join public.learner_concepts lc on lc.concept_id = b.id and lc.user_id = (select auth.uid())
  group by lc.state;
$$;

-- The server-only functions can't be called from the browser.
revoke execute on function
  public.place_concept_path(jsonb),
  public.link_concepts(uuid, uuid, text),
  public.find_explanations(uuid, uuid[], text, text, int),
  public.rebuild_learner_concepts(uuid)
from public, anon, authenticated;
grant execute on function
  public.place_concept_path(jsonb),
  public.link_concepts(uuid, uuid, text),
  public.find_explanations(uuid, uuid[], text, text, int),
  public.rebuild_learner_concepts(uuid)
to service_role;

revoke execute on function public.learner_standing(uuid) from public, anon;
grant execute on function public.learner_standing(uuid) to authenticated;
