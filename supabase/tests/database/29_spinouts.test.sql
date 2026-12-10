-- Spinout mode and institutions (Phase 30): admins set up institutions and staff; founders
-- record terms and ask for consent; the TTO decides; staff see aggregates, never the cap table.
begin;
\ir _setup.psql
select * from no_plan();

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-0000-4000-8000-0000000000a1', 'tto@uni.example.com', '{"full_name": "Tess TTO"}'),
  ('11111111-0000-4000-8000-0000000000a2', 'lead@uni.example.com', '{"full_name": "Pat Lead"}');
create temp table ids (k text primary key, id uuid);
grant select, insert on ids to authenticated;
create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

-- Institutions are set up by admins; cohorts were linked by name.
select is((select i.name from public.cohorts c join public.institutions i on i.id = c.institution_id where c.id = pg_temp.id('cohort_x')),
  null, 'cohorts added after the migration keep their institution text until linked');
select pg_temp.login('founder');
select throws_like($$select public.create_institution('Uni of Somewhere')$$, '%platform admin%', 'founders can''t add institutions');
select pg_temp.login('admin');
insert into ids values ('uni', public.create_institution('Uni of Tay', 'university', 'TTO@Tay.example.com'));
select lives_ok($$select public.add_institution_member((select id from ids where k = 'uni'), 'tto@uni.example.com', 'tto')$$, 'a TTO added');
select lives_ok($$select public.add_institution_member((select id from ids where k = 'uni'), 'lead@uni.example.com', 'programme_lead')$$, 'a programme lead added');
select throws_like($$select public.add_institution_member((select id from ids where k = 'uni'), 'nobody@x.com', 'tto')$$, '%Nobody has signed up%', 'only people who''ve signed up');
reset role;
update public.cohorts set institution_id = (select id from ids where k = 'uni') where id = pg_temp.id('cohort_x');

-- Founders record their terms with the university as a holder.
select pg_temp.login('founder');
insert into ids values ('uniholder', public.save_stakeholder(pg_temp.id('company_a'), null, 'university', 'Uni of Tay', '', false, false));
select throws_like(format($$select public.save_spinout_terms(%L, %L, %L, 'software', 'licence', 'IP licence', 10, null, null, '{}', '', 'agreed')$$,
  pg_temp.id('company_a'), (select id from ids where k = 'uni'), (select id from public.stakeholders where company_id = pg_temp.id('company_a') and name = 'Fixture Founder')),
  '%kind: university%', 'the university''s holder must be a university');
select lives_ok(format($$select public.save_spinout_terms(%L, %L, %L, 'software', 'licence', 'IP licence', 10, 50000000, 2, '{"New share classes", " ", "Selling the IP"}', 'tto@tay.example.com', 'agreed')$$,
  pg_temp.id('company_a'), (select id from ids where k = 'uni'), (select id from ids where k = 'uniholder')), 'terms saved');
select is((select consent_matters from public.spinout_terms where company_id = pg_temp.id('company_a')), '{"New share classes","Selling the IP"}'::text[],
  'blank consent matters dropped');
insert into ids values ('alloc', public.add_equity_draft(pg_temp.id('company_a'), 'allotment', '2026-01-05', (select id from public.share_classes where company_id = pg_temp.id('company_a')),
  null, (select id from ids where k = 'uniholder'), 111, 0.01, 'none', '', true));
select is(public.record_equity_events(pg_temp.id('company_a'), array[(select id from ids where k = 'alloc')]), 1, 'the university''s shares recorded');

-- The TTO sees the terms and a summary, never the cap table's tables.
select pg_temp.as_user('11111111-0000-4000-8000-0000000000a1');
select results_eq(format($$select ip_arrangement, equity_pct_agreed from public.spinout_terms where company_id = %L$$, pg_temp.id('company_a')),
  $$values ('licence'::text, 10.00::numeric)$$, 'the TTO reads the terms');
select is_empty('select 1 from public.equity_events', 'but not the equity events');
select is_empty('select 1 from public.stakeholders', 'or the holders');
select results_eq(format($$select issued, university_shares, university_pct, anti_dilution_active from public.spinout_cap_summary(%L)$$, pg_temp.id('company_a')),
  $$values (1111::bigint, 111::bigint, 9.99::numeric, true)$$, 'the summary: the university holds 10%, anti-dilution still active');
select throws_like(format($$select * from public.spinout_cap_summary(%L)$$, pg_temp.id('company_b')), '%Only the founders and the university%',
  'not for another university''s company');

-- Consent: founders ask, the TTO decides, the programme lead can't.
select pg_temp.login('founder');
insert into ids values ('ask', public.request_spinout_consent(pg_temp.id('company_a'), 'Create A Preferred shares', 'For the seed round'));
select pg_temp.as_user('11111111-0000-4000-8000-0000000000a2');
select throws_like(format($$select public.decide_spinout_consent(%L, 'given')$$, (select id from ids where k = 'ask')),
  '%technology transfer office%', 'a programme lead can''t decide');
select pg_temp.login('cohort_mentor');
select throws_like(format($$select public.decide_spinout_consent(%L, 'given')$$, (select id from ids where k = 'ask')),
  '%technology transfer office%', 'nor can a mentor');
select pg_temp.as_user('11111111-0000-4000-8000-0000000000a1');
select lives_ok(format($$select public.decide_spinout_consent(%L, 'given', 'Fine by us')$$, (select id from ids where k = 'ask')), 'the TTO gives consent');
select throws_like(format($$select public.decide_spinout_consent(%L, 'refused')$$, (select id from ids where k = 'ask')),
  '%already been decided%', 'once');

-- The portfolio: staff only, raised figures only where shared.
select pg_temp.login('founder');
select throws_like(format($$select * from public.institution_portfolio(%L)$$, (select id from ids where k = 'uni')), '%institution''s staff%', 'founders don''t see the portfolio');
select pg_temp.as_user('11111111-0000-4000-8000-0000000000a2');
select results_eq(format($$select name, spinout, cohort, raised_gbp from public.institution_portfolio(%L)$$, (select id from ids where k = 'uni')),
  $$values ('Company A'::text, true, 'Cohort X'::text, null::numeric)$$, 'one company, a spinout in Cohort X, raised not shared');
select pg_temp.login('founder');
select lives_ok(format($$select public.set_institution_sharing(%L, %L, true)$$, pg_temp.id('company_a'), (select id from ids where k = 'uni')), 'founder shares figures');
select throws_like(format($$select public.set_institution_sharing(%L, %L, true)$$, pg_temp.id('company_a'), '44444444-0000-4000-8000-0000000000ff'),
  '%isn''t with that institution%', 'only with its own institution');
select pg_temp.as_user('11111111-0000-4000-8000-0000000000a2');
select is((select round(raised_gbp, 4) from public.institution_portfolio((select id from ids where k = 'uni'))), 0.0111::numeric, 'now the raised figure shows');
select results_eq($$select name from public.institutions order by name$$, $$values ('Uni of Tay'::text)$$, 'staff see their own institution');

select * from finish();
rollback;
