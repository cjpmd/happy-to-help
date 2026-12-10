-- Options, convertibles and modelling (Phase 26, docs/CAP-TABLE-DATA-ROOM.md).
--
-- option_schemes    an EMI, CSOP or unapproved scheme with a pool of shares set aside
-- option_grants     options granted to a stakeholder, with vesting; lapses are recorded on the
--                   grant, exercises are allotment drafts linked to it (equity_events.option_grant_id)
-- instruments       ASAs, convertible loan notes and warrants; a conversion is an allotment
--                   draft linked to it (equity_events.instrument_id)
-- round_scenarios   saved round models (inputs only; the maths is in the app)
--
-- Founders only, like the cap table (D116). An EMI grant puts its HMRC notification deadline on
-- Stay legal (D119). Nothing here changes who owns shares: only recorded equity events do.

create table public.option_schemes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('emi', 'csop', 'unapproved')),
  name text not null check (length(trim(name)) between 1 and 80),
  share_class_id uuid not null references public.share_classes (id) on delete cascade,
  -- Shares set aside for the scheme.
  pool_size bigint not null check (pool_size > 0),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (company_id, name)
);
create index option_schemes_share_class_id_idx on public.option_schemes (share_class_id);
create index option_schemes_created_by_idx on public.option_schemes (created_by);

create table public.option_grants (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  scheme_id uuid not null references public.option_schemes (id) on delete cascade,
  holder_id uuid not null references public.stakeholders (id) on delete cascade,
  quantity bigint not null check (quantity > 0),
  exercise_price_pence numeric(24, 8) not null check (exercise_price_pence >= 0),
  grant_date date not null,
  vesting_start date not null,
  cliff_months integer not null default 12 check (cliff_months between 0 and 120),
  total_months integer not null default 48 check (total_months between 0 and 240),
  vest_every_months integer not null default 1 check (vest_every_months in (1, 3, 12)),
  acceleration text not null default 'none' check (acceleration in ('none', 'single', 'double')),
  -- Options given up (leaving, or forfeited); never more than were granted.
  lapsed_quantity bigint not null default 0 check (lapsed_quantity >= 0),
  lapsed_on date,
  lapse_reason text not null default '',
  hmrc_notified_on date,
  compliance_item_id uuid references public.compliance_items (id) on delete set null,
  note text not null default '' check (length(note) <= 1000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (lapsed_quantity <= quantity),
  check (cliff_months <= total_months)
);
create index option_grants_company_idx on public.option_grants (company_id, grant_date);
create index option_grants_scheme_id_idx on public.option_grants (scheme_id);
create index option_grants_holder_id_idx on public.option_grants (holder_id);
create index option_grants_compliance_item_id_idx on public.option_grants (compliance_item_id);
create index option_grants_created_by_idx on public.option_grants (created_by);

create table public.instruments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('asa', 'cln', 'warrant')),
  holder_id uuid not null references public.stakeholders (id) on delete cascade,
  -- Money in (ASA, loan note) in pence; zero for a warrant.
  principal_pence numeric(24, 8) not null default 0 check (principal_pence >= 0),
  discount_pct numeric(5, 2) not null default 0 check (discount_pct between 0 and 100),
  valuation_cap_pence numeric(24, 8) check (valuation_cap_pence > 0),
  interest_pct numeric(5, 2) not null default 0 check (interest_pct between 0 and 100),
  -- Warrants: shares and price they may be exercised for.
  warrant_shares bigint check (warrant_shares > 0),
  warrant_price_pence numeric(24, 8) check (warrant_price_pence >= 0),
  share_class_id uuid references public.share_classes (id) on delete set null,
  issue_date date not null,
  longstop_date date,
  -- Converted is worked out from the linked allotment; these are the other endings.
  status text not null default 'outstanding' check (status in ('outstanding', 'repaid', 'lapsed')),
  note text not null default '' check (length(note) <= 1000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (kind <> 'warrant' or warrant_shares is not null),
  check (kind = 'warrant' or principal_pence > 0)
);
create index instruments_company_idx on public.instruments (company_id, issue_date);
create index instruments_holder_id_idx on public.instruments (holder_id);
create index instruments_share_class_id_idx on public.instruments (share_class_id);
create index instruments_created_by_idx on public.instruments (created_by);

create table public.round_scenarios (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  inputs jsonb not null check (jsonb_typeof(inputs) = 'object'),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index round_scenarios_company_idx on public.round_scenarios (company_id, created_at desc);
create index round_scenarios_created_by_idx on public.round_scenarios (created_by);

-- Exercises and conversions are allotments that point back to what they came from.
alter table public.equity_events
  add column option_grant_id uuid references public.option_grants (id) on delete set null,
  add column instrument_id uuid references public.instruments (id) on delete set null;
create index equity_events_option_grant_id_idx on public.equity_events (option_grant_id);
create index equity_events_instrument_id_idx on public.equity_events (instrument_id);

alter table public.option_schemes enable row level security;
alter table public.option_grants enable row level security;
alter table public.instruments enable row level security;
alter table public.round_scenarios enable row level security;
revoke all on public.option_schemes, public.option_grants, public.instruments, public.round_scenarios from anon, authenticated;
grant select on public.option_schemes, public.option_grants, public.instruments, public.round_scenarios to authenticated;
create policy "Founders read their option schemes" on public.option_schemes
  for select to authenticated using (private.is_company_founder(company_id));
create policy "Founders read their option grants" on public.option_grants
  for select to authenticated using (private.is_company_founder(company_id));
create policy "Founders read their instruments" on public.instruments
  for select to authenticated using (private.is_company_founder(company_id));
create policy "Founders read their round scenarios" on public.round_scenarios
  for select to authenticated using (private.is_company_founder(company_id));

-- Options exercised from a grant: recorded allotments linked to it, less reversals.
create function private.options_exercised(p_grant uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(e.quantity), 0)::bigint
  from public.equity_events e
  where e.option_grant_id = p_grant and e.kind = 'allotment'
    and (e.status = 'recorded' or e.status = 'draft')
    and not exists (select 1 from public.equity_events r where r.reverses_event_id = e.id)
$$;
revoke execute on function private.options_exercised(uuid) from public, anon, authenticated;

-- Shares of a scheme's pool still free to grant.
create function private.pool_available(p_scheme uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select s.pool_size - coalesce((select sum(g.quantity - g.lapsed_quantity) from public.option_grants g where g.scheme_id = s.id), 0)
  from public.option_schemes s where s.id = p_scheme
$$;
revoke execute on function private.pool_available(uuid) from public, anon, authenticated;

create function public.create_option_scheme(p_company uuid, p_kind text, p_name text, p_class uuid, p_pool_size bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_equity_founder(p_company);
  v_id uuid;
begin
  if p_kind not in ('emi', 'csop', 'unapproved') then
    raise exception 'Choose EMI, CSOP or unapproved' using errcode = 'P0001', hint = 'invalid';
  end if;
  if not exists (select 1 from public.share_classes where id = p_class and company_id = p_company) then
    raise exception 'Choose one of this company''s share classes' using errcode = 'P0001', hint = 'invalid';
  end if;
  if coalesce(p_pool_size, 0) <= 0 then
    raise exception 'The pool must be more than 0 shares' using errcode = 'P0001', hint = 'invalid';
  end if;
  if exists (select 1 from public.option_schemes where company_id = p_company and lower(name) = lower(trim(p_name))) then
    raise exception 'There is already a scheme called %', trim(p_name) using errcode = 'P0001', hint = 'conflict';
  end if;
  insert into public.option_schemes (company_id, kind, name, share_class_id, pool_size, created_by)
  values (p_company, p_kind, trim(p_name), p_class, p_pool_size, me)
  returning id into v_id;
  return v_id;
end;
$$;

-- Founders can only grow a pool, never shrink it below what's been granted.
create function public.resize_option_pool(p_scheme uuid, p_pool_size bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.option_schemes;
begin
  select * into s from public.option_schemes where id = p_scheme;
  if not found then
    raise exception 'Scheme not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  perform private.require_equity_founder(s.company_id);
  if coalesce(p_pool_size, 0) < s.pool_size - private.pool_available(p_scheme) then
    raise exception 'The pool can''t be smaller than the % options already granted', s.pool_size - private.pool_available(p_scheme)
      using errcode = 'P0001', hint = 'invalid';
  end if;
  update public.option_schemes set pool_size = p_pool_size where id = p_scheme;
end;
$$;

-- The HMRC deadline for notifying an EMI grant: 6 July after the end of the tax year (5 April)
-- in which it was granted.
create function private.emi_notify_by(p_grant_date date)
returns date
language sql
immutable
set search_path = ''
as $$
  select make_date(
    extract(year from p_grant_date)::int + case when p_grant_date > make_date(extract(year from p_grant_date)::int, 4, 5) then 1 else 0 end,
    7, 6)
$$;
revoke execute on function private.emi_notify_by(date) from public, anon, authenticated;

create function public.grant_options(
  p_scheme uuid,
  p_holder uuid,
  p_quantity bigint,
  p_exercise_price_pence numeric,
  p_grant_date date,
  p_vesting_start date default null,
  p_cliff_months integer default 12,
  p_total_months integer default 48,
  p_vest_every_months integer default 1,
  p_acceleration text default 'none',
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.option_schemes;
  me uuid;
  v_id uuid;
  v_item uuid;
  v_name text;
begin
  select * into s from public.option_schemes where id = p_scheme;
  if not found then
    raise exception 'Scheme not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  me := private.require_equity_founder(s.company_id);
  select name into v_name from public.stakeholders where id = p_holder and company_id = s.company_id;
  if v_name is null then
    raise exception 'Choose a holder from this company''s cap table' using errcode = 'P0001', hint = 'invalid';
  end if;
  if coalesce(p_quantity, 0) <= 0 then
    raise exception 'Grant more than 0 options' using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_quantity > private.pool_available(p_scheme) then
    raise exception 'Only % options are left in the % pool', private.pool_available(p_scheme), s.name
      using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_grant_date is null or p_grant_date > current_date then
    raise exception 'The grant date can''t be in the future' using errcode = 'P0001', hint = 'invalid';
  end if;
  if coalesce(p_exercise_price_pence, -1) < 0 then
    raise exception 'Set an exercise price (it can be 0)' using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_cliff_months > p_total_months then
    raise exception 'The cliff can''t be longer than the vesting period' using errcode = 'P0001', hint = 'invalid';
  end if;
  if s.kind = 'emi' then
    insert into public.compliance_items (company_id, title, category, due_date, status, statutory)
    values (s.company_id, format('Notify HMRC of the EMI option grant to %s on %s', v_name, to_char(p_grant_date, 'FMDD Mon YYYY')),
      'HMRC', private.emi_notify_by(p_grant_date),
      (case when private.emi_notify_by(p_grant_date) < current_date then 'overdue' else 'upcoming' end)::public.compliance_status, true)
    returning id into v_item;
  end if;
  insert into public.option_grants (company_id, scheme_id, holder_id, quantity, exercise_price_pence, grant_date, vesting_start,
    cliff_months, total_months, vest_every_months, acceleration, compliance_item_id, note, created_by)
  values (s.company_id, p_scheme, p_holder, p_quantity, p_exercise_price_pence, p_grant_date, coalesce(p_vesting_start, p_grant_date),
    p_cliff_months, p_total_months, p_vest_every_months, coalesce(p_acceleration, 'none'), v_item, left(coalesce(p_note, ''), 1000), me)
  returning id into v_id;
  insert into public.activity_events (company_id, type, summary, actor_id)
  values (s.company_id, 'raise', format('Granted %s %s options to %s', p_quantity, upper(s.kind), v_name), me);
  return v_id;
end;
$$;

-- Records options given up. They go back to the pool.
create function public.lapse_options(p_grant uuid, p_quantity bigint, p_date date, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.option_grants;
  me uuid;
begin
  select * into g from public.option_grants where id = p_grant;
  if not found then
    raise exception 'Grant not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  me := private.require_equity_founder(g.company_id);
  if coalesce(p_quantity, 0) <= 0 or p_quantity > g.quantity - g.lapsed_quantity - private.options_exercised(p_grant) then
    raise exception 'Only % options on this grant can lapse', g.quantity - g.lapsed_quantity - private.options_exercised(p_grant)
      using errcode = 'P0001', hint = 'invalid';
  end if;
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Say why they lapsed' using errcode = 'P0001', hint = 'invalid';
  end if;
  update public.option_grants set lapsed_quantity = lapsed_quantity + p_quantity, lapsed_on = coalesce(p_date, current_date),
    lapse_reason = left(trim(p_reason), 500)
  where id = p_grant;
  insert into public.activity_events (company_id, type, summary, actor_id)
  values (g.company_id, 'raise', format('%s options lapsed: %s', p_quantity, left(trim(p_reason), 200)), me);
end;
$$;

-- Exercising options issues shares: an allotment draft at the exercise price, linked to the
-- grant, for the founder to check and record like any other.
create function public.exercise_options(p_grant uuid, p_quantity bigint, p_date date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.option_grants;
  s public.option_schemes;
  v_id uuid;
begin
  select * into g from public.option_grants where id = p_grant;
  if not found then
    raise exception 'Grant not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  perform private.require_equity_founder(g.company_id);
  select * into s from public.option_schemes where id = g.scheme_id;
  if coalesce(p_quantity, 0) <= 0 or p_quantity > g.quantity - g.lapsed_quantity - private.options_exercised(p_grant) then
    raise exception 'Only % options on this grant can be exercised', g.quantity - g.lapsed_quantity - private.options_exercised(p_grant)
      using errcode = 'P0001', hint = 'invalid';
  end if;
  v_id := public.add_equity_draft(g.company_id, 'allotment', coalesce(p_date, current_date), s.share_class_id, null, g.holder_id,
    p_quantity, g.exercise_price_pence, 'none', format('Option exercise (%s)', s.name));
  update public.equity_events set option_grant_id = p_grant where id = v_id;
  return v_id;
end;
$$;

create function public.add_instrument(
  p_company uuid,
  p_kind text,
  p_holder uuid,
  p_principal_pence numeric,
  p_issue_date date,
  p_discount_pct numeric default 0,
  p_valuation_cap_pence numeric default null,
  p_interest_pct numeric default 0,
  p_longstop_date date default null,
  p_warrant_shares bigint default null,
  p_warrant_price_pence numeric default null,
  p_class uuid default null,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_equity_founder(p_company);
  v_id uuid;
begin
  if p_kind not in ('asa', 'cln', 'warrant') then
    raise exception 'Choose an ASA, a convertible loan note or a warrant' using errcode = 'P0001', hint = 'invalid';
  end if;
  if not exists (select 1 from public.stakeholders where id = p_holder and company_id = p_company) then
    raise exception 'Choose a holder from this company''s cap table' using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_class is not null and not exists (select 1 from public.share_classes where id = p_class and company_id = p_company) then
    raise exception 'Choose one of this company''s share classes' using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_kind = 'warrant' and coalesce(p_warrant_shares, 0) <= 0 then
    raise exception 'Say how many shares the warrant is over' using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_kind <> 'warrant' and coalesce(p_principal_pence, 0) <= 0 then
    raise exception 'Enter the amount invested' using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_issue_date is null or p_issue_date > current_date then
    raise exception 'The issue date can''t be in the future' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.instruments (company_id, kind, holder_id, principal_pence, discount_pct, valuation_cap_pence, interest_pct,
    warrant_shares, warrant_price_pence, share_class_id, issue_date, longstop_date, note, created_by)
  values (p_company, p_kind, p_holder, case when p_kind = 'warrant' then 0 else p_principal_pence end, coalesce(p_discount_pct, 0),
    p_valuation_cap_pence, coalesce(p_interest_pct, 0),
    case when p_kind = 'warrant' then p_warrant_shares end, case when p_kind = 'warrant' then p_warrant_price_pence end,
    p_class, p_issue_date, p_longstop_date, left(coalesce(p_note, ''), 1000), me)
  returning id into v_id;
  return v_id;
end;
$$;

-- Converting issues shares: an allotment draft linked to the instrument. The price per share is
-- what the money converted at, so "raised" includes it.
create function public.convert_instrument(p_instrument uuid, p_quantity bigint, p_date date, p_class uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.instruments;
  v_id uuid;
begin
  select * into i from public.instruments where id = p_instrument;
  if not found then
    raise exception 'Instrument not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  perform private.require_equity_founder(i.company_id);
  if i.status <> 'outstanding' or exists (
    select 1 from public.equity_events e where e.instrument_id = p_instrument
    and not exists (select 1 from public.equity_events r where r.reverses_event_id = e.id)) then
    raise exception 'This instrument has already converted or ended' using errcode = 'P0001', hint = 'conflict';
  end if;
  if coalesce(p_class, i.share_class_id) is null then
    raise exception 'Choose the share class it converts into' using errcode = 'P0001', hint = 'invalid';
  end if;
  v_id := public.add_equity_draft(i.company_id, 'allotment', coalesce(p_date, current_date), coalesce(p_class, i.share_class_id), null,
    i.holder_id, p_quantity,
    case when i.kind = 'warrant' then i.warrant_price_pence else round(i.principal_pence / nullif(p_quantity, 0), 8) end,
    'none', format('Conversion of %s', case i.kind when 'asa' then 'ASA' when 'cln' then 'loan note' else 'warrant' end));
  update public.equity_events set instrument_id = p_instrument where id = v_id;
  return v_id;
end;
$$;

create function public.end_instrument(p_instrument uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.instruments;
begin
  select * into i from public.instruments where id = p_instrument;
  if not found then
    raise exception 'Instrument not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  perform private.require_equity_founder(i.company_id);
  if p_status not in ('repaid', 'lapsed', 'outstanding') then
    raise exception 'Choose repaid or lapsed' using errcode = 'P0001', hint = 'invalid';
  end if;
  update public.instruments set status = p_status where id = p_instrument;
end;
$$;

create function public.save_round_scenario(p_company uuid, p_name text, p_inputs jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_equity_founder(p_company);
  v_id uuid;
begin
  if length(trim(coalesce(p_name, ''))) = 0 then
    raise exception 'Name the scenario' using errcode = 'P0001', hint = 'invalid';
  end if;
  if (select count(*) from public.round_scenarios where company_id = p_company) >= 50 then
    raise exception 'Delete an old scenario first (50 at most)' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.round_scenarios (company_id, name, inputs, created_by)
  values (p_company, left(trim(p_name), 80), p_inputs, me)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.delete_round_scenario(p_scenario uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company uuid;
begin
  select company_id into v_company from public.round_scenarios where id = p_scenario;
  if v_company is null then
    raise exception 'Scenario not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  perform private.require_equity_founder(v_company);
  delete from public.round_scenarios where id = p_scenario;
end;
$$;

revoke execute on function
  public.create_option_scheme(uuid, text, text, uuid, bigint),
  public.resize_option_pool(uuid, bigint),
  public.grant_options(uuid, uuid, bigint, numeric, date, date, integer, integer, integer, text, text),
  public.lapse_options(uuid, bigint, date, text),
  public.exercise_options(uuid, bigint, date),
  public.add_instrument(uuid, text, uuid, numeric, date, numeric, numeric, numeric, date, bigint, numeric, uuid, text),
  public.convert_instrument(uuid, bigint, date, uuid),
  public.end_instrument(uuid, text),
  public.save_round_scenario(uuid, text, jsonb),
  public.delete_round_scenario(uuid)
from public, anon;
grant execute on function
  public.create_option_scheme(uuid, text, text, uuid, bigint),
  public.resize_option_pool(uuid, bigint),
  public.grant_options(uuid, uuid, bigint, numeric, date, date, integer, integer, integer, text, text),
  public.lapse_options(uuid, bigint, date, text),
  public.exercise_options(uuid, bigint, date),
  public.add_instrument(uuid, text, uuid, numeric, date, numeric, numeric, numeric, date, bigint, numeric, uuid, text),
  public.convert_instrument(uuid, bigint, date, uuid),
  public.end_instrument(uuid, text),
  public.save_round_scenario(uuid, text, jsonb),
  public.delete_round_scenario(uuid)
to authenticated;

alter publication supabase_realtime add table public.option_schemes, public.option_grants, public.instruments, public.round_scenarios;
