-- co-fndr links (Phase 31): founder vesting, network requests with the FCA guard, Network
-- Connect consent, the outbox and disconnection.
begin;
\ir _setup.psql
select * from no_plan();

create temp table ids (k text primary key, id uuid);
grant select, insert on ids to authenticated, service_role;
insert into ids values ('founder_holder', (select id from public.stakeholders where company_id = pg_temp.id('company_a') and is_founder));

-- Founder vesting: founders only, on recorded shares only.
select pg_temp.login('teammate');
select throws_like(format($$select public.save_founder_vesting(%L, %L, 100, '2026-01-05')$$, pg_temp.id('company_a'), (select id from ids where k = 'founder_holder')),
  '%Only a founder%', 'teammates can''t set founder vesting');
select pg_temp.login('founder');
select throws_like(format($$select public.save_founder_vesting(%L, %L, 5000, '2026-01-05')$$, pg_temp.id('company_a'), (select id from ids where k = 'founder_holder')),
  '%at most the 1000 shares%', 'no more than they hold');
select lives_ok(format($$select public.save_founder_vesting(%L, %L, 1000, '2026-01-05', 12, 48, 'good_bad')$$, pg_temp.id('company_a'), (select id from ids where k = 'founder_holder')),
  'vesting saved (replacing the fixture''s)');
select is((select shares from public.founder_vesting where stakeholder_id = (select id from ids where k = 'founder_holder')), 1000::bigint, 'one row per founder');

-- Requests: founders and teammates draft; nothing about investing.
select pg_temp.login('teammate');
select throws_like(format($$select public.save_network_request(%L, null, 'role', 'Join us', 'Our funding round is open, invest in us', '{}', '', 'equity', false, null, null)$$,
  pg_temp.id('company_a')), '%can''t advertise investment%', 'investment promotion is refused');
insert into ids values ('req', public.save_network_request(pg_temp.id('company_a'), null, 'student_project', 'Usability study',
  'Five interviews with S5 pupils', '{UX research, " "}', '6 weeks, 4 hours a week', 'credit_only', true, 'legal_ip', null));
select results_eq(format($$select skills, pillar, academic_credit from public.network_requests where id = %L$$, (select id from ids where k = 'req')),
  $$values ('{"UX research"}'::text[], null::text, true)$$, 'blank skills dropped; a pillar only for expert help');
select throws_like(format($$select public.submit_network_request(%L)$$, (select id from ids where k = 'req')), '%Only a founder%',
  'only a founder sends to the network');
select pg_temp.login('viewer');
select throws_like(format($$select public.save_network_request(%L, null, 'role', 'X', '', '{}', '', 'paid', false, null, null)$$, pg_temp.id('company_a')),
  '%founders and teammates%', 'viewers can''t draft');

-- Network Connect: consent first, then send.
select pg_temp.login('founder');
select throws_like(format($$select public.submit_network_request(%L)$$, (select id from ids where k = 'req')), '%Connect to co-fndr first%',
  'not before connecting');
select throws_like(format($$select public.connect_network(%L, '{company_name}')$$, pg_temp.id('company_a')), '%need their text%',
  'the request text must be shared');
select lives_ok(format($$select public.connect_network(%L, '{company_name,request_text}')$$, pg_temp.id('company_a')), 'connected with two fields');
select lives_ok(format($$select public.submit_network_request(%L)$$, (select id from ids where k = 'req')), 'sent');
select throws_like(format($$select public.submit_network_request(%L)$$, (select id from ids where k = 'req')), '%already been sent%', 'once');
select throws_like(format($$select public.delete_network_request(%L)$$, (select id from ids where k = 'req')), '%Only drafts%', 'a sent request isn''t deleted');

-- The outbox carries only what was consented to, with the notice; nobody in the app reads it.
select throws_ok($$select * from public.network_outbox()$$, '42501', null, 'app users can''t read the outbox');
select pg_temp.login_service();
create temp table box as select * from public.network_outbox() where company_id = '22222222-0000-4000-8000-00000000000a';
reset role;
select results_eq($$select action, payload ->> 'title', payload ->> 'company_name', payload ? 'contact_email', payload ->> 'notice' from box$$,
  $$values ('upsert'::text, 'Usability study'::text, 'Company A'::text, false, 'This is not an offer or invitation to invest.'::text)$$,
  'the payload has the consented fields and the notice, not the email');
select pg_temp.login_service();
select lives_ok(format($$select public.record_network_sync(%L, 'live', 'cofndr-123')$$, (select id from ids where k = 'req')), 'the network says it''s live');
select is((select count(*)::int from public.network_outbox() where company_id = '22222222-0000-4000-8000-00000000000a'), 0, 'and the outbox is empty');
reset role;

-- Disconnecting withdraws everything; the sync then deletes it on the network.
select pg_temp.login('founder');
select is(public.disconnect_network(pg_temp.id('company_a')), 1, 'one request withdrawn');
select pg_temp.login_service();
select results_eq($$select action, payload ->> 'external_ref' from public.network_outbox() where company_id = '22222222-0000-4000-8000-00000000000a'$$,
  $$values ('delete'::text, 'cofndr-123'::text)$$, 'a delete for the network');

select * from finish();
rollback;
