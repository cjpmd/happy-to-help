-- Studio allowance (Phase S1, docs/SOCIAL-ADS-PHASES.md): a credit bucket for the monthly
-- allowance that only social and ads work can spend. On its own so the value is committed
-- before the next migration uses it.
alter type public.credit_bucket add value if not exists 'studio';
