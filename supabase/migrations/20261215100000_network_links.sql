-- co-fndr links (Phase 31, docs/CAP-TABLE-DATA-ROOM.md; docs/claude-code-prompt-founder-network.md
-- Part B). The network is a separate app that works without founderOS; these are optional,
-- founder-controlled links, off unless the platform switches the network on (D125).
--
-- founder_vesting      founders' own shares subject to vesting (reverse vesting), with leaver terms
-- network_connections  a company's consent to push to co-fndr: which fields, since when
-- network_requests     co-founder, role, student project and expert help requests, drafted here
--                      and sent to co-fndr only by a founder, through Network Connect
--
-- Nothing sent may advertise an investment (FCA financial promotion rules): the same phrases the
-- network site blocks are refused here.

create table public.founder_vesting (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  stakeholder_id uuid not null unique references public.stakeholders (id) on delete cascade,
  shares bigint not null check (shares > 0),
  vesting_start date not null,
  cliff_months integer not null default 12 check (cliff_months between 0 and 120),
  total_months integer not null default 48 check (total_months between 1 and 240),
  leaver_terms text not null default 'good_bad' check (leaver_terms in ('good_bad', 'time_based', 'none')),
  note text not null default '' check (length(note) <= 1000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (cliff_months <= total_months)
);
create index founder_vesting_company_idx on public.founder_vesting (company_id);
create index founder_vesting_created_by_idx on public.founder_vesting (created_by);

create table public.network_connections (
  company_id uuid primary key references public.companies (id) on delete cascade,
  connected boolean not null default false,
  -- The fields the founder agreed to send, e.g. {company_name, request_text, contact_email}.
  fields text[] not null default '{}',
  connected_by uuid references public.profiles (id) on delete set null,
  connected_at timestamptz,
  disconnected_at timestamptz
);
create index network_connections_connected_by_idx on public.network_connections (connected_by);

create table public.network_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('cofounder', 'role', 'student_project', 'expert_help')),
  title text not null check (length(trim(title)) between 1 and 120),
  description text not null default '' check (length(description) <= 2000),
  skills text[] not null default '{}',
  commitment text not null default '' check (length(commitment) <= 120),
  pay text not null default 'unpaid' check (pay in ('paid', 'unpaid', 'equity', 'credit_only')),
  academic_credit boolean not null default false,
  -- Expert help: the CfE pillar it falls under.
  pillar text check (pillar in ('legal_ip', 'finance_funding', 'project_management', 'hr_operations', 'commercialisation_design')),
  closes_on date,
  status text not null default 'draft'
    check (status in ('draft', 'submitted', 'live', 'matched', 'closed', 'rejected', 'withdrawn')),
  external_ref text,
  submitted_at timestamptz,
  synced_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (kind = 'expert_help' or pillar is null)
);
create index network_requests_company_idx on public.network_requests (company_id, created_at desc);
create index network_requests_outbox_idx on public.network_requests (status) where synced_at is null;
create index network_requests_created_by_idx on public.network_requests (created_by);

alter table public.founder_vesting enable row level security;
alter table public.network_connections enable row level security;
alter table public.network_requests enable row level security;
revoke all on public.founder_vesting, public.network_connections, public.network_requests from anon, authenticated;
grant select on public.founder_vesting, public.network_connections, public.network_requests to authenticated;
create policy "Founders read founder vesting" on public.founder_vesting
  for select to authenticated using (private.is_company_founder(company_id));
create policy "Founders read the network connection" on public.network_connections
  for select to authenticated using (private.is_company_founder(company_id));
-- Requests are ordinary company work: founders and teammates draft them.
create policy "Founders and teammates read network requests" on public.network_requests
  for select to authenticated using (private.member_role(company_id) in ('founder', 'teammate'));

-- Founder vesting -----------------------------------------------------------------------------

create function public.save_founder_vesting(
  p_company uuid,
  p_stakeholder uuid,
  p_shares bigint,
  p_vesting_start date,
  p_cliff_months integer default 12,
  p_total_months integer default 48,
  p_leaver_terms text default 'good_bad',
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_equity_founder(p_company);
  v_held bigint;
begin
  if not exists (select 1 from public.stakeholders where id = p_stakeholder and company_id = p_company and is_founder) then
    raise exception 'Choose one of the company''s founders' using errcode = 'P0001', hint = 'invalid';
  end if;
  select coalesce(sum(delta), 0) into v_held from private.equity_deltas(p_company) where stakeholder_id = p_stakeholder;
  if coalesce(p_shares, 0) <= 0 or p_shares > v_held then
    raise exception 'Vest at most the % shares they hold (recorded)', v_held using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_cliff_months > p_total_months then
    raise exception 'The cliff can''t be longer than the vesting period' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.founder_vesting (company_id, stakeholder_id, shares, vesting_start, cliff_months, total_months, leaver_terms, note, created_by)
  values (p_company, p_stakeholder, p_shares, p_vesting_start, p_cliff_months, p_total_months, p_leaver_terms, left(coalesce(p_note, ''), 1000), me)
  on conflict (stakeholder_id) do update set shares = excluded.shares, vesting_start = excluded.vesting_start,
    cliff_months = excluded.cliff_months, total_months = excluded.total_months, leaver_terms = excluded.leaver_terms, note = excluded.note;
end;
$$;

create function public.delete_founder_vesting(p_stakeholder uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company uuid;
begin
  select company_id into v_company from public.founder_vesting where stakeholder_id = p_stakeholder;
  if v_company is null then
    raise exception 'No vesting to remove' using errcode = 'P0001', hint = 'not_found';
  end if;
  perform private.require_equity_founder(v_company);
  delete from public.founder_vesting where stakeholder_id = p_stakeholder;
end;
$$;

-- Network requests ----------------------------------------------------------------------------

-- The phrases the network site refuses in venture-facing text (FCA financial promotion).
create function private.network_text_problem(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when lower(p_text) ~ '(invest in|investment opportunit|funding round open|round is open|equity available|buy shares|seis/eis relief available|guaranteed return)'
      then 'Network posts can''t advertise investment. Remove anything about investing or a funding round; the network arranges introductions to funders at events.'
  end
$$;
revoke execute on function private.network_text_problem(text) from public, anon, authenticated;

create function public.save_network_request(
  p_company uuid,
  p_id uuid,
  p_kind text,
  p_title text,
  p_description text,
  p_skills text[],
  p_commitment text,
  p_pay text,
  p_academic_credit boolean,
  p_pillar text,
  p_closes_on date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_signed_in();
  v_id uuid;
  v_problem text;
begin
  if coalesce(private.member_role(p_company)::text, '') not in ('founder', 'teammate') then
    raise exception 'Only founders and teammates can draft network requests' using errcode = 'P0001', hint = 'forbidden';
  end if;
  v_problem := private.network_text_problem(coalesce(p_title, '') || ' ' || coalesce(p_description, ''));
  if v_problem is not null then
    raise exception '%', v_problem using errcode = 'P0001', hint = 'invalid';
  end if;
  if p_id is null then
    insert into public.network_requests (company_id, kind, title, description, skills, commitment, pay, academic_credit, pillar, closes_on, created_by)
    values (p_company, p_kind, trim(p_title), left(trim(coalesce(p_description, '')), 2000),
      coalesce((select array_agg(left(trim(s), 60)) from unnest(p_skills) s where trim(s) <> ''), '{}'),
      left(trim(coalesce(p_commitment, '')), 120), p_pay, coalesce(p_academic_credit, false),
      case when p_kind = 'expert_help' then p_pillar end, p_closes_on, me)
    returning id into v_id;
  else
    update public.network_requests set kind = p_kind, title = trim(p_title), description = left(trim(coalesce(p_description, '')), 2000),
      skills = coalesce((select array_agg(left(trim(s), 60)) from unnest(p_skills) s where trim(s) <> ''), '{}'),
      commitment = left(trim(coalesce(p_commitment, '')), 120), pay = p_pay, academic_credit = coalesce(p_academic_credit, false),
      pillar = case when p_kind = 'expert_help' then p_pillar end, closes_on = p_closes_on
    where id = p_id and company_id = p_company and status = 'draft'
    returning id into v_id;
    if v_id is null then
      raise exception 'Only drafts can be changed' using errcode = 'P0001', hint = 'invalid';
    end if;
  end if;
  return v_id;
end;
$$;

create function public.delete_network_request(p_request uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.network_requests;
begin
  select * into r from public.network_requests where id = p_request;
  if not found or coalesce(private.member_role(r.company_id)::text, '') not in ('founder', 'teammate') then
    raise exception 'Request not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  if r.status <> 'draft' then
    raise exception 'Only drafts can be deleted; close a sent request instead' using errcode = 'P0001', hint = 'invalid';
  end if;
  delete from public.network_requests where id = p_request;
end;
$$;

-- Network Connect: a founder agrees which fields may go to co-fndr. One-way; disconnecting
-- withdraws everything sent, which the sync then deletes on the network side.
create function public.connect_network(p_company uuid, p_fields text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_signed_in();
begin
  if not private.is_company_founder(p_company) then
    raise exception 'Only a founder can connect to the network' using errcode = 'P0001', hint = 'forbidden';
  end if;
  if not ('request_text' = any (coalesce(p_fields, '{}'))) then
    raise exception 'Requests need their text shared to appear on the network' using errcode = 'P0001', hint = 'invalid';
  end if;
  if exists (select 1 from unnest(p_fields) f where f not in ('company_name', 'company_description', 'request_text', 'contact_email', 'stage')) then
    raise exception 'Unknown field' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.network_connections (company_id, connected, fields, connected_by, connected_at, disconnected_at)
  values (p_company, true, p_fields, me, now(), null)
  on conflict (company_id) do update set connected = true, fields = excluded.fields, connected_by = me, connected_at = now(), disconnected_at = null;
  insert into public.activity_events (company_id, type, summary, actor_id)
  values (p_company, 'run', format('Connected to co-fndr, sharing: %s', array_to_string(p_fields, ', ')), me);
end;
$$;

create function public.disconnect_network(p_company uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_signed_in();
  v_n integer;
begin
  if not private.is_company_founder(p_company) then
    raise exception 'Only a founder can disconnect' using errcode = 'P0001', hint = 'forbidden';
  end if;
  update public.network_connections set connected = false, disconnected_at = now() where company_id = p_company;
  update public.network_requests set status = 'withdrawn', synced_at = null
  where company_id = p_company and status in ('submitted', 'live', 'matched');
  get diagnostics v_n = row_count;
  insert into public.activity_events (company_id, type, summary, actor_id)
  values (p_company, 'run', format('Disconnected from co-fndr; %s request(s) withdrawn', v_n), me);
  return v_n;
end;
$$;

-- A founder sends a draft to co-fndr. It goes through the network's own moderation there.
create function public.submit_network_request(p_request uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_signed_in();
  r public.network_requests;
begin
  select * into r from public.network_requests where id = p_request;
  if not found or not private.is_company_founder(r.company_id) then
    raise exception 'Only a founder can send a request to the network' using errcode = 'P0001', hint = 'forbidden';
  end if;
  if not coalesce((select connected from public.network_connections where company_id = r.company_id), false) then
    raise exception 'Connect to co-fndr first, and choose what to share' using errcode = 'P0001', hint = 'invalid';
  end if;
  if r.status <> 'draft' then
    raise exception 'This request has already been sent' using errcode = 'P0001', hint = 'conflict';
  end if;
  update public.network_requests set status = 'submitted', submitted_at = now(), synced_at = null where id = p_request;
  insert into public.activity_events (company_id, type, summary, actor_id)
  values (r.company_id, 'run', format('Sent to co-fndr: %s', r.title), me);
end;
$$;

create function public.close_network_request(p_request uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.network_requests;
begin
  select * into r from public.network_requests where id = p_request;
  if not found or not private.is_company_founder(r.company_id) then
    raise exception 'Only a founder can close a request' using errcode = 'P0001', hint = 'forbidden';
  end if;
  update public.network_requests set status = 'closed', synced_at = null
  where id = p_request and status in ('submitted', 'live', 'matched');
end;
$$;

-- Service role: what the sync must push (new and changed requests, with only the consented
-- fields) and what it must delete (withdrawn), and the network's answer for each.
create function public.network_outbox(p_limit integer default 50)
returns table (request_id uuid, company_id uuid, action text, payload jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.company_id,
    case when r.status = 'withdrawn' or not coalesce(n.connected, false) then 'delete' else 'upsert' end,
    case when r.status = 'withdrawn' or not coalesce(n.connected, false) then jsonb_build_object('external_ref', r.external_ref)
    else jsonb_strip_nulls(jsonb_build_object(
      'request_id', r.id, 'kind', r.kind, 'status', r.status,
      'title', case when 'request_text' = any (n.fields) then r.title end,
      'description', case when 'request_text' = any (n.fields) then r.description end,
      'skills', r.skills, 'commitment', r.commitment, 'pay', r.pay, 'academic_credit', r.academic_credit,
      'pillar', r.pillar, 'closes_on', r.closes_on,
      'company_name', case when 'company_name' = any (n.fields) then c.name end,
      'company_description', case when 'company_description' = any (n.fields) then c.description end,
      'stage', case when 'stage' = any (n.fields) then c.stage::text end,
      'contact_email', case when 'contact_email' = any (n.fields) then (select p.email from public.profiles p where p.id = r.created_by) end,
      'notice', 'This is not an offer or invitation to invest.'))
    end
  from public.network_requests r
  join public.companies c on c.id = r.company_id
  left join public.network_connections n on n.company_id = r.company_id
  where r.synced_at is null and r.status in ('submitted', 'closed', 'withdrawn')
  order by r.submitted_at nulls last
  limit p_limit
$$;

create function public.record_network_sync(p_request uuid, p_status text, p_external_ref text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status not in ('live', 'matched', 'closed', 'rejected', 'withdrawn') then
    raise exception 'Unknown network status' using errcode = 'P0001', hint = 'invalid';
  end if;
  update public.network_requests set status = p_status, external_ref = coalesce(p_external_ref, external_ref), synced_at = now()
  where id = p_request;
end;
$$;

revoke execute on function
  public.save_founder_vesting(uuid, uuid, bigint, date, integer, integer, text, text),
  public.delete_founder_vesting(uuid),
  public.save_network_request(uuid, uuid, text, text, text, text[], text, text, boolean, text, date),
  public.delete_network_request(uuid),
  public.connect_network(uuid, text[]),
  public.disconnect_network(uuid),
  public.submit_network_request(uuid),
  public.close_network_request(uuid),
  public.network_outbox(integer),
  public.record_network_sync(uuid, text, text)
from public, anon;
grant execute on function
  public.save_founder_vesting(uuid, uuid, bigint, date, integer, integer, text, text),
  public.delete_founder_vesting(uuid),
  public.save_network_request(uuid, uuid, text, text, text, text[], text, text, boolean, text, date),
  public.delete_network_request(uuid),
  public.connect_network(uuid, text[]),
  public.disconnect_network(uuid),
  public.submit_network_request(uuid),
  public.close_network_request(uuid)
to authenticated;
revoke execute on function public.network_outbox(integer), public.record_network_sync(uuid, text, text) from authenticated;
grant execute on function public.network_outbox(integer), public.record_network_sync(uuid, text, text) to service_role;

alter publication supabase_realtime add table public.founder_vesting, public.network_connections, public.network_requests;
