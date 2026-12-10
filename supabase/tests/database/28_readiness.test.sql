-- SEIS/EIS, board minutes and readiness (Phase 29), and Ada switched on.
begin;
\ir _setup.psql
select * from no_plan();

create temp table ids (k text primary key, id uuid);
grant select, insert on ids to authenticated;
insert into ids values
  ('class', (select id from public.share_classes where company_id = pg_temp.id('company_a'))),
  ('holder', (select id from public.stakeholders where company_id = pg_temp.id('company_a')));

-- The relief limits are config everyone signed in can read, and nobody in the app can change.
select pg_temp.login('outsider');
select is((select value from public.relief_limits where key = 'eis_annual_limit'), 10000000::numeric, 'the EIS annual limit is £10m');
select throws_ok($$update public.relief_limits set value = 1$$, '42501', null, 'and can''t be changed from the app');

-- Readiness, before anything is planned.
select pg_temp.login('teammate');
select throws_like(format($$select * from public.equity_readiness(%L)$$, pg_temp.id('company_a')), '%Only a founder%', 'founders only');
select pg_temp.login('founder');
create temp table r as select * from public.equity_readiness(pg_temp.id('company_a'));
grant select on r to authenticated;
select is((select count(*)::int from r), 9, 'nine checks');
select results_eq($$select ok from r where key in ('sh01_filed', 'seis_limit', 'advance_assurance', 'emi_notified') order by key$$,
  $$values (true), (false), (true), (true)$$, 'the fixture''s EMI grant isn''t notified, everything else passes');

-- A SEIS round: the allotment needs minutes, assurance and an email for its holder.
select lives_ok(format($$select public.save_stakeholder(%L, %L, 'person', 'Fixture Founder', 'f@example.com', true, false)$$,
  pg_temp.id('company_a'), (select id from ids where k = 'holder')), 'the fixture founder gets an email');
insert into ids values ('angel', public.save_stakeholder(pg_temp.id('company_a'), null, 'person', 'Ann Angel', '', false, false));
insert into ids values ('seis', public.add_equity_draft(pg_temp.id('company_a'), 'allotment', '2026-03-01', (select id from ids where k = 'class'), null,
  (select id from ids where k = 'angel'), 100000, 300, 'seis'));
select is(public.record_equity_events(pg_temp.id('company_a'), array[(select id from ids where k = 'seis')]), 1, 'a £300k SEIS allotment recorded');
select results_eq(format($$select category, due_date, statutory from public.compliance_items where company_id = %L and title like 'Send the SEIS1%%'$$, pg_temp.id('company_a')),
  $$values ('HMRC'::text, '2026-07-01'::date, false)$$, 'a reminder about the SEIS1 compliance statement, four months on');
drop table r;
create temp table r as select * from public.equity_readiness(pg_temp.id('company_a'));
grant select on r to authenticated;
select results_eq($$select key, ok from r where key in ('board_minutes', 'sh01_filed', 'seis_limit', 'advance_assurance', 'holder_emails') order by key$$,
  $$values ('advance_assurance'::text, false), ('board_minutes', false), ('holder_emails', false), ('seis_limit', false), ('sh01_filed', false)$$,
  'minutes, the SH01, the SEIS limit, assurance and an email are flagged');
select is((select detail from r where key = 'seis_limit'), '£300,000 of £250,000 raised under SEIS.', 'with the numbers');

-- Fixing them.
select is(public.save_equity_document(pg_temp.id('company_a'), 'Board minutes: allotment on 1 Mar 2026', 'Minutes...'), 1, 'minutes saved as version 1');
select is(public.save_equity_document(pg_temp.id('company_a'), 'Board minutes: allotment on 5 Jan 2026', 'Minutes...'), 1, 'and for the earlier allotment');
select is(public.save_equity_document(pg_temp.id('company_a'), 'Board minutes: allotment on 1 Mar 2026', 'Minutes v2'), 2, 'and again as version 2');
select lives_ok(format($$select public.update_tax_relief(%L, 'received', 'seis', 'SEIS/AA/123', '2026-01-10', '2026-02-20')$$, pg_temp.id('company_a')),
  'advance assurance received');
select lives_ok(format($$select public.mark_emi_notified((select id from public.option_grants where company_id = %L), '2026-03-01')$$, pg_temp.id('company_a')),
  'the EMI grant is marked notified');
select throws_like(format($$select public.mark_emi_notified((select id from public.option_grants where company_id = %L), '2025-01-01')$$, pg_temp.id('company_a')),
  '%between the grant and today%', 'not before the grant');
drop table r;
create temp table r as select * from public.equity_readiness(pg_temp.id('company_a'));
grant select on r to authenticated;
select results_eq($$select key, ok from r where key in ('board_minutes', 'advance_assurance', 'emi_notified') order by key$$,
  $$values ('advance_assurance'::text, true), ('board_minutes', true), ('emi_notified', true)$$, 'now they pass');

-- EIS before SEIS is flagged.
insert into ids values ('eis', public.add_equity_draft(pg_temp.id('company_a'), 'allotment', '2026-02-01', (select id from ids where k = 'class'), null,
  (select id from ids where k = 'angel'), 10, 100, 'eis'));
select is(public.record_equity_events(pg_temp.id('company_a'), array[(select id from ids where k = 'eis')]), 1, 'an earlier EIS allotment');
select is((select ok from public.equity_readiness(pg_temp.id('company_a')) where key = 'seis_before_eis'), false, 'flags SEIS after EIS');

-- Ada is on duty with her job.
reset role;
select results_eq($$select engine, job_types from public.agent_catalogue where key = 'ada'$$, $$values (true, '{investor_readiness}'::text[])$$, 'Ada is built');
select is((select default_agent from public.job_types where job_type = 'investor_readiness'), 'ada', 'and runs the readiness check');
select is(private.seed_agents(pg_temp.id('company_a'), '{ada}'), 1, 'Ada joins a crew');
select results_eq($$select status::text, tools from public.agents where catalogue_key = 'ada' and company_id = '22222222-0000-4000-8000-00000000000a'$$,
  $$values ('active'::text, '{get_readiness_facts,save_readiness_report}'::text[])$$, 'active, with her tools');
select pg_temp.login_service();
select is((select count(*)::int from public.equity_readiness(pg_temp.id('company_b'))), 9, 'the service role can run the checks for Ada');

select * from finish();
rollback;
