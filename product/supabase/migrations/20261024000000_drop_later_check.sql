-- No 'later-check' signal: an explanation's outcome comes from going on to
-- the next step, a follow-up, going back, or the learner's own feedback.
-- The signals are now a fixed list, as the outcomes already were.

alter table explanation_outcomes
  add constraint explanation_outcomes_signal_check
  check (signal in ('next-step', 'follow-up', 'went-back', 'feedback'));

-- As before, without the confidence for 'later-check'.
create or replace function public.rebuild_learner_concepts(p_user uuid) returns void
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
             case o.signal when 'feedback' then 0.8 when 'next-step' then 0.6 else 0.7 end,
             o.created_at
      from public.explanation_outcomes o
      join public.explanation_concepts ec on ec.explanation_id = o.explanation_id and ec.role = 'explains'
      where o.user_id = p_user
    ) obs
    order by obs.concept_id, obs.created_at desc
  ) latest;
end $$;

-- Replacing a function keeps its grants, but say them again: server only.
revoke execute on function public.rebuild_learner_concepts(uuid) from public, anon, authenticated;
grant execute on function public.rebuild_learner_concepts(uuid) to service_role;
