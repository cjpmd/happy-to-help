import type { LedgerEntry, Plan } from "./types";

export const PLANS: Record<Plan, { name: string; priceGbp: number; credits: number }> = {
  starter: { name: "Starter", priceGbp: 29, credits: 1500 },
  founder: { name: "Founder", priceGbp: 79, credits: 5000 },
  growth: { name: "Growth", priceGbp: 149, credits: 12000 },
};

export const TOP_UPS = [
  { id: "t10", priceGbp: 10, credits: 500 },
  { id: "t25", priceGbp: 25, credits: 1300 },
  { id: "t50", priceGbp: 50, credits: 2800 },
] as const;

export const LAUNCH_PACK = { priceGbp: 49, credits: 10000 } as const;

export const LOW_BALANCE_THRESHOLD = 0.2;

/**
 * Mirrors the company_credit_balance view: the sum of a company's ledger rows, leaving out the
 * studio allowance (its grant and everything drawn from it), which has its own figure (D126).
 */
export function creditBalance(ledger: LedgerEntry[], companyId: string) {
  const rows = ledger.filter((l) => l.company_id === companyId);
  const studio = studioLotIds(rows);
  return rows.filter((l) => !isStudioRow(l, studio)).reduce((s, l) => s + l.amount, 0);
}

/** Plan-paid studio allowance per month (billing_products.studio_credits). */
export const STUDIO_ALLOWANCE: Record<Plan, number> = { starter: 300, founder: 1000, growth: 3000 };

/** The work kinds that are studio work (job_types.studio). */
export const STUDIO_KINDS = new Set(["social", "image", "video", "campaign"]);

function studioLotIds(rows: LedgerEntry[]) {
  return new Set(rows.filter((l) => l.bucket === "studio").map((l) => l.id));
}
function isStudioRow(l: LedgerEntry, studioLots: Set<string>) {
  return l.bucket === "studio" || (!!l.lot_id && studioLots.has(l.lot_id));
}

/** What's left of the studio allowance, and what was granted, for lots not yet expired. */
export function studioAllowance(ledger: LedgerEntry[], companyId: string, now: Date) {
  const rows = ledger.filter((l) => l.company_id === companyId);
  const lots = rows.filter(
    (l) => l.bucket === "studio" && (!l.expires_at || new Date(l.expires_at) > now),
  );
  const ids = new Set(lots.map((l) => l.id));
  const remaining = rows
    .filter((l) => ids.has(l.id) || (!!l.lot_id && ids.has(l.lot_id)))
    .reduce((s, l) => s + l.amount, 0);
  return { remaining, granted: lots.reduce((s, l) => s + l.amount, 0), lotId: lots[0]?.id ?? null };
}

/** Low-balance banner shows when balance is below 20% of the plan's monthly allowance. */
export function isLowBalance(balance: number, plan: Plan) {
  return balance < PLANS[plan].credits * LOW_BALANCE_THRESHOLD;
}

// Mock work estimates; replace with the agent service's quotes before live work.
export const ACTION_COSTS = {
  chat: 10,
  image: 120,
  video: 400,
  document: 120,
  email: 30,
  social: 40,
  ads: 90,
  autoHour: 150,
} as const;
export function actionQuote(balance: number, credits: number) {
  return { credits, after: balance - credits, affordable: credits >= 0 && balance >= credits };
}
export function autoModeCost(hours: number, perHour: number = ACTION_COSTS.autoHour) {
  if (!Number.isInteger(hours) || hours < 1 || hours > 8) throw new Error("Choose 1–8 hours");
  return hours * perHour;
}

export interface CreditSummary {
  balance: number;
  held: number;
  plan: number;
  cohort: number;
  topup: number;
  /** What a cohort company can still draw from its pool. */
  cohort_headroom: number;
  next_expiry: { at: string; credits: number } | null;
  /** The studio allowance left this month, and the month's grant (D126). */
  studio?: number;
  studio_granted?: number;
}

/**
 * The demo's version of the database's credit_summary(): grants and top-ups are lots, and
 * everything else is taken from plan credits first, then top-ups. The live app reads the real
 * figures from the ledger's lots (supabase/migrations/*_credits_engine.sql).
 */
export function demoCreditSummary(ledger: LedgerEntry[], companyId: string): CreditSummary {
  const all = ledger.filter((l) => l.company_id === companyId);
  const studioLots = studioLotIds(all);
  const rows = all.filter((l) => !isStudioRow(l, studioLots));
  const studio = studioAllowance(ledger, companyId, new Date(0));
  const sum = (types: LedgerEntry["entry_type"][]) =>
    rows.filter((l) => types.includes(l.entry_type)).reduce((n, l) => n + l.amount, 0);
  const balance = rows.reduce((n, l) => n + l.amount, 0);
  const plan = sum(["grant"]);
  const topup = sum(["topup"]);
  const spent = -sum(["hold", "release", "usage", "refund", "expiry"]);
  const fromPlan = Math.min(plan, Math.max(0, spent));
  return {
    balance,
    held: -sum(["hold", "release"]),
    plan: plan - fromPlan,
    cohort: 0,
    topup: Math.max(0, topup - (spent - fromPlan)),
    cohort_headroom: 0,
    next_expiry: null,
    studio: studio.remaining,
    studio_granted: studio.granted,
  };
}
