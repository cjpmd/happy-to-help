-- Studio allowance (Phase S1, docs/SOCIAL-ADS-PHASES.md, D126).
--
-- Every paid plan grants a monthly studio lot (Starter 300, Founder 1,000, Growth 3,000) with
-- the plan credits, expiring with them: unused allowance doesn't roll over. Only studio jobs
-- (social posts, campaigns, images and video, and later the Studio assistant) can spend it, and
-- they spend it first, then plan credits, cohort credits and top-ups as before. Everything else
-- never sees studio lots. The ledger stays insert-only and every balance is still a sum of rows:
-- the general balance now leaves out rows on studio lots, which get their own figure.

alter table public.billing_products
  add column studio_credits integer not null default 0 check (studio_credits >= 0);
update public.billing_products set studio_credits = case product
  when 'plan_starter' then 300 when 'plan_founder' then 1000 when 'plan_growth' then 3000 else 0 end;

alter table public.job_types add column studio boolean not null default false;
update public.job_types set studio = true
where job_type in ('social_post', 'campaign_plan', 'campaign_assets', 'media_image', 'media_video');

-- Lots everything else draws from: studio lots are left out.
create or replace function private.company_lots(p_company uuid, p_at timestamptz default now())
returns table (lot_id uuid, bucket public.credit_bucket, remaining integer, expires_at timestamptz)
language sql
stable
set search_path = ''
as $$
  select l.id, l.bucket, (l.amount + coalesce(sum(r.amount), 0))::integer, l.expires_at
  from public.credit_ledger l
  left join public.credit_ledger r on r.lot_id = l.id
  where l.company_id = p_company and l.entry_type in ('grant', 'topup') and l.bucket <> 'studio'
    and (l.expires_at is null or l.expires_at > p_at)
  group by l.id
  order by case l.bucket when 'plan' then 1 when 'cohort' then 2 else 3 end,
    l.expires_at nulls last, l.created_at, l.id
$$;

-- A company's studio lots with what's left, soonest expiry first.
create function private.studio_lots(p_company uuid, p_at timestamptz default now())
returns table (lot_id uuid, remaining integer, expires_at timestamptz)
language sql
stable
set search_path = ''
as $$
  select l.id, (l.amount + coalesce(sum(r.amount), 0))::integer, l.expires_at
  from public.credit_ledger l
  left join public.credit_ledger r on r.lot_id = l.id
  where l.company_id = p_company and l.entry_type = 'grant' and l.bucket = 'studio'
    and (l.expires_at is null or l.expires_at > p_at)
  group by l.id
  order by l.expires_at nulls last, l.created_at, l.id
$$;

-- Whether a run's job is studio work.
create function private.run_is_studio(p_run uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((
    select t.studio from public.agent_runs r
    join public.agent_jobs j on j.id = r.job_id
    join public.job_types t on t.job_type = j.job_type
    where r.id = p_run), false)
$$;

revoke execute on function private.studio_lots(uuid, timestamptz), private.run_is_studio(uuid) from public, anon, authenticated;

-- Takes `p_amount` as rows of `p_type`: a studio run's from its studio lots first, then (for
-- every run) from the company's other lots in consumption order.
create or replace function private.debit(
  p_company uuid,
  p_type public.ledger_entry_type,
  p_amount integer,
  p_run uuid,
  p_note text,
  p_at timestamptz default now()
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  lot record;
  left_to_take integer := p_amount;
  take integer;
begin
  if p_type not in ('hold', 'usage', 'expiry') then
    raise exception 'debit takes hold, usage or expiry, not %', p_type;
  end if;
  if p_run is not null and private.run_is_studio(p_run) then
    for lot in select * from private.studio_lots(p_company, p_at) where remaining > 0 loop
      exit when left_to_take <= 0;
      take := least(lot.remaining, left_to_take);
      insert into public.credit_ledger (company_id, entry_type, amount, run_id, note, lot_id, created_at)
      values (p_company, p_type, -take, p_run, coalesce(p_note, ''), lot.lot_id, p_at);
      left_to_take := left_to_take - take;
    end loop;
  end if;
  for lot in select * from private.company_lots(p_company, p_at) where remaining > 0 loop
    exit when left_to_take <= 0;
    take := least(lot.remaining, left_to_take);
    insert into public.credit_ledger (company_id, entry_type, amount, run_id, note, lot_id, created_at)
    values (p_company, p_type, -take, p_run, coalesce(p_note, ''), lot.lot_id, p_at);
    left_to_take := left_to_take - take;
  end loop;
  if left_to_take > 0 then
    raise exception 'Not enough credits' using errcode = 'P0001', hint = 'insufficient_credits';
  end if;
end;
$$;

-- As before, except a studio run can also use what's left of the studio allowance.
create or replace function public.reserve_credits(p_company uuid, p_run uuid, p_amount integer, p_note text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  own integer;
  shortfall integer;
  headroom integer;
  cohort record;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Reserve a positive number of credits' using errcode = 'P0001', hint = 'invalid';
  end if;
  if not exists (select 1 from public.agent_runs where id = p_run and company_id = p_company) then
    raise exception 'Run not found for this company' using errcode = 'P0001', hint = 'not_found';
  end if;
  perform private.lock_company_credits(p_company);
  select coalesce(sum(remaining), 0) into own from private.company_lots(p_company) where remaining > 0;
  if private.run_is_studio(p_run) then
    own := own + coalesce((select sum(remaining) from private.studio_lots(p_company) where remaining > 0), 0);
  end if;
  if own < p_amount then
    shortfall := p_amount - own;
    select h.id, h.name into cohort
    from public.cohort_companies cc join public.cohorts h on h.id = cc.cohort_id
    where cc.company_id = p_company;
    if cohort.id is null then
      raise exception 'Not enough credits: this needs % and % are available.', p_amount, own
        using errcode = 'P0001', hint = 'insufficient_credits';
    end if;
    -- One draw at a time per cohort, so two companies can't both take the last of the pool.
    perform pg_advisory_xact_lock(hashtextextended('cohort:' || cohort.id::text, 0));
    headroom := private.cohort_headroom(p_company);
    if headroom < shortfall then
      raise exception 'Not enough credits: this needs %, % are available and the cohort pool allows % more.',
        p_amount, own, headroom using errcode = 'P0001', hint = 'cohort_cap';
    end if;
    insert into public.credit_ledger (company_id, entry_type, amount, note, bucket, cohort_id)
    values (p_company, 'grant', shortfall, 'From the ' || cohort.name || ' pool', 'cohort', cohort.id);
  end if;
  perform private.debit(p_company, 'hold', p_amount, p_run, coalesce(p_note, 'Hold for a run'));
  return p_amount;
end;
$$;

-- As before, with a studio grant defaulting to the plan's month.
create or replace function public.grant_credits(
  p_company uuid,
  p_amount integer,
  p_bucket public.credit_bucket,
  p_note text,
  p_expires_at timestamptz default null,
  p_idempotency_key text default null,
  p_cohort uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing uuid;
  cfg public.credit_config;
  v_id uuid;
begin
  if p_idempotency_key is not null then
    select id into existing from public.credit_ledger where idempotency_key = p_idempotency_key;
    if found then
      return existing;
    end if;
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'A grant must be positive' using errcode = 'P0001', hint = 'invalid';
  end if;
  if (p_bucket = 'cohort') <> (p_cohort is not null) then
    raise exception 'Cohort grants need a cohort, and only they do' using errcode = 'P0001', hint = 'invalid';
  end if;
  select * into cfg from public.credit_config;
  perform private.lock_company_credits(p_company);
  insert into public.credit_ledger (
    company_id, entry_type, amount, note, bucket, expires_at, cohort_id, idempotency_key
  ) values (
    p_company, case p_bucket when 'topup' then 'topup' else 'grant' end::public.ledger_entry_type,
    p_amount, coalesce(p_note, ''), p_bucket,
    coalesce(p_expires_at, case p_bucket
      when 'plan' then now() + cfg.plan_expiry
      when 'studio' then now() + cfg.plan_expiry
      when 'topup' then now() + cfg.topup_expiry
    end),
    p_cohort, p_idempotency_key
  )
  on conflict (idempotency_key) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.credit_ledger where idempotency_key = p_idempotency_key;
  end if;
  return v_id;
end;
$$;

-- As before, with the studio allowance's own note.
create or replace function public.expire_credits(p_at timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  lot record;
  total integer := 0;
begin
  for lot in
    select l.id, l.company_id, l.bucket, (l.amount + coalesce(sum(r.amount), 0))::integer as remaining
    from public.credit_ledger l
    left join public.credit_ledger r on r.lot_id = l.id
    where l.entry_type in ('grant', 'topup') and l.expires_at is not null and l.expires_at <= p_at
    group by l.id
    having l.amount + coalesce(sum(r.amount), 0) > 0
  loop
    perform private.lock_company_credits(lot.company_id);
    insert into public.credit_ledger (company_id, entry_type, amount, note, lot_id)
    values (lot.company_id, 'expiry', -lot.remaining,
      case lot.bucket
        when 'plan' then 'Unused plan credits expired'
        when 'studio' then 'Unused studio allowance expired'
        else 'Top-up credits expired after 12 months' end,
      lot.id);
    total := total + lot.remaining;
  end loop;
  return total;
end;
$$;

-- Whether a ledger row belongs to a studio lot (the lot itself, or a row drawn from one).
create function private.is_studio_row(p_bucket public.credit_bucket, p_lot uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(p_bucket = 'studio', false)
    or (p_lot is not null and exists (select 1 from public.credit_ledger l where l.id = p_lot and l.bucket = 'studio'))
$$;
revoke execute on function private.is_studio_row(public.credit_bucket, uuid) from public, anon;
grant execute on function private.is_studio_row(public.credit_bucket, uuid) to authenticated, service_role;

-- The Billing screen's summary: the general balance leaves out the studio allowance, which has
-- its own line (what's left this month, and the month's grant).
create or replace function public.credit_summary(p_company uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if auth.role() is distinct from 'service_role' and not private.can_read_company(p_company) then
    raise exception 'You don''t have access to this company' using errcode = 'P0001', hint = 'forbidden';
  end if;
  select jsonb_build_object(
    'balance', coalesce((select sum(amount) from public.credit_ledger
      where company_id = p_company and not private.is_studio_row(bucket, lot_id)), 0),
    'held', coalesce((select -sum(amount) from public.credit_ledger
      where company_id = p_company and entry_type in ('hold', 'release') and not private.is_studio_row(bucket, lot_id)), 0),
    'plan', coalesce((select sum(remaining) from private.company_lots(p_company) where bucket = 'plan'), 0),
    'cohort', coalesce((select sum(remaining) from private.company_lots(p_company) where bucket = 'cohort'), 0),
    'topup', coalesce((select sum(remaining) from private.company_lots(p_company) where bucket = 'topup'), 0),
    'studio', coalesce((select sum(remaining) from private.studio_lots(p_company) where remaining > 0), 0),
    'studio_granted', coalesce((select sum(amount) from public.credit_ledger
      where company_id = p_company and bucket = 'studio' and (expires_at is null or expires_at > now())), 0),
    'cohort_headroom', coalesce(private.cohort_headroom(p_company), 0),
    'next_expiry', (
      select jsonb_build_object('at', expires_at, 'credits', remaining)
      from private.company_lots(p_company)
      where remaining > 0 and expires_at is not null
      order by expires_at limit 1
    )
  ) into result;
  return result;
end;
$$;

-- The balance view: the same, plus the studio allowance.
drop view public.company_credit_balance;
create view public.company_credit_balance
with (security_invoker = true)
as
with lots as (
  select l.company_id, l.bucket, l.expires_at, l.amount + coalesce(sum(r.amount), 0) as remaining
  from public.credit_ledger l
  left join public.credit_ledger r on r.lot_id = l.id
  where l.entry_type in ('grant', 'topup')
  group by l.id
)
select
  b.company_id,
  b.balance,
  b.held,
  coalesce((select sum(remaining) from lots where lots.company_id = b.company_id and bucket = 'plan' and (expires_at is null or expires_at > now())), 0)::integer as plan_balance,
  coalesce((select sum(remaining) from lots where lots.company_id = b.company_id and bucket = 'cohort'), 0)::integer as cohort_balance,
  coalesce((select sum(remaining) from lots where lots.company_id = b.company_id and bucket = 'topup' and (expires_at is null or expires_at > now())), 0)::integer as topup_balance,
  coalesce((select sum(remaining) from lots where lots.company_id = b.company_id and bucket = 'studio' and (expires_at is null or expires_at > now())), 0)::integer as studio_balance
from (
  select
    c.company_id,
    coalesce(sum(c.amount) filter (where not private.is_studio_row(c.bucket, c.lot_id)), 0)::integer as balance,
    coalesce(-sum(c.amount) filter (where c.entry_type in ('hold', 'release') and not private.is_studio_row(c.bucket, c.lot_id)), 0)::integer as held
  from public.credit_ledger c
  group by c.company_id
) b;

revoke all on public.company_credit_balance from anon, authenticated;
grant select on public.company_credit_balance to authenticated, service_role;

-- Stripe: a plan payment also grants the plan's studio allowance.
CREATE OR REPLACE FUNCTION public.apply_billing_event(p_event_id text, p_type text, p_actions jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  a jsonb;
  prod public.billing_products;
  v_company uuid;
  done timestamptz;
begin
  if jsonb_typeof(p_actions) is distinct from 'array' then
    raise exception 'Actions must be a list' using errcode = 'P0001', hint = 'invalid';
  end if;
  select id into v_company from public.companies where id = private.try_uuid(p_actions -> 0 ->> 'company_id');
  insert into public.stripe_events (id, type, company_id) values (p_event_id, p_type, v_company)
  on conflict (id) do nothing;
  select processed_at into done from public.stripe_events where id = p_event_id for update;
  if done is not null then
    return 'duplicate';
  end if;
  if jsonb_array_length(p_actions) = 0 then
    update public.stripe_events set processed_at = now(), outcome = 'ignored' where id = p_event_id;
    return 'ignored';
  end if;

  for a in select * from jsonb_array_elements(p_actions) loop
    v_company := private.try_uuid(a ->> 'company_id');
    if v_company is null or not exists (select 1 from public.companies where id = v_company) then
      raise exception 'Unknown company in Stripe event %', p_event_id using errcode = 'P0001', hint = 'not_found';
    end if;
    case a ->> 'kind'
    when 'grant' then
      select * into prod from public.billing_products where product = a ->> 'product';
      if not found then
        raise exception 'Unknown product %', a ->> 'product' using errcode = 'P0001', hint = 'not_found';
      end if;
      perform public.grant_credits(
        v_company, prod.credits,
        case prod.kind when 'plan' then 'plan' else 'topup' end::public.credit_bucket,
        coalesce(a ->> 'note', prod.label || case prod.kind when 'plan' then ' monthly credits' else '' end),
        (a ->> 'expires_at')::timestamptz,
        coalesce(a ->> 'key', 'stripe:' || p_event_id));
      if prod.kind = 'plan' then
        update public.companies set plan = prod.plan where id = v_company;
        -- The plan's studio allowance, expiring with the plan credits (D126).
        if prod.studio_credits > 0 then
          perform public.grant_credits(
            v_company, prod.studio_credits, 'studio',
            prod.label || ' studio allowance',
            (a ->> 'expires_at')::timestamptz,
            coalesce(a ->> 'key', 'stripe:' || p_event_id) || ':studio');
        end if;
      end if;
      insert into public.activity_events (company_id, type, summary)
      values (v_company, 'billing', format('%s: +%s credits', prod.label, prod.credits));
    when 'subscription' then
      select * into prod from public.billing_products where product = a ->> 'product';
      insert into public.subscriptions (company_id, subscription_id, customer_id, status, plan, current_period_end, cancel_at_period_end)
      values (v_company, a ->> 'subscription_id', a ->> 'customer_id', a ->> 'status', prod.plan,
        (a ->> 'current_period_end')::timestamptz, coalesce((a ->> 'cancel_at_period_end')::boolean, false))
      on conflict (company_id) do update set
        subscription_id = excluded.subscription_id,
        customer_id = excluded.customer_id,
        status = excluded.status,
        plan = coalesce(excluded.plan, subscriptions.plan),
        current_period_end = coalesce(excluded.current_period_end, subscriptions.current_period_end),
        cancel_at_period_end = excluded.cancel_at_period_end,
        updated_at = now();
    when 'customer' then
      insert into public.stripe_customers (company_id, customer_id) values (v_company, a ->> 'customer_id')
      on conflict (company_id) do update set customer_id = excluded.customer_id;
    else
      raise exception 'Unknown billing action %', a ->> 'kind' using errcode = 'P0001', hint = 'invalid';
    end case;
  end loop;
  update public.stripe_events set processed_at = now(), outcome = 'applied', error = null where id = p_event_id;
  return 'applied';
end;
$function$;
