-- Cap table core (Phase 25, docs/CAP-TABLE-DATA-ROOM.md): share classes, the people and
-- entities that hold shares, and an insert-only history of equity events from which the cap
-- table is computed "as at" any date.
--
-- share_classes   a company's classes of share (ordinary, A ordinary, preference ...)
-- stakeholders    shareholders: people, entities, universities, option pools, trusts
-- equity_events   allotments, transfers, buybacks, cancellations and reversals. Drafts can be
--                 changed or deleted; once recorded an event never changes (D115). A mistake
--                 is corrected with a reversal, which takes the original's date so the error
--                 disappears from every "as at" view while both rows stay in the history.
--
-- Founders only read and write equity (D116): holdings are personal and commercially
-- sensitive. Share counts are bigint, money is pence in numeric, never floats.

create table public.share_classes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  -- Nominal (par) value per share, in pence: £0.0001 is 0.01.
  nominal_value_pence numeric(24, 8) not null default 0.01 check (nominal_value_pence >= 0),
  votes_per_share numeric(10, 4) not null default 1 check (votes_per_share >= 0),
  -- 0 for ordinary shares; 1 for a 1x liquidation preference.
  liquidation_pref_multiple numeric(6, 2) not null default 0 check (liquidation_pref_multiple >= 0),
  participating boolean not null default false,
  -- Higher is paid first on an exit.
  seniority integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (company_id, name)
);
create index share_classes_created_by_idx on public.share_classes (created_by);

create table public.stakeholders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null default 'person' check (kind in ('person', 'entity', 'university', 'option_pool', 'trust')),
  name text not null check (length(trim(name)) between 1 and 120),
  email text not null default '' check (email = '' or email like '%_@_%'),
  is_founder boolean not null default false,
  is_employee boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index stakeholders_company_id_idx on public.stakeholders (company_id);
create unique index stakeholders_company_name_idx on public.stakeholders (company_id, lower(name));
create index stakeholders_created_by_idx on public.stakeholders (created_by);

create table public.equity_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('allotment', 'transfer', 'buyback', 'cancellation', 'reversal')),
  effective_date date not null,
  share_class_id uuid not null references public.share_classes (id) on delete cascade,
  from_stakeholder_id uuid references public.stakeholders (id) on delete cascade,
  to_stakeholder_id uuid references public.stakeholders (id) on delete cascade,
  quantity bigint not null check (quantity > 0),
  -- What each share was issued or sold for, in pence. Null when there was no consideration.
  price_per_share_pence numeric(24, 8) check (price_per_share_pence >= 0),
  tax_relief text not null default 'none' check (tax_relief in ('seis', 'eis', 'none', 'pending')),
  -- Subscriber shares taken on incorporation: in the IN01 statement of capital, so no SH01.
  on_incorporation boolean not null default false check (not on_incorporation or kind = 'allotment'),
  note text not null default '' check (length(note) <= 1000),
  reverses_event_id uuid unique references public.equity_events (id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'recorded')),
  compliance_item_id uuid references public.compliance_items (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  recorded_by uuid references public.profiles (id) on delete set null,
  recorded_at timestamptz,
  created_at timestamptz not null default now(),
  check (
    (kind = 'allotment' and to_stakeholder_id is not null and from_stakeholder_id is null)
    or (kind = 'transfer' and to_stakeholder_id is not null and from_stakeholder_id is not null
        and to_stakeholder_id <> from_stakeholder_id)
    or (kind in ('buyback', 'cancellation') and from_stakeholder_id is not null and to_stakeholder_id is null)
    or (kind = 'reversal' and reverses_event_id is not null and status = 'recorded')
  ),
  check (kind = 'reversal' or reverses_event_id is null),
  check ((status = 'recorded') = (recorded_at is not null))
);
create index equity_events_company_idx on public.equity_events (company_id, effective_date);
create index equity_events_share_class_id_idx on public.equity_events (share_class_id);
create index equity_events_from_idx on public.equity_events (from_stakeholder_id);
create index equity_events_to_idx on public.equity_events (to_stakeholder_id);
create index equity_events_compliance_item_id_idx on public.equity_events (compliance_item_id);
create index equity_events_created_by_idx on public.equity_events (created_by);
create index equity_events_recorded_by_idx on public.equity_events (recorded_by);

-- A recorded event never changes. Deleting a company (or a class or holder, which only happens
-- with it) still cascades: those deletes arrive from a foreign key, one trigger level down.
create function private.protect_recorded_equity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'recorded' and pg_trigger_depth() <= 1 then
    raise exception 'A recorded equity event can''t be changed. Reverse it instead.'
      using errcode = 'P0001', hint = 'forbidden';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke execute on function private.protect_recorded_equity() from public, anon, authenticated;
create trigger equity_events_protect_recorded before update or delete on public.equity_events
  for each row execute function private.protect_recorded_equity();

alter table public.share_classes enable row level security;
alter table public.stakeholders enable row level security;
alter table public.equity_events enable row level security;
revoke all on public.share_classes, public.stakeholders, public.equity_events from anon, authenticated;
grant select on public.share_classes, public.stakeholders, public.equity_events to authenticated;
create policy "Founders read their share classes" on public.share_classes
  for select to authenticated using (private.is_company_founder(company_id));
create policy "Founders read their stakeholders" on public.stakeholders
  for select to authenticated using (private.is_company_founder(company_id));
create policy "Founders read their equity events" on public.equity_events
  for select to authenticated using (private.is_company_founder(company_id));

-- Each event's effect on holdings: + to the receiver, - from the giver. A reversal negates the
-- event it reverses. p_drafts adds drafts as if recorded, to check them before recording.
create function private.equity_deltas(p_company uuid, p_drafts uuid[] default '{}')
returns table (stakeholder_id uuid, share_class_id uuid, effective_date date, delta bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with ev as (
    select e.to_stakeholder_id, e.from_stakeholder_id, e.share_class_id, e.effective_date, e.quantity,
      coalesce(o.kind, e.kind) as base_kind,
      case when e.kind = 'reversal' then -1 else 1 end as sign
    from public.equity_events e
    left join public.equity_events o on o.id = e.reverses_event_id
    where e.company_id = p_company and (e.status = 'recorded' or e.id = any (p_drafts))
  )
  select to_stakeholder_id, share_class_id, effective_date, sign * quantity
  from ev where base_kind in ('allotment', 'transfer')
  union all
  select from_stakeholder_id, share_class_id, effective_date, -sign * quantity
  from ev where base_kind in ('transfer', 'buyback', 'cancellation')
$$;
revoke execute on function private.equity_deltas(uuid, uuid[]) from public, anon, authenticated;

-- Raises if anyone would hold fewer than zero shares of a class at the end of any day.
create function private.check_equity_holdings(p_company uuid, p_drafts uuid[] default '{}')
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r record;
begin
  select s.name as holder, c.name as class, d.effective_date, d.running into r
  from (
    select x.stakeholder_id, x.share_class_id, x.effective_date,
      sum(sum(x.delta)) over (partition by x.stakeholder_id, x.share_class_id order by x.effective_date) as running
    from private.equity_deltas(p_company, p_drafts) x
    group by 1, 2, 3
  ) d
  join public.stakeholders s on s.id = d.stakeholder_id
  join public.share_classes c on c.id = d.share_class_id
  where d.running < 0
  order by d.effective_date
  limit 1;
  if found then
    raise exception '% would hold % % shares on %. Record the shares they receive first, or fix the quantity.',
      r.holder, r.running, r.class, to_char(r.effective_date, 'FMDD Mon YYYY')
      using errcode = 'P0001', hint = 'invalid';
  end if;
end;
$$;
revoke execute on function private.check_equity_holdings(uuid, uuid[]) from public, anon, authenticated;

create function private.require_equity_founder(p_company uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_signed_in();
begin
  if not private.is_company_founder(p_company) then
    raise exception 'Only a founder can change the cap table' using errcode = 'P0001', hint = 'forbidden';
  end if;
  return me;
end;
$$;
revoke execute on function private.require_equity_founder(uuid) from public, anon, authenticated;

-- The cap table as at a date: each holder's shares of each class (recorded events only).
create function public.cap_table_as_at(p_company uuid, p_date date default current_date)
returns table (stakeholder_id uuid, share_class_id uuid, shares bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (private.is_company_founder(p_company) or auth.role() = 'service_role') then
    raise exception 'Only a founder can see the cap table' using errcode = 'P0001', hint = 'forbidden';
  end if;
  return query
    select d.stakeholder_id, d.share_class_id, sum(d.delta)::bigint
    from private.equity_deltas(p_company) d
    where d.effective_date <= p_date
    group by 1, 2
    having sum(d.delta) <> 0
    order by 3 desc;
end;
$$;

create function public.create_share_class(
  p_company uuid,
  p_name text,
  p_nominal_pence numeric default 0.01,
  p_votes numeric default 1,
  p_pref_multiple numeric default 0,
  p_participating boolean default false,
  p_seniority integer default 0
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
  if exists (select 1 from public.share_classes where company_id = p_company and lower(name) = lower(trim(p_name))) then
    raise exception 'There is already a % class', trim(p_name) using errcode = 'P0001', hint = 'conflict';
  end if;
  insert into public.share_classes (company_id, name, nominal_value_pence, votes_per_share, liquidation_pref_multiple, participating, seniority, created_by)
  values (p_company, trim(p_name), p_nominal_pence, p_votes, p_pref_multiple, p_participating, p_seniority, me)
  returning id into v_id;
  return v_id;
end;
$$;

-- Adds a stakeholder, or (with p_id) changes one.
create function public.save_stakeholder(
  p_company uuid,
  p_id uuid,
  p_kind text,
  p_name text,
  p_email text default '',
  p_is_founder boolean default false,
  p_is_employee boolean default false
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
  if exists (select 1 from public.stakeholders where company_id = p_company and lower(name) = lower(trim(p_name))
             and id is distinct from p_id) then
    raise exception '% is already on the cap table', trim(p_name) using errcode = 'P0001', hint = 'conflict';
  end if;
  if p_id is null then
    insert into public.stakeholders (company_id, kind, name, email, is_founder, is_employee, created_by)
    values (p_company, p_kind, trim(p_name), lower(trim(coalesce(p_email, ''))), p_is_founder, p_is_employee, me)
    returning id into v_id;
  else
    update public.stakeholders set kind = p_kind, name = trim(p_name), email = lower(trim(coalesce(p_email, ''))),
      is_founder = p_is_founder, is_employee = p_is_employee
    where id = p_id and company_id = p_company
    returning id into v_id;
    if v_id is null then
      raise exception 'Stakeholder not found' using errcode = 'P0001', hint = 'not_found';
    end if;
  end if;
  return v_id;
end;
$$;

create function public.add_equity_draft(
  p_company uuid,
  p_kind text,
  p_date date,
  p_class uuid,
  p_from uuid,
  p_to uuid,
  p_quantity bigint,
  p_price_pence numeric default null,
  p_tax_relief text default 'none',
  p_note text default '',
  p_on_incorporation boolean default false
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
  if p_kind not in ('allotment', 'transfer', 'buyback', 'cancellation') then
    raise exception 'Choose an allotment, transfer, buyback or cancellation' using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_date is null or p_date > current_date then
    raise exception 'The date can''t be in the future' using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'The number of shares must be more than 0' using errcode = 'P0001', hint = 'invalid';
  end if;
  if not exists (select 1 from public.share_classes where id = p_class and company_id = p_company) then
    raise exception 'Choose one of this company''s share classes' using errcode = 'P0001', hint = 'invalid';
  end if;
  if (p_from is not null and not exists (select 1 from public.stakeholders where id = p_from and company_id = p_company))
     or (p_to is not null and not exists (select 1 from public.stakeholders where id = p_to and company_id = p_company)) then
    raise exception 'Choose stakeholders from this company''s cap table' using errcode = 'P0001', hint = 'invalid';
  end if;
  if (p_kind = 'allotment' and (p_to is null or p_from is not null))
     or (p_kind = 'transfer' and (p_to is null or p_from is null or p_to = p_from))
     or (p_kind in ('buyback', 'cancellation') and (p_from is null or p_to is not null)) then
    raise exception 'An allotment needs a receiver; a transfer needs two different holders; a buyback or cancellation needs the holder'
      using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_tax_relief in ('seis', 'eis') and p_kind <> 'allotment' then
    raise exception 'Only newly allotted shares can qualify for SEIS or EIS' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.equity_events (company_id, kind, effective_date, share_class_id, from_stakeholder_id, to_stakeholder_id,
    quantity, price_per_share_pence, tax_relief, note, on_incorporation, created_by)
  values (p_company, p_kind, p_date, p_class, p_from, p_to, p_quantity, p_price_pence, coalesce(p_tax_relief, 'none'),
    left(coalesce(p_note, ''), 1000), p_kind = 'allotment' and coalesce(p_on_incorporation, false), me)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.delete_equity_draft(p_event uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.equity_events;
begin
  select * into e from public.equity_events where id = p_event;
  if not found then
    raise exception 'Event not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  perform private.require_equity_founder(e.company_id);
  if e.status <> 'draft' then
    raise exception 'A recorded equity event can''t be changed. Reverse it instead.' using errcode = 'P0001', hint = 'forbidden';
  end if;
  delete from public.equity_events where id = p_event;
end;
$$;

-- The SH01 deadline for shares allotted on a date: one compliance item per date, shared by
-- every allotment that day.
create function private.sh01_item(p_company uuid, p_date date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text := format('File SH01 (return of allotment) for shares allotted on %s', to_char(p_date, 'FMDD Mon YYYY'));
  v_due date := (p_date + interval '1 month')::date;
  v_id uuid;
begin
  select id into v_id from public.compliance_items where company_id = p_company and title = v_title;
  if v_id is null then
    insert into public.compliance_items (company_id, title, category, due_date, status, statutory)
    values (p_company, v_title, 'Companies House', v_due,
      (case when v_due < current_date then 'overdue' else 'upcoming' end)::public.compliance_status, true)
    returning id into v_id;
  end if;
  return v_id;
end;
$$;
revoke execute on function private.sh01_item(uuid, date) from public, anon, authenticated;

-- Records drafts together. Nobody may end up holding fewer than zero shares on any day.
-- Allotments after incorporation get their SH01 deadline on Stay legal. Returns how many were recorded.
create function public.record_equity_events(p_company uuid, p_events uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_equity_founder(p_company);
  v_count integer;
  d date;
begin
  if coalesce(cardinality(p_events), 0) = 0 then
    raise exception 'Choose the events to record' using errcode = 'P0001', hint = 'invalid';
  end if;
  select count(*) into v_count from public.equity_events
  where id = any (p_events) and company_id = p_company and status = 'draft';
  if v_count <> (select count(distinct x) from unnest(p_events) x) then
    raise exception 'Only this company''s drafts can be recorded' using errcode = 'P0001', hint = 'invalid';
  end if;
  perform private.check_equity_holdings(p_company, p_events);
  -- Link the SH01 deadlines while they're still drafts: recorded rows can't change.
  for d in select distinct effective_date from public.equity_events where id = any (p_events) and kind = 'allotment' and not on_incorporation loop
    update public.equity_events set compliance_item_id = private.sh01_item(p_company, d)
    where id = any (p_events) and kind = 'allotment' and not on_incorporation and effective_date = d;
  end loop;
  update public.equity_events set status = 'recorded', recorded_by = me, recorded_at = now()
  where id = any (p_events);
  insert into public.activity_events (company_id, type, summary, actor_id)
  values (p_company, 'raise', format('Recorded %s equity %s on the cap table', v_count,
    case when v_count = 1 then 'event' else 'events' end), me);
  return v_count;
end;
$$;

-- Corrects a recorded event by reversing it. The reversal takes the original's date, so the
-- mistake disappears from every "as at" view; both rows stay in the history.
create function public.reverse_equity_event(p_event uuid, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.equity_events;
  me uuid;
  v_id uuid;
begin
  select * into e from public.equity_events where id = p_event;
  if not found then
    raise exception 'Event not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  me := private.require_equity_founder(e.company_id);
  if e.status <> 'recorded' or e.kind = 'reversal' then
    raise exception 'Only a recorded event can be reversed' using errcode = 'P0001', hint = 'invalid';
  end if;
  if exists (select 1 from public.equity_events where reverses_event_id = p_event) then
    raise exception 'This event is already reversed' using errcode = 'P0001', hint = 'conflict';
  end if;
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Say why it''s being reversed' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.equity_events (company_id, kind, effective_date, share_class_id, from_stakeholder_id, to_stakeholder_id,
    quantity, price_per_share_pence, note, reverses_event_id, status, created_by, recorded_by, recorded_at)
  values (e.company_id, 'reversal', e.effective_date, e.share_class_id, e.from_stakeholder_id, e.to_stakeholder_id,
    e.quantity, e.price_per_share_pence, left(trim(p_reason), 1000), e.id, 'recorded', me, me, now())
  returning id into v_id;
  perform private.check_equity_holdings(e.company_id);
  insert into public.activity_events (company_id, type, summary, actor_id)
  values (e.company_id, 'raise', format('Reversed a %s of %s shares: %s', e.kind, e.quantity, left(trim(p_reason), 200)), me);
  return v_id;
end;
$$;

-- Imports a spreadsheet of holdings as allotment drafts, adding classes and holders by name.
-- Rows: {"holder", "email", "kind", "class", "shares", "price_pence", "date", "tax_relief"}.
-- Returns how many drafts were added; the founder reviews and records them.
create function public.import_cap_table(p_company uuid, p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_equity_founder(p_company);
  r jsonb;
  n integer := 0;
  v_class uuid;
  v_holder uuid;
  v_name text;
  v_class_name text;
begin
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'The file has no rows' using errcode = 'P0001', hint = 'invalid';
  end if;
  if jsonb_array_length(p_rows) > 500 then
    raise exception 'Import at most 500 rows at a time' using errcode = 'P0001', hint = 'invalid';
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    n := n + 1;
    v_name := trim(coalesce(r ->> 'holder', ''));
    v_class_name := coalesce(nullif(trim(coalesce(r ->> 'class', '')), ''), 'Ordinary');
    if v_name = '' then
      raise exception 'Row %: the holder''s name is missing', n using errcode = 'P0001', hint = 'invalid';
    end if;
    if coalesce((r ->> 'shares')::numeric, 0) <= 0 or (r ->> 'shares')::numeric <> trunc((r ->> 'shares')::numeric) then
      raise exception 'Row %: shares must be a whole number above 0', n using errcode = 'P0001', hint = 'invalid';
    end if;
    select id into v_class from public.share_classes where company_id = p_company and lower(name) = lower(v_class_name);
    if v_class is null then
      insert into public.share_classes (company_id, name, created_by) values (p_company, v_class_name, me) returning id into v_class;
    end if;
    select id into v_holder from public.stakeholders where company_id = p_company and lower(name) = lower(v_name);
    if v_holder is null then
      insert into public.stakeholders (company_id, kind, name, email, created_by)
      values (p_company,
        case when r ->> 'kind' in ('person', 'entity', 'university', 'option_pool', 'trust') then r ->> 'kind' else 'person' end,
        v_name, lower(trim(coalesce(r ->> 'email', ''))), me)
      returning id into v_holder;
    end if;
    begin
      perform public.add_equity_draft(p_company, 'allotment', coalesce((r ->> 'date')::date, current_date), v_class, null, v_holder,
        (r ->> 'shares')::bigint, nullif(r ->> 'price_pence', '')::numeric,
        case when r ->> 'tax_relief' in ('seis', 'eis', 'pending') then r ->> 'tax_relief' else 'none' end, 'Imported');
    exception when others then
      raise exception 'Row %: %', n, sqlerrm using errcode = 'P0001', hint = 'invalid';
    end;
  end loop;
  return n;
end;
$$;

revoke execute on function
  public.cap_table_as_at(uuid, date),
  public.create_share_class(uuid, text, numeric, numeric, numeric, boolean, integer),
  public.save_stakeholder(uuid, uuid, text, text, text, boolean, boolean),
  public.add_equity_draft(uuid, text, date, uuid, uuid, uuid, bigint, numeric, text, text, boolean),
  public.delete_equity_draft(uuid),
  public.record_equity_events(uuid, uuid[]),
  public.reverse_equity_event(uuid, text),
  public.import_cap_table(uuid, jsonb)
from public, anon;
grant execute on function
  public.cap_table_as_at(uuid, date),
  public.create_share_class(uuid, text, numeric, numeric, numeric, boolean, integer),
  public.save_stakeholder(uuid, uuid, text, text, text, boolean, boolean),
  public.add_equity_draft(uuid, text, date, uuid, uuid, uuid, bigint, numeric, text, text, boolean),
  public.delete_equity_draft(uuid),
  public.record_equity_events(uuid, uuid[]),
  public.reverse_equity_event(uuid, text),
  public.import_cap_table(uuid, jsonb)
to authenticated;
grant execute on function public.cap_table_as_at(uuid, date) to service_role;

alter publication supabase_realtime add table public.share_classes, public.stakeholders, public.equity_events;
