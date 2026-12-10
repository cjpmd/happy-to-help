-- SEIS/EIS, board minutes and investor readiness (Phase 29, equity parts; the data room is
-- paused). docs/CAP-TABLE-DATA-ROOM.md.
--
-- relief_limits       statutory figures (SEIS, EIS, EMI) as config, each with where it came from
--                     and when it was last checked (D121). Readable by everyone signed in.
-- company_tax_relief  a company's SEIS/EIS advance assurance and the facts the limits depend on
-- equity_readiness()  the readiness checks, for the app's live store and Ada
--
-- Also: SEIS/EIS allotments get a (non-statutory) reminder about the compliance statement;
-- founders can mark an EMI grant notified; board minutes for an allotment are saved as a
-- document; and Ada (investor readiness) is switched on with the investor_readiness job.

create table public.relief_limits (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,60}$'),
  label text not null,
  value numeric not null check (value >= 0),
  unit text not null check (unit in ('gbp', 'count', 'years')),
  source text not null default '',
  -- Null until someone checks it against GOV.UK.
  verified_on date
);
alter table public.relief_limits enable row level security;
revoke all on public.relief_limits from anon, authenticated;
grant select on public.relief_limits to authenticated;
create policy "Anyone signed in reads the relief limits" on public.relief_limits
  for select to authenticated using (true);

insert into public.relief_limits (key, label, value, unit, source, verified_on) values
  ('seis_company_limit', 'SEIS a company can raise in total', 250000, 'gbp', 'GOV.UK SEIS guidance (limit since 6 Apr 2023)', null),
  ('seis_gross_assets', 'SEIS: gross assets before the shares are issued, at most', 350000, 'gbp', 'GOV.UK SEIS guidance', null),
  ('seis_employees', 'SEIS: fewer full-time-equivalent employees than', 25, 'count', 'GOV.UK SEIS guidance', null),
  ('seis_trade_age', 'SEIS: years since the trade started, at most', 3, 'years', 'GOV.UK SEIS guidance', null),
  ('eis_annual_limit', 'EIS a company can raise in 12 months', 10000000, 'gbp', 'GOV.UK, Budget 2025 measures in force 6 Apr 2026', '2026-12-10'),
  ('eis_annual_limit_kic', 'EIS in 12 months, knowledge-intensive companies', 20000000, 'gbp', 'GOV.UK, Budget 2025 measures in force 6 Apr 2026', '2026-12-10'),
  ('eis_lifetime_limit', 'EIS and other risk finance a company can raise in its lifetime', 24000000, 'gbp', 'GOV.UK, Budget 2025 measures in force 6 Apr 2026', '2026-12-10'),
  ('eis_lifetime_limit_kic', 'Lifetime risk finance, knowledge-intensive companies', 40000000, 'gbp', 'GOV.UK, Budget 2025 measures in force 6 Apr 2026', '2026-12-10'),
  ('eis_gross_assets_before', 'EIS: gross assets before the shares are issued, at most', 30000000, 'gbp', 'GOV.UK, Budget 2025 measures in force 6 Apr 2026', '2026-12-10'),
  ('eis_gross_assets_after', 'EIS: gross assets after the shares are issued, at most', 35000000, 'gbp', 'GOV.UK, Budget 2025 measures in force 6 Apr 2026', '2026-12-10'),
  ('emi_company_options', 'EMI: value of unexercised options a company may have', 6000000, 'gbp', 'GOV.UK, Budget 2025 measures in force 6 Apr 2026', '2026-12-10'),
  ('emi_gross_assets', 'EMI: gross assets at grant, at most', 120000000, 'gbp', 'GOV.UK, Budget 2025 measures in force 6 Apr 2026', '2026-12-10'),
  ('emi_employees', 'EMI: fewer full-time-equivalent employees than', 500, 'count', 'GOV.UK, Budget 2025 measures in force 6 Apr 2026', '2026-12-10'),
  ('emi_employee_options', 'EMI: value of options one employee may hold', 250000, 'gbp', 'GOV.UK EMI guidance', null);

create table public.company_tax_relief (
  company_id uuid primary key references public.companies (id) on delete cascade,
  advance_assurance text not null default 'not_started'
    check (advance_assurance in ('not_started', 'applied', 'received', 'refused')),
  scheme text not null default 'seis' check (scheme in ('seis', 'eis', 'both')),
  reference text not null default '' check (length(reference) <= 100),
  applied_on date,
  decided_on date,
  trade_started_on date,
  knowledge_intensive boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.company_tax_relief enable row level security;
revoke all on public.company_tax_relief from anon, authenticated;
grant select on public.company_tax_relief to authenticated;
create policy "Founders read their tax relief" on public.company_tax_relief
  for select to authenticated using (private.is_company_founder(company_id));

create function public.update_tax_relief(
  p_company uuid,
  p_advance_assurance text,
  p_scheme text,
  p_reference text default '',
  p_applied_on date default null,
  p_decided_on date default null,
  p_trade_started_on date default null,
  p_knowledge_intensive boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_equity_founder(p_company);
  if p_advance_assurance not in ('not_started', 'applied', 'received', 'refused') or p_scheme not in ('seis', 'eis', 'both') then
    raise exception 'Choose a status and a scheme' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.company_tax_relief (company_id, advance_assurance, scheme, reference, applied_on, decided_on, trade_started_on, knowledge_intensive, updated_at)
  values (p_company, p_advance_assurance, p_scheme, left(trim(coalesce(p_reference, '')), 100), p_applied_on, p_decided_on, p_trade_started_on,
    coalesce(p_knowledge_intensive, false), now())
  on conflict (company_id) do update set advance_assurance = excluded.advance_assurance, scheme = excluded.scheme,
    reference = excluded.reference, applied_on = excluded.applied_on, decided_on = excluded.decided_on,
    trade_started_on = excluded.trade_started_on, knowledge_intensive = excluded.knowledge_intensive, updated_at = now();
end;
$$;

-- A recorded SEIS or EIS allotment reminds the founder about the compliance statement (SEIS1 or
-- EIS1), which can be sent once the company has traded for four months (for SEIS, or spent 70%
-- of the money). Not statutory: the deadline is the investors' claim window, years away.
create function private.on_relief_allotment_recorded()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
begin
  if new.status = 'recorded' and old.status = 'draft' and new.kind = 'allotment' and new.tax_relief in ('seis', 'eis') then
    v_title := format('Send the %s compliance statement for shares issued on %s', upper(new.tax_relief) || '1',
      to_char(new.effective_date, 'FMDD Mon YYYY'));
    if not exists (select 1 from public.compliance_items where company_id = new.company_id and title = v_title) then
      insert into public.compliance_items (company_id, title, category, due_date, status, statutory)
      values (new.company_id, v_title, 'HMRC', (new.effective_date + interval '4 months')::date, 'upcoming', false);
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function private.on_relief_allotment_recorded() from public, anon, authenticated;
create trigger equity_events_relief_recorded after update of status on public.equity_events
  for each row execute function private.on_relief_allotment_recorded();

-- An EMI grant was notified to HMRC: record the date and tick off its deadline.
create function public.mark_emi_notified(p_grant uuid, p_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.option_grants;
begin
  select * into g from public.option_grants where id = p_grant;
  if not found then
    raise exception 'Grant not found' using errcode = 'P0001', hint = 'not_found';
  end if;
  perform private.require_equity_founder(g.company_id);
  if p_date is null or p_date > current_date or p_date < g.grant_date then
    raise exception 'The date must be between the grant and today' using errcode = 'P0001', hint = 'invalid';
  end if;
  update public.option_grants set hmrc_notified_on = p_date where id = p_grant;
  update public.compliance_items set status = 'done' where id = g.compliance_item_id;
end;
$$;

-- Saves a document drafted from the cap table (board minutes for an allotment) as a new version.
create function public.save_equity_document(p_company uuid, p_title text, p_content text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_equity_founder(p_company);
  v_doc uuid;
  v_version integer;
begin
  if length(trim(coalesce(p_title, ''))) = 0 or length(trim(coalesce(p_content, ''))) = 0 then
    raise exception 'The document needs a title and some text' using errcode = 'P0001', hint = 'invalid';
  end if;
  insert into public.documents (company_id, title) values (p_company, left(trim(p_title), 200))
  on conflict (company_id, title) do nothing;
  select id into v_doc from public.documents where company_id = p_company and title = left(trim(p_title), 200);
  select coalesce(max(version), 0) + 1 into v_version from public.document_versions where document_id = v_doc;
  insert into public.document_versions (document_id, company_id, version, content)
  values (v_doc, p_company, v_version, left(p_content, 50000));
  insert into public.activity_events (company_id, type, summary, actor_id)
  values (p_company, 'raise', format('Drafted %s', left(trim(p_title), 200)), me);
  return v_version;
end;
$$;

create function private.relief_limit(p_key text)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select value from public.relief_limits where key = p_key
$$;
revoke execute on function private.relief_limit(text) from public, anon, authenticated;

-- Recorded allotments that haven't been reversed.
create function private.live_allotments(p_company uuid)
returns setof public.equity_events
language sql
stable
security definer
set search_path = ''
as $$
  select e.* from public.equity_events e
  where e.company_id = p_company and e.kind = 'allotment' and e.status = 'recorded'
    and not exists (select 1 from public.equity_events r where r.reverses_event_id = e.id)
$$;
revoke execute on function private.live_allotments(uuid) from public, anon, authenticated;

-- The readiness checks (the app's src/lib/readiness.ts has the same list for the demo).
-- Each row: key, whether it passes, a title, and what to do about it.
create function public.equity_readiness(p_company uuid)
returns table (key text, ok boolean, title text, detail text)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_missing text;
  v_n integer;
  v_seis numeric;
  v_eis numeric;
  v_relief public.company_tax_relief;
  v_relief_wanted boolean;
begin
  if not (private.is_company_founder(p_company) or auth.role() = 'service_role') then
    raise exception 'Only a founder can see readiness' using errcode = 'P0001', hint = 'forbidden';
  end if;

  -- 1. Board minutes for every allotment after incorporation.
  select string_agg(distinct to_char(a.effective_date, 'FMDD Mon YYYY'), ', ') into v_missing
  from private.live_allotments(p_company) a
  where not a.on_incorporation and not exists (
    select 1 from public.documents d where d.company_id = p_company
      and d.title = format('Board minutes: allotment on %s', to_char(a.effective_date, 'FMDD Mon YYYY')));
  return query select 'board_minutes'::text, v_missing is null, 'Board minutes for every allotment'::text,
    coalesce('Missing for ' || v_missing || '. Draft them from Raise, Readiness.', 'Every allotment has its minutes.');

  -- 2. SH01s filed on time.
  select count(*) into v_n from public.compliance_items
  where company_id = p_company and title like 'File SH01%' and status <> 'done' and due_date < current_date;
  return query select 'sh01_filed'::text, v_n = 0, 'Returns of allotment (SH01) filed'::text,
    case when v_n = 0 then 'None overdue.' else format('%s overdue on Stay legal. Companies House can fine late filers.', v_n) end;

  -- 3. SEIS within the company limit.
  select coalesce(sum(quantity * coalesce(price_per_share_pence, 0)), 0) / 100 into v_seis from private.live_allotments(p_company) where tax_relief = 'seis';
  return query select 'seis_limit'::text, v_seis <= private.relief_limit('seis_company_limit'), 'SEIS within the company limit'::text,
    format('£%s of £%s raised under SEIS.', to_char(v_seis, 'FM999,999,990'), to_char(private.relief_limit('seis_company_limit'), 'FM999,999,990'));

  -- 4. SEIS shares issued before any EIS shares (not on the same day).
  select count(*) into v_n from private.live_allotments(p_company) e
  where e.tax_relief = 'eis' and exists (select 1 from private.live_allotments(p_company) s where s.tax_relief = 'seis' and s.effective_date >= e.effective_date);
  return query select 'seis_before_eis'::text, v_n = 0, 'SEIS shares issued before EIS shares'::text,
    case when v_n = 0 then 'The order is right.' else 'Some EIS shares were issued on or before a SEIS issue, which can cost the SEIS relief. Check with your adviser.' end;

  -- 5. Advance assurance when relief is planned.
  select * into v_relief from public.company_tax_relief where company_id = p_company;
  select exists (select 1 from public.equity_events where company_id = p_company and kind = 'allotment' and tax_relief in ('seis', 'eis', 'pending')
    and not exists (select 1 from public.equity_events r where r.reverses_event_id = equity_events.id)) into v_relief_wanted;
  return query select 'advance_assurance'::text, not v_relief_wanted or coalesce(v_relief.advance_assurance, 'not_started') = 'received',
    'SEIS/EIS advance assurance'::text,
    case
      when not v_relief_wanted then 'No SEIS or EIS shares planned.'
      when coalesce(v_relief.advance_assurance, 'not_started') = 'received' then 'Received from HMRC.'
      when v_relief.advance_assurance = 'applied' then 'Applied; waiting for HMRC. Investors usually want it before they commit.'
      when v_relief.advance_assurance = 'refused' then 'HMRC refused it. Talk to your adviser before promising relief.'
      else 'Investors expect it before they commit. Apply to HMRC before the round.' end;

  -- 6. EIS within the 12-month company limit.
  select coalesce(sum(quantity * coalesce(price_per_share_pence, 0)), 0) / 100 into v_eis from private.live_allotments(p_company)
  where tax_relief = 'eis' and effective_date > current_date - interval '12 months';
  return query select 'eis_annual'::text,
    v_eis <= private.relief_limit(case when coalesce(v_relief.knowledge_intensive, false) then 'eis_annual_limit_kic' else 'eis_annual_limit' end),
    'EIS within the 12-month limit'::text, format('£%s raised under EIS in the last 12 months.', to_char(v_eis, 'FM999,999,990'));

  -- 7. EMI grants notified to HMRC.
  select count(*) into v_n from public.option_grants g join public.option_schemes s on s.id = g.scheme_id
  where g.company_id = p_company and s.kind = 'emi' and g.hmrc_notified_on is null;
  return query select 'emi_notified'::text, v_n = 0, 'EMI grants notified to HMRC'::text,
    case when v_n = 0 then 'All notified.' else format('%s not marked as notified. Late notification loses EMI tax treatment.', v_n) end;

  -- 8. No convertible past its longstop.
  select count(*) into v_n from public.instruments i
  where i.company_id = p_company and i.status = 'outstanding' and i.longstop_date < current_date
    and not exists (select 1 from public.equity_events e where e.instrument_id = i.id
      and not exists (select 1 from public.equity_events r where r.reverses_event_id = e.id));
  return query select 'longstops'::text, v_n = 0, 'No convertible past its longstop'::text,
    case when v_n = 0 then 'None past their longstop.' else format('%s past the longstop date: check what the agreement says happens now.', v_n) end;

  -- 9. Contact details for everyone who holds shares.
  select string_agg(s.name, ', ' order by s.name) into v_missing from public.stakeholders s
  where s.company_id = p_company and s.email = '' and s.kind <> 'option_pool'
    and exists (select 1 from private.equity_deltas(p_company) d where d.stakeholder_id = s.id group by d.stakeholder_id having sum(d.delta) > 0);
  return query select 'holder_emails'::text, v_missing is null, 'Email addresses for every shareholder'::text,
    coalesce('Missing for ' || v_missing || '. You need them for notices and investor updates.', 'Everyone has one.');
end;
$$;

revoke execute on function
  public.update_tax_relief(uuid, text, text, text, date, date, date, boolean),
  public.mark_emi_notified(uuid, date),
  public.save_equity_document(uuid, text, text),
  public.equity_readiness(uuid)
from public, anon;
grant execute on function
  public.update_tax_relief(uuid, text, text, text, date, date, date, boolean),
  public.mark_emi_notified(uuid, date),
  public.save_equity_document(uuid, text, text),
  public.equity_readiness(uuid)
to authenticated;
grant execute on function public.equity_readiness(uuid) to service_role;

alter publication supabase_realtime add table public.company_tax_relief;

-- Ada, investor readiness: switched on with one job. She reads the readiness checks and the cap
-- table and writes a report to the "Investor readiness" document. Internal only.
insert into public.job_types (job_type, label, pillar, tier, estimate_credits, cap_credits, default_agent, fallback_agent)
values ('investor_readiness', 'Investor readiness check', 'raise', 'planning', 60, 200, 'ada', 'sol');

update public.agent_catalogue set
  engine = true,
  needs = null,
  job_types = '{investor_readiness}',
  tools = '{get_readiness_facts,save_readiness_report}',
  skills = '{investor-readiness}',
  summary = 'Checks your cap table, SEIS/EIS and filings for investor readiness and writes the report.',
  triggers = '[{"type": "event", "on": "before a round"}]'
where key = 'ada';

update public.agents set
  tools = '{get_readiness_facts,save_readiness_report}',
  skills = '{investor-readiness}',
  status = case when status = 'standing_by' then 'active'::public.agent_status else status end
where catalogue_key = 'ada';
