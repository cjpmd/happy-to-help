-- Cap table core (Phase 25): founders only, drafts then recorded, recorded events never change,
-- nobody holds fewer than zero shares, reversals, SH01 deadlines and the "as at" view.
begin;
\ir _setup.psql
select * from no_plan();

-- Only founders change the cap table.
select pg_temp.login('teammate');
select throws_like(format($$select public.create_share_class(%L, 'A Ordinary')$$, pg_temp.id('company_a')),
  '%Only a founder%', 'a teammate cannot add a share class');
select is_empty('select 1 from public.equity_events', 'a teammate cannot read equity events');
select pg_temp.login('cohort_mentor');
select throws_like(format($$select * from public.cap_table_as_at(%L)$$, pg_temp.id('company_a')),
  '%Only a founder%', 'a mentor cannot see the cap table');
select pg_temp.login('founder_b');
select throws_like(format($$select public.create_share_class(%L, 'A Ordinary')$$, pg_temp.id('company_a')),
  '%Only a founder%', 'another company''s founder cannot either');

-- A founder builds a cap table: a class, two founders and an angel.
select pg_temp.login('founder');
select throws_like(format($$select public.create_share_class(%L, 'ordinary')$$, pg_temp.id('company_a')),
  '%already a ordinary class%', 'class names are unique per company');
create temp table ids (k text primary key, id uuid);
grant select, insert on ids to authenticated;
insert into ids values
  ('class', (select id from public.share_classes where company_id = pg_temp.id('company_a'))),
  ('ana', public.save_stakeholder(pg_temp.id('company_a'), null, 'person', 'Ana Founder', 'ANA@example.com', true, false)),
  ('ben', public.save_stakeholder(pg_temp.id('company_a'), null, 'person', 'Ben Founder', '', true, false)),
  ('angel', public.save_stakeholder(pg_temp.id('company_a'), null, 'person', 'Ann Angel', '', false, false));
select is((select email from public.stakeholders where id = (select id from ids where k = 'ana')), 'ana@example.com', 'emails are lower-cased');
select throws_like(format($$select public.save_stakeholder(%L, null, 'person', 'ana founder')$$, pg_temp.id('company_a')),
  '%already on the cap table%', 'one stakeholder per name');

-- Drafts are checked as they're added.
select throws_like(format($$select public.add_equity_draft(%L, 'allotment', current_date + 1, %L, null, %L, 100)$$,
  pg_temp.id('company_a'), (select id from ids where k = 'class'), (select id from ids where k = 'ana')),
  '%future%', 'no future dates');
select throws_like(format($$select public.add_equity_draft(%L, 'transfer', '2026-02-01', %L, %L, %L, 100)$$,
  pg_temp.id('company_a'), (select id from ids where k = 'class'), (select id from ids where k = 'ana'), (select id from ids where k = 'ana')),
  '%two different holders%', 'a transfer needs two different holders');
select throws_like(format($$select public.add_equity_draft(%L, 'transfer', '2026-02-01', %L, %L, %L, 100, null, 'seis')$$,
  pg_temp.id('company_a'), (select id from ids where k = 'class'), (select id from ids where k = 'ana'), (select id from ids where k = 'ben')),
  '%SEIS or EIS%', 'only allotments qualify for SEIS');
select throws_like(format($$select public.add_equity_draft(%L, 'allotment', '2026-02-01', %L, null, %L, 0)$$,
  pg_temp.id('company_a'), (select id from ids where k = 'class'), (select id from ids where k = 'ana')),
  '%more than 0%', 'quantities are positive');

insert into ids values
  ('a1', public.add_equity_draft(pg_temp.id('company_a'), 'allotment', '2026-02-01', (select id from ids where k = 'class'), null, (select id from ids where k = 'ana'), 600000, 0.01)),
  ('a2', public.add_equity_draft(pg_temp.id('company_a'), 'allotment', '2026-02-01', (select id from ids where k = 'class'), null, (select id from ids where k = 'ben'), 400000, 0.01)),
  ('t1', public.add_equity_draft(pg_temp.id('company_a'), 'transfer', '2026-03-01', (select id from ids where k = 'class'), (select id from ids where k = 'ben'), (select id from ids where k = 'angel'), 500000));

-- Recording checks holdings: Ben can't transfer more than he holds.
select throws_like(format($$select public.record_equity_events(%L, array[%L, %L, %L]::uuid[])$$, pg_temp.id('company_a'),
  (select id from ids where k = 'a1'), (select id from ids where k = 'a2'), (select id from ids where k = 't1')),
  '%Ben Founder would hold -100000 Ordinary shares on 1 Mar 2026%', 'nobody holds fewer than zero shares');
select lives_ok(format($$select public.delete_equity_draft(%L)$$, (select id from ids where k = 't1')), 'a draft can be deleted');
insert into ids values
  ('t2', public.add_equity_draft(pg_temp.id('company_a'), 'transfer', '2026-03-01', (select id from ids where k = 'class'), (select id from ids where k = 'ben'), (select id from ids where k = 'angel'), 50000, 100));
select is(public.record_equity_events(pg_temp.id('company_a'), array[(select id from ids where k = 'a1'), (select id from ids where k = 'a2'), (select id from ids where k = 't2')]),
  3, 'three events recorded together');
select throws_like(format($$select public.record_equity_events(%L, array[%L]::uuid[])$$, pg_temp.id('company_a'), (select id from ids where k = 'a1')),
  '%Only this company''s drafts%', 'a recorded event can''t be recorded twice');

-- The cap table, as at dates.
select results_eq(format($$select s.name, t.shares from public.cap_table_as_at(%L, '2026-03-31') t
    join public.stakeholders s on s.id = t.stakeholder_id order by t.shares desc, s.name$$, pg_temp.id('company_a')),
  $$values ('Ana Founder'::text, 600000::bigint), ('Ben Founder', 350000), ('Ann Angel', 50000), ('Fixture Founder', 1000)$$,
  'holdings at the end of March');
select results_eq(format($$select count(*)::int from public.cap_table_as_at(%L, '2026-01-31')$$, pg_temp.id('company_a')),
  $$values (1)$$, 'only the fixture holder before February');

-- SH01: one deadline for the day's allotments, a month later.
select results_eq(format($$select title, due_date, statutory from public.compliance_items where company_id = %L and title like 'File SH01%%'$$, pg_temp.id('company_a')),
  $$values ('File SH01 (return of allotment) for shares allotted on 1 Feb 2026'::text, '2026-03-01'::date, true)$$,
  'an SH01 deadline on Stay legal');
select is((select count(distinct compliance_item_id)::int from public.equity_events where id in (select id from ids where k in ('a1', 'a2'))), 1,
  'both allotments share it');

-- Recorded events never change: not through the app, not by the table owner.
select throws_like(format($$select public.delete_equity_draft(%L)$$, (select id from ids where k = 'a1')),
  '%Reverse it instead%', 'a recorded event can''t be deleted as a draft');
select throws_ok(format($$update public.equity_events set quantity = 1 where id = %L$$, (select id from ids where k = 'a1')),
  '42501', null, 'a founder has no direct write access');
reset role;
select throws_like(format($$update public.equity_events set quantity = 1 where id = %L$$, (select id from ids where k = 'a1')),
  '%Reverse it instead%', 'even the owner can''t change a recorded event');
select throws_like(format($$delete from public.equity_events where id = %L$$, (select id from ids where k = 'a1')),
  '%Reverse it instead%', 'or delete one');

-- Reversals: in the right order, once, with a reason.
select pg_temp.login('founder');
select throws_like(format($$select public.reverse_equity_event(%L, 'Typo')$$, (select id from ids where k = 'a2')),
  '%Ben Founder would hold -50000%', 'reversing an allotment whose shares moved on needs the transfer reversed first');
select throws_like(format($$select public.reverse_equity_event(%L, ' ')$$, (select id from ids where k = 't2')),
  '%Say why%', 'a reversal needs a reason');
select lives_ok(format($$select public.reverse_equity_event(%L, 'Entered by mistake')$$, (select id from ids where k = 't2')), 'the transfer is reversed');
select throws_like(format($$select public.reverse_equity_event(%L, 'Again')$$, (select id from ids where k = 't2')),
  '%already reversed%', 'once only');
select results_eq(format($$select s.name, t.shares from public.cap_table_as_at(%L, '2026-03-31') t
    join public.stakeholders s on s.id = t.stakeholder_id order by t.shares desc$$, pg_temp.id('company_a')),
  $$values ('Ana Founder'::text, 600000::bigint), ('Ben Founder', 400000), ('Fixture Founder', 1000)$$,
  'the transfer is gone from every "as at" view');
select is((select count(*)::int from public.equity_events where company_id = pg_temp.id('company_a') and kind = 'reversal'), 1,
  'and both rows stay in the history');

-- Subscriber shares taken on incorporation need no SH01.
insert into ids values ('inc', public.add_equity_draft(pg_temp.id('company_a'), 'allotment', '2026-01-10', (select id from ids where k = 'class'), null, (select id from ids where k = 'angel'), 10, 0.01, 'none', 'Subscriber', true));
select is(public.record_equity_events(pg_temp.id('company_a'), array[(select id from ids where k = 'inc')]), 1, 'subscriber shares recorded');
select ok((select compliance_item_id is null and on_incorporation from public.equity_events where id = (select id from ids where k = 'inc')),
  'with no SH01 deadline');

-- Import: classes and holders by name, as drafts.
select is(public.import_cap_table(pg_temp.id('company_a'), $$[
  {"holder": "Ana Founder", "shares": 1000, "date": "2026-04-01"},
  {"holder": "Tay Angels", "kind": "entity", "class": "A Ordinary", "shares": "2500", "price_pence": "120", "date": "2026-04-01", "tax_relief": "seis"}
]$$::jsonb), 2, 'two rows imported');
select results_eq(format($$select s.name, s.kind, c.name, e.quantity, e.status, e.tax_relief from public.equity_events e
    join public.stakeholders s on s.id = e.to_stakeholder_id join public.share_classes c on c.id = e.share_class_id
    where e.company_id = %L and e.note = 'Imported' order by e.quantity$$, pg_temp.id('company_a')),
  $$values ('Ana Founder'::text, 'person'::text, 'Ordinary'::text, 1000::bigint, 'draft'::text, 'none'::text),
           ('Tay Angels', 'entity', 'A Ordinary', 2500, 'draft', 'seis')$$,
  'existing holders matched, new ones and classes added, all as drafts');
select throws_like(format($$select public.import_cap_table(%L, '[{"holder": "X", "shares": 1.5}]')$$, pg_temp.id('company_a')),
  '%Row 1: shares must be a whole number%', 'errors name the row');

-- A company with a recorded history can still be deleted.
reset role;
insert into public.companies (id, slug, name, description, customer_type)
values ('22222222-0000-4000-8000-00000000000c', 'c-co', 'Company C', 'Throwaway.', 'B2C');
insert into public.share_classes (company_id, name) values ('22222222-0000-4000-8000-00000000000c', 'Ordinary');
insert into public.stakeholders (company_id, name) values ('22222222-0000-4000-8000-00000000000c', 'Someone');
insert into public.equity_events (company_id, kind, effective_date, share_class_id, to_stakeholder_id, quantity, status, recorded_at)
select sc.company_id, 'allotment', '2026-01-01', sc.id, s.id, 10, 'recorded', now()
from public.share_classes sc join public.stakeholders s on s.company_id = sc.company_id
where sc.company_id = '22222222-0000-4000-8000-00000000000c';
select lives_ok($$delete from public.companies where id = '22222222-0000-4000-8000-00000000000c'$$,
  'deleting a company takes its recorded cap table with it');

select * from finish();
rollback;
