-- Options, convertibles and modelling (Phase 26): pools, grants, EMI deadlines, lapses,
-- exercises and conversions as linked drafts, and saved scenarios. Founders only.
begin;
\ir _setup.psql
select * from no_plan();

create temp table ids (k text primary key, id uuid);
grant select, insert on ids to authenticated;
insert into ids values
  ('class', (select id from public.share_classes where company_id = pg_temp.id('company_a'))),
  ('holder', (select id from public.stakeholders where company_id = pg_temp.id('company_a'))),
  ('b_class', (select id from public.share_classes where company_id = pg_temp.id('company_b')));

select pg_temp.login('teammate');
select throws_like(format($$select public.create_option_scheme(%L, 'emi', 'Staff', %L, 1000)$$, pg_temp.id('company_a'), (select id from ids where k = 'class')),
  '%Only a founder%', 'a teammate cannot create a scheme');
select is_empty('select 1 from public.option_grants', 'or read grants');

select pg_temp.login('founder');
select throws_like(format($$select public.create_option_scheme(%L, 'emi', 'Staff', %L, 1000)$$, pg_temp.id('company_a'), (select id from ids where k = 'b_class')),
  '%this company''s share classes%', 'not with another company''s class');
insert into ids values ('scheme', public.create_option_scheme(pg_temp.id('company_a'), 'emi', 'Staff EMI', (select id from ids where k = 'class'), 10000));
insert into ids values ('emp', public.save_stakeholder(pg_temp.id('company_a'), null, 'person', 'Erin Employee', '', false, true));

-- Grants come from the pool; EMI grants get their HMRC deadline.
select throws_like(format($$select public.grant_options(%L, %L, 20000, 10, '2026-05-01')$$, (select id from ids where k = 'scheme'), (select id from ids where k = 'emp')),
  '%Only 10000 options are left in the Staff EMI pool%', 'within the pool');
select throws_like(format($$select public.grant_options(%L, %L, 100, 10, '2026-05-01', null, 24, 12)$$, (select id from ids where k = 'scheme'), (select id from ids where k = 'emp')),
  '%cliff can''t be longer%', 'cliff within the vesting period');
insert into ids values ('grant', public.grant_options((select id from ids where k = 'scheme'), (select id from ids where k = 'emp'), 6000, 10, '2026-05-01'));
select results_eq(format($$select c.title, c.due_date, c.category from public.compliance_items c join public.option_grants g on g.compliance_item_id = c.id where g.id = %L$$, (select id from ids where k = 'grant')),
  $$values ('Notify HMRC of the EMI option grant to Erin Employee on 1 May 2026'::text, '2027-07-06'::date, 'HMRC'::text)$$,
  'an EMI grant after 5 April is notified by 6 July the following year');
reset role;
select is(private.emi_notify_by('2026-04-05'), '2026-07-06'::date, 'a grant on 5 April is in the tax year ending that day');
select pg_temp.login('founder');
select throws_like(format($$select public.resize_option_pool(%L, 5000)$$, (select id from ids where k = 'scheme')),
  '%can''t be smaller than the 6000 options already granted%', 'a pool never shrinks below what''s granted');
select lives_ok(format($$select public.resize_option_pool(%L, 12000)$$, (select id from ids where k = 'scheme')), 'it can grow');

-- Lapses free the pool; exercises are allotment drafts that count against the grant.
select throws_like(format($$select public.lapse_options(%L, 1000, '2026-06-01', '')$$, (select id from ids where k = 'grant')),
  '%Say why%', 'a lapse needs a reason');
select lives_ok(format($$select public.lapse_options(%L, 1000, '2026-06-01', 'Left before the cliff')$$, (select id from ids where k = 'grant')), 'options lapse');
reset role;
select is(private.pool_available((select id from ids where k = 'scheme')), 7000::bigint, 'and go back to the pool');
select pg_temp.login('founder');
insert into ids values ('ex', public.exercise_options((select id from ids where k = 'grant'), 2000, '2026-06-15'));
select results_eq(format($$select kind, status, quantity, price_per_share_pence, option_grant_id from public.equity_events where id = %L$$, (select id from ids where k = 'ex')),
  format($$values ('allotment'::text, 'draft'::text, 2000::bigint, 10::numeric, %L::uuid)$$, (select id from ids where k = 'grant')),
  'an exercise is an allotment draft at the exercise price, linked to the grant');
select throws_like(format($$select public.exercise_options(%L, 3001, '2026-06-15')$$, (select id from ids where k = 'grant')),
  '%Only 3000 options on this grant can be exercised%', 'granted less lapsed less exercised');

-- Instruments: an ASA converts once, as a draft priced at what the money bought.
select throws_like(format($$select public.add_instrument(%L, 'warrant', %L, 0, '2026-03-01')$$, pg_temp.id('company_a'), (select id from ids where k = 'holder')),
  '%how many shares%', 'a warrant needs its shares');
insert into ids values ('asa', public.add_instrument(pg_temp.id('company_a'), 'asa', (select id from ids where k = 'holder'), 5000000, '2026-03-01', 20, 200000000));
select throws_like(format($$select public.convert_instrument(%L, 62500, '2026-06-30', null)$$, (select id from ids where k = 'asa')),
  '%share class it converts into%', 'a conversion needs a class');
insert into ids values ('conv', public.convert_instrument((select id from ids where k = 'asa'), 62500, '2026-06-30', (select id from ids where k = 'class')));
select results_eq(format($$select price_per_share_pence, instrument_id, note from public.equity_events where id = %L$$, (select id from ids where k = 'conv')),
  format($$values (80::numeric, %L::uuid, 'Conversion of ASA'::text)$$, (select id from ids where k = 'asa')),
  'the conversion is priced at 80p');
select throws_like(format($$select public.convert_instrument(%L, 1, '2026-06-30', null)$$, (select id from ids where k = 'asa')),
  '%already converted%', 'once only');

-- Scenarios.
insert into ids values ('sc', public.save_round_scenario(pg_temp.id('company_a'), 'Seed £500k', '{"pre_money_gbp": 2000000}'));
select lives_ok(format($$select public.delete_round_scenario(%L)$$, (select id from ids where k = 'sc')), 'a scenario can be deleted');
select pg_temp.login('founder_b');
select throws_like(format($$select public.lapse_options(%L, 1, null, 'x')$$, (select id from ids where k = 'grant')),
  '%Only a founder%', 'another company''s founder can''t touch the grant');

select * from finish();
rollback;
