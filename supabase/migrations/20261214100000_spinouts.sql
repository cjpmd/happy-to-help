-- Spinout mode and institutions (Phase 30, docs/CAP-TABLE-DATA-ROOM.md).
--
-- institutions          universities, incubators and funders
-- institution_members   people who work for one: tto (decides spinout consents), programme_lead,
--                       viewer. Set up by platform admins.
-- spinout_terms         a company's deal with its university: the university's stake, the IP
--                       (assignment or licence), anti-dilution, and the matters needing consent
-- spinout_consents      requests from founders for the university's consent, decided by its TTO
-- institution_sharing   a founder's opt-in to show fundraising figures on the portfolio view
--
-- Institution staff never read the cap table's tables (D116): they get a summary function and
-- the portfolio function, both aggregate (D124).

create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 120),
  kind text not null default 'university' check (kind in ('university', 'incubator', 'funder')),
  tto_email text not null default '' check (tto_email = '' or tto_email like '%_@_%'),
  created_at timestamptz not null default now()
);

create table public.institution_members (
  institution_id uuid not null references public.institutions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('tto', 'programme_lead', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (institution_id, user_id)
);
create index institution_members_user_id_idx on public.institution_members (user_id);

alter table public.cohorts add column institution_id uuid references public.institutions (id) on delete set null;
create index cohorts_institution_id_idx on public.cohorts (institution_id);
-- Every cohort's institution, from the name it was set up with.
insert into public.institutions (name)
select distinct trim(institution) from public.cohorts where trim(coalesce(institution, '')) <> ''
on conflict (name) do nothing;
update public.cohorts c set institution_id = i.id from public.institutions i where i.name = trim(c.institution);

create table public.spinout_terms (
  company_id uuid primary key references public.companies (id) on delete cascade,
  institution_id uuid not null references public.institutions (id) on delete restrict,
  university_stakeholder_id uuid references public.stakeholders (id) on delete set null,
  sector text not null default 'software' check (sector in ('software', 'life_sciences', 'deep_tech', 'social', 'other')),
  ip_arrangement text not null default 'pending' check (ip_arrangement in ('assignment', 'licence', 'none', 'pending')),
  ip_document_title text not null default '' check (length(ip_document_title) <= 200),
  -- The founding stake agreed, before investment, 0–100.
  equity_pct_agreed numeric(5, 2) check (equity_pct_agreed between 0 and 100),
  -- Anti-dilution up to this much investment, if any (in pence). The USIT guides advise none.
  anti_dilution_until_pence numeric(24, 8) check (anti_dilution_until_pence > 0),
  royalty_pct numeric(5, 2) check (royalty_pct between 0 and 100),
  consent_matters text[] not null default '{}',
  tto_contact text not null default '' check (length(tto_contact) <= 200),
  status text not null default 'draft' check (status in ('draft', 'agreed')),
  updated_at timestamptz not null default now()
);
create index spinout_terms_institution_id_idx on public.spinout_terms (institution_id);
create index spinout_terms_university_stakeholder_id_idx on public.spinout_terms (university_stakeholder_id);

create table public.spinout_consents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  institution_id uuid not null references public.institutions (id) on delete cascade,
  matter text not null check (length(trim(matter)) between 1 and 120),
  detail text not null default '' check (length(detail) <= 2000),
  status text not null default 'pending' check (status in ('pending', 'given', 'refused', 'withdrawn')),
  requested_by uuid references public.profiles (id) on delete set null,
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  note text not null default '' check (length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index spinout_consents_company_idx on public.spinout_consents (company_id, created_at desc);
create index spinout_consents_institution_idx on public.spinout_consents (institution_id, status);
create index spinout_consents_requested_by_idx on public.spinout_consents (requested_by);
create index spinout_consents_decided_by_idx on public.spinout_consents (decided_by);

create table public.institution_sharing (
  company_id uuid not null references public.companies (id) on delete cascade,
  institution_id uuid not null references public.institutions (id) on delete cascade,
  share_raised boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (company_id, institution_id)
);
create index institution_sharing_institution_id_idx on public.institution_sharing (institution_id);

-- Access ------------------------------------------------------------------------------------

create function private.institution_role(p_institution uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.institution_members where institution_id = p_institution and user_id = auth.uid()
$$;

-- Companies an institution looks after: its cohorts' companies and its spinouts.
create function private.institution_companies(p_institution uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select cc.company_id from public.cohort_companies cc join public.cohorts c on c.id = cc.cohort_id
  where c.institution_id = p_institution
  union
  select company_id from public.spinout_terms where institution_id = p_institution
$$;

create function private.can_read_institution(p_institution uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin()
    or private.institution_role(p_institution) is not null
    or exists (select 1 from private.institution_companies(p_institution) x(company_id)
               where private.can_read_company(x.company_id))
$$;

-- Spinout records: the company's founders, and the institution's staff.
create function private.can_read_spinout(p_company uuid, p_institution uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_company_founder(p_company) or private.institution_role(p_institution) is not null
$$;

revoke execute on function private.institution_role(uuid), private.institution_companies(uuid),
  private.can_read_institution(uuid), private.can_read_spinout(uuid, uuid) from public, anon;
grant execute on function private.institution_role(uuid), private.institution_companies(uuid),
  private.can_read_institution(uuid), private.can_read_spinout(uuid, uuid) to authenticated;

alter table public.institutions enable row level security;
alter table public.institution_members enable row level security;
alter table public.spinout_terms enable row level security;
alter table public.spinout_consents enable row level security;
alter table public.institution_sharing enable row level security;
revoke all on public.institutions, public.institution_members, public.spinout_terms, public.spinout_consents,
  public.institution_sharing from anon, authenticated;
grant select on public.institutions, public.institution_members, public.spinout_terms, public.spinout_consents,
  public.institution_sharing to authenticated;
create policy "Read institutions you belong to or work with" on public.institutions
  for select to authenticated using (private.can_read_institution(id));
create policy "Institution staff and admins read the staff list" on public.institution_members
  for select to authenticated using (private.is_admin() or private.institution_role(institution_id) is not null or user_id = auth.uid());
create policy "Founders and the institution read spinout terms" on public.spinout_terms
  for select to authenticated using (private.can_read_spinout(company_id, institution_id));
create policy "Founders and the institution read consent requests" on public.spinout_consents
  for select to authenticated using (private.can_read_spinout(company_id, institution_id));
create policy "Founders and the institution read sharing choices" on public.institution_sharing
  for select to authenticated using (private.can_read_spinout(company_id, institution_id));

-- Writes ------------------------------------------------------------------------------------

create function public.create_institution(p_name text, p_kind text default 'university', p_tto_email text default '')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform private.require_signed_in();
  if not private.is_admin() then
    raise exception 'Only a platform admin can add an institution' using errcode = 'P0001', hint = 'forbidden';
  end if;
  insert into public.institutions (name, kind, tto_email)
  values (trim(p_name), coalesce(p_kind, 'university'), lower(trim(coalesce(p_tto_email, ''))))
  returning id into v_id;
  return v_id;
end;
$$;

-- Admins add staff by the email they signed up with.
create function public.add_institution_member(p_institution uuid, p_email text, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  perform private.require_signed_in();
  if not private.is_admin() then
    raise exception 'Only a platform admin can add institution staff' using errcode = 'P0001', hint = 'forbidden';
  end if;
  select id into v_user from public.profiles where lower(email) = lower(trim(p_email));
  if v_user is null then
    raise exception 'Nobody has signed up with %', p_email using errcode = 'P0001', hint = 'not_found';
  end if;
  insert into public.institution_members (institution_id, user_id, role) values (p_institution, v_user, p_role)
  on conflict (institution_id, user_id) do update set role = excluded.role;
end;
$$;

-- Founders record their spinout deal. The university's stakeholder, if given, must be on the
-- cap table as a university.
create function public.save_spinout_terms(
  p_company uuid,
  p_institution uuid,
  p_university_stakeholder uuid,
  p_sector text,
  p_ip_arrangement text,
  p_ip_document_title text,
  p_equity_pct_agreed numeric,
  p_anti_dilution_until_pence numeric,
  p_royalty_pct numeric,
  p_consent_matters text[],
  p_tto_contact text,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_equity_founder(p_company);
  if not exists (select 1 from public.institutions where id = p_institution) then
    raise exception 'Choose the university' using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_university_stakeholder is not null and not exists (
    select 1 from public.stakeholders where id = p_university_stakeholder and company_id = p_company and kind = 'university') then
    raise exception 'Choose the university from your cap table''s holders (kind: university)' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.spinout_terms (company_id, institution_id, university_stakeholder_id, sector, ip_arrangement, ip_document_title,
    equity_pct_agreed, anti_dilution_until_pence, royalty_pct, consent_matters, tto_contact, status, updated_at)
  values (p_company, p_institution, p_university_stakeholder, p_sector, p_ip_arrangement, left(trim(coalesce(p_ip_document_title, '')), 200),
    p_equity_pct_agreed, p_anti_dilution_until_pence, p_royalty_pct,
    coalesce((select array_agg(left(trim(m), 120)) from unnest(p_consent_matters) m where trim(m) <> ''), '{}'),
    left(trim(coalesce(p_tto_contact, '')), 200), coalesce(p_status, 'draft'), now())
  on conflict (company_id) do update set institution_id = excluded.institution_id, university_stakeholder_id = excluded.university_stakeholder_id,
    sector = excluded.sector, ip_arrangement = excluded.ip_arrangement, ip_document_title = excluded.ip_document_title,
    equity_pct_agreed = excluded.equity_pct_agreed, anti_dilution_until_pence = excluded.anti_dilution_until_pence,
    royalty_pct = excluded.royalty_pct, consent_matters = excluded.consent_matters, tto_contact = excluded.tto_contact,
    status = excluded.status, updated_at = now();
  insert into public.institution_sharing (company_id, institution_id) values (p_company, p_institution) on conflict do nothing;
end;
$$;

create function public.request_spinout_consent(p_company uuid, p_matter text, p_detail text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_equity_founder(p_company);
  t public.spinout_terms;
  v_id uuid;
begin
  select * into t from public.spinout_terms where company_id = p_company;
  if not found then
    raise exception 'Record your spinout terms first' using errcode = 'P0001', hint = 'invalid';
  end if;
  if length(trim(coalesce(p_matter, ''))) = 0 then
    raise exception 'Say what you need consent for' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.spinout_consents (company_id, institution_id, matter, detail, requested_by)
  values (p_company, t.institution_id, left(trim(p_matter), 120), left(trim(coalesce(p_detail, '')), 2000), me)
  returning id into v_id;
  insert into public.activity_events (company_id, type, summary, actor_id)
  values (p_company, 'raise', format('Asked the university for consent: %s', left(trim(p_matter), 120)), me);
  return v_id;
end;
$$;

-- The institution's TTO gives or refuses consent; the founders can withdraw a pending request.
create function public.decide_spinout_consent(p_consent uuid, p_decision text, p_note text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_signed_in();
  c public.spinout_consents;
begin
  select * into c from public.spinout_consents where id = p_consent;
  if not found then
    raise exception 'Request not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  if c.status <> 'pending' then
    raise exception 'This request has already been decided' using errcode = 'P0001', hint = 'conflict';
  end if;
  if p_decision = 'withdrawn' then
    if not private.is_company_founder(c.company_id) then
      raise exception 'Only a founder can withdraw a request' using errcode = 'P0001', hint = 'forbidden';
    end if;
  elsif p_decision in ('given', 'refused') then
    if coalesce(private.institution_role(c.institution_id), '') <> 'tto' then
      raise exception 'Only the university''s technology transfer office can decide' using errcode = 'P0001', hint = 'forbidden';
    end if;
  else
    raise exception 'Choose given, refused or withdrawn' using errcode = 'P0001', hint = 'invalid';
  end if;
  update public.spinout_consents set status = p_decision, decided_by = me, decided_at = now(), note = left(trim(coalesce(p_note, '')), 1000)
  where id = p_consent;
  insert into public.activity_events (company_id, type, summary, actor_id)
  values (c.company_id, 'raise', format('University consent %s: %s', p_decision, c.matter), me);
end;
$$;

create function public.set_institution_sharing(p_company uuid, p_institution uuid, p_share_raised boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_equity_founder(p_company);
  if not exists (select 1 from private.institution_companies(p_institution) x(company_id) where x.company_id = p_company) then
    raise exception 'This company isn''t with that institution' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.institution_sharing (company_id, institution_id, share_raised, updated_at)
  values (p_company, p_institution, coalesce(p_share_raised, false), now())
  on conflict (company_id, institution_id) do update set share_raised = excluded.share_raised, updated_at = now();
end;
$$;

-- Reads for institution staff (aggregates only) ------------------------------------------------

-- The university's stake as at today, for the founders and the institution's staff.
create function public.spinout_cap_summary(p_company uuid)
returns table (issued bigint, university_shares bigint, university_pct numeric, founders_pct numeric,
  others_pct numeric, equity_pct_agreed numeric, raised_gbp numeric, anti_dilution_active boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  t public.spinout_terms;
begin
  select * into t from public.spinout_terms where company_id = p_company;
  if not found or not private.can_read_spinout(p_company, t.institution_id) then
    raise exception 'Only the founders and the university can see this' using errcode = 'P0001', hint = 'forbidden';
  end if;
  return query
  with h as (
    select d.stakeholder_id, sum(d.delta)::bigint as shares
    from private.equity_deltas(p_company) d where d.effective_date <= current_date
    group by 1 having sum(d.delta) <> 0
  ), tot as (select coalesce(sum(shares), 0)::bigint as n from h),
  raised as (select coalesce(sum(quantity * coalesce(price_per_share_pence, 0)), 0) / 100 as gbp from private.live_allotments(p_company))
  select tot.n,
    coalesce((select shares from h where h.stakeholder_id = t.university_stakeholder_id), 0)::bigint,
    round(100.0 * coalesce((select shares from h where h.stakeholder_id = t.university_stakeholder_id), 0) / nullif(tot.n, 0), 2),
    round(100.0 * coalesce((select sum(h.shares) from h join public.stakeholders s on s.id = h.stakeholder_id where s.is_founder), 0) / nullif(tot.n, 0), 2),
    round(100.0 * coalesce((select sum(h.shares) from h join public.stakeholders s on s.id = h.stakeholder_id
      where not s.is_founder and s.id is distinct from t.university_stakeholder_id), 0) / nullif(tot.n, 0), 2),
    t.equity_pct_agreed,
    raised.gbp,
    t.anti_dilution_until_pence is not null and raised.gbp * 100 < t.anti_dilution_until_pence
  from tot, raised;
end;
$$;

-- The portfolio: every company the institution looks after. Fundraising figures only where the
-- founders chose to share them.
create function public.institution_portfolio(p_institution uuid)
returns table (company_id uuid, name text, stage text, entry_path text, cohort text, spinout boolean,
  team_size integer, raised_gbp numeric, pending_consents integer, last_activity timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not (private.is_admin() or private.institution_role(p_institution) is not null) then
    raise exception 'Only the institution''s staff can see its portfolio' using errcode = 'P0001', hint = 'forbidden';
  end if;
  return query
  select c.id, c.name, c.stage::text, c.entry_path::text,
    (select h.name from public.cohort_companies cc join public.cohorts h on h.id = cc.cohort_id
      where cc.company_id = c.id and h.institution_id = p_institution limit 1),
    exists (select 1 from public.spinout_terms s where s.company_id = c.id and s.institution_id = p_institution),
    (select count(*)::int from public.company_members m where m.company_id = c.id and m.role in ('founder', 'teammate')),
    case when exists (select 1 from public.institution_sharing x where x.company_id = c.id and x.institution_id = p_institution and x.share_raised)
      then (select coalesce(sum(quantity * coalesce(price_per_share_pence, 0)), 0) / 100 from private.live_allotments(c.id)) end,
    (select count(*)::int from public.spinout_consents k where k.company_id = c.id and k.institution_id = p_institution and k.status = 'pending'),
    (select max(a.created_at) from public.activity_events a where a.company_id = c.id)
  from public.companies c
  where c.id in (select x.company_id from private.institution_companies(p_institution) x(company_id))
  order by c.name;
end;
$$;

revoke execute on function
  public.create_institution(text, text, text),
  public.add_institution_member(uuid, text, text),
  public.save_spinout_terms(uuid, uuid, uuid, text, text, text, numeric, numeric, numeric, text[], text, text),
  public.request_spinout_consent(uuid, text, text),
  public.decide_spinout_consent(uuid, text, text),
  public.set_institution_sharing(uuid, uuid, boolean),
  public.spinout_cap_summary(uuid),
  public.institution_portfolio(uuid)
from public, anon;
grant execute on function
  public.create_institution(text, text, text),
  public.add_institution_member(uuid, text, text),
  public.save_spinout_terms(uuid, uuid, uuid, text, text, text, numeric, numeric, numeric, text[], text, text),
  public.request_spinout_consent(uuid, text, text),
  public.decide_spinout_consent(uuid, text, text),
  public.set_institution_sharing(uuid, uuid, boolean),
  public.spinout_cap_summary(uuid),
  public.institution_portfolio(uuid)
to authenticated;

alter publication supabase_realtime add table public.spinout_terms, public.spinout_consents, public.institution_sharing;
