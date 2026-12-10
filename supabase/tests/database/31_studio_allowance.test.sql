-- Studio allowance (Phase S1, D126): ring-fenced monthly credits that only studio jobs spend,
-- first; everything else never touches them; holds, settles, refunds and expiry stay exact.
begin;
\ir _setup.psql
select * from no_plan();

-- Company A has a 1000-credit plan lot (from _setup) and no cohort headroom here.
update public.cohort_companies set credit_cap = 0 where company_id = pg_temp.id('company_a');
create function pg_temp.run(p_n integer) returns uuid language sql immutable as $$
  select ('77777777-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid
$$;
create function pg_temp.job(p_n integer) returns uuid language sql immutable as $$
  select ('88888888-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid
$$;
-- Runs 1–3 are social posts (studio); 4 is an investor update (not studio).
insert into public.agent_jobs (id, company_id, job_type)
select pg_temp.job(n), pg_temp.id('company_a'), case when n = 4 then 'investor_update' else 'social_post' end
from generate_series(1, 4) n;
insert into public.agent_runs (id, company_id, job_id, task, pillar, model, status)
select pg_temp.run(n), pg_temp.id('company_a'), pg_temp.job(n), 'Run ' || n, 'grow', 'test-model', 'running'
from generate_series(1, 4) n;
create function pg_temp.summary() returns jsonb language sql as $$ select public.credit_summary(pg_temp.id('company_a')) $$;
grant execute on all functions in schema pg_temp to authenticated, service_role;

-- Plans carry an allowance; social and campaign work is studio work.
select results_eq($$select product, studio_credits from public.billing_products where kind = 'plan' order by price_gbp$$,
  $$values ('plan_starter'::text, 300), ('plan_founder', 1000), ('plan_growth', 3000)$$, 'Starter 300, Founder 1,000, Growth 3,000');
select results_eq($$select job_type from public.job_types where studio order by 1$$,
  $$values ('campaign_assets'::text), ('campaign_plan'), ('media_image'), ('media_video'), ('social_post')$$, 'the studio job types');

-- A Stripe plan payment grants plan credits and the allowance, once.
select pg_temp.login_service();
select is(public.apply_billing_event('evt_studio_1', 'invoice.paid',
  format('[{"kind": "grant", "company_id": "%s", "product": "plan_founder"}]', pg_temp.id('company_a'))::jsonb), 'applied', 'a Founder plan payment');
select is(public.apply_billing_event('evt_studio_1', 'invoice.paid',
  format('[{"kind": "grant", "company_id": "%s", "product": "plan_founder"}]', pg_temp.id('company_a'))::jsonb), 'duplicate', 'replayed');
select results_eq($$select (s ->> 'balance')::int, (s ->> 'studio')::int, (s ->> 'studio_granted')::int from (select pg_temp.summary() s) x$$,
  $$values (6000, 1000, 1000)$$, '5,000 plan credits on the balance, 1,000 studio credits on their own line');
reset role;
select is((select expires_at from public.credit_ledger where bucket = 'studio' and company_id = pg_temp.id('company_a'))
  = (select max(expires_at) from public.credit_ledger where bucket = 'plan' and company_id = pg_temp.id('company_a')), true,
  'the allowance expires with the plan credits');
select pg_temp.login_service();

-- Studio work spends the allowance first, then plan credits.
select is(public.reserve_credits(pg_temp.id('company_a'), pg_temp.run(1), 300), 300, 'a social post holds 300');
select results_eq($$select (s ->> 'balance')::int, (s ->> 'studio')::int from (select pg_temp.summary() s) x$$,
  $$values (6000, 700)$$, 'all of it from the allowance');
select is(public.settle_run(pg_temp.run(1), 0.40), 90, 'settled at 90 credits');
select results_eq($$select (s ->> 'balance')::int, (s ->> 'studio')::int from (select pg_temp.summary() s) x$$,
  $$values (6000, 910)$$, 'charged to the allowance, the rest released');
select is(public.reserve_credits(pg_temp.id('company_a'), pg_temp.run(2), 1200), 1200, 'a bigger studio run');
select results_eq($$select (s ->> 'balance')::int, (s ->> 'studio')::int from (select pg_temp.summary() s) x$$,
  $$values (5710, 0)$$, 'spills from the allowance into plan credits');
select is(public.refund_run(pg_temp.run(2), 'Provider down'), 0, 'refunding an unsettled run releases its hold (nothing charged)');
select results_eq($$select (s ->> 'balance')::int, (s ->> 'studio')::int from (select pg_temp.summary() s) x$$,
  $$values (6000, 910)$$, 'each lot gets back exactly what it gave');

-- Other work never touches the allowance.
select is(public.reserve_credits(pg_temp.id('company_a'), pg_temp.run(4), 500), 500, 'an investor update holds 500');
select results_eq($$select (s ->> 'balance')::int, (s ->> 'studio')::int from (select pg_temp.summary() s) x$$,
  $$values (5500, 910)$$, 'all of it from plan credits');
select throws_like(format($$select public.reserve_credits(%L, %L, 5600)$$, pg_temp.id('company_a'), pg_temp.run(4)),
  'Not enough credits: this needs 5600, 5500 are available%', 'and it can''t borrow from the allowance');
select lives_ok(format($$select public.reserve_credits(%L, %L, 6410)$$, pg_temp.id('company_a'), pg_temp.run(3)),
  'a studio run can use both (910 + 5,500)');
select throws_like(format($$select public.reserve_credits(%L, %L, 1)$$, pg_temp.id('company_a'), pg_temp.run(4)),
  'Not enough credits%', 'leaving nothing');
select results_eq($$select (s ->> 'held')::int from (select pg_temp.summary() s) x$$, $$values (6000)$$,
  'held counts general credits only: 500 + 5,500');
select is(public.settle_run(pg_temp.run(3), 1), 225, 'settled at $1');
select is((select -sum(amount)::int from public.credit_ledger where run_id = pg_temp.run(3) and entry_type = 'usage'
  and private.is_studio_row(bucket, lot_id)), 225, 'the usage came from the allowance first');
select lives_ok(format($$select public.release_hold(%L)$$, pg_temp.run(4)), 'release the investor update');

-- Expiry: unused allowance doesn't roll over.
select cmp_ok(public.expire_credits(now() + interval '400 days'), '>', 0, 'a month later, expiry runs');
select is((select note from public.credit_ledger where entry_type = 'expiry' and private.is_studio_row(bucket, lot_id)
  and company_id = pg_temp.id('company_a')), 'Unused studio allowance expired', 'the leftover allowance expires');
select is((select sum(amount)::int from public.credit_ledger where company_id = pg_temp.id('company_a') and private.is_studio_row(bucket, lot_id)),
  0, 'nothing left on the allowance');
reset role;

-- The balance view and the summary agree, and founders can read both.
select pg_temp.login('founder');
select is((select studio_balance from public.company_credit_balance where company_id = pg_temp.id('company_a')), 0, 'the view''s studio figure');
select is((select balance from public.company_credit_balance where company_id = pg_temp.id('company_a')),
  (select (pg_temp.summary() ->> 'balance')::int), 'the view and the summary agree on the balance');

select * from finish();
rollback;
