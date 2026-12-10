// Options, convertibles and modelling (Phase 26): types, vesting, the fully diluted view, the
// round modeller and the exit waterfall, plus the demo store's copies of the database rules in
// supabase/migrations/20261212100000_equity_modelling.sql. Pure; tested in
// src/test/equityModel.test.ts. Models are estimates for planning, not advice.
import type { ComplianceItem } from "./types";
import {
  demoAddDraft,
  holdingsAsAt,
  type EquityEvent,
  type EquityTables,
  type ShareClass,
} from "./equity";
import { fmtDate } from "./format";

export type SchemeKind = "emi" | "csop" | "unapproved";
export type InstrumentKind = "asa" | "cln" | "warrant";

export interface OptionScheme {
  id: string;
  company_id: string;
  kind: SchemeKind;
  name: string;
  share_class_id: string;
  pool_size: number;
  created_at: string;
}

export interface OptionGrant {
  id: string;
  company_id: string;
  scheme_id: string;
  holder_id: string;
  quantity: number;
  exercise_price_pence: number;
  grant_date: string;
  vesting_start: string;
  cliff_months: number;
  total_months: number;
  vest_every_months: 1 | 3 | 12;
  acceleration: "none" | "single" | "double";
  lapsed_quantity: number;
  lapsed_on: string | null;
  lapse_reason: string;
  hmrc_notified_on: string | null;
  compliance_item_id: string | null;
  note: string;
  created_at: string;
}

export interface Instrument {
  id: string;
  company_id: string;
  kind: InstrumentKind;
  holder_id: string;
  principal_pence: number;
  discount_pct: number;
  valuation_cap_pence: number | null;
  interest_pct: number;
  warrant_shares: number | null;
  warrant_price_pence: number | null;
  share_class_id: string | null;
  issue_date: string;
  longstop_date: string | null;
  status: "outstanding" | "repaid" | "lapsed";
  note: string;
  created_at: string;
}

export interface RoundInputs {
  pre_money_gbp: number;
  raise_gbp: number;
  /** The unallocated pool as a share of the post-money fully diluted total, 0–100. */
  pool_target_pct: number;
  include_convertibles: boolean;
  investor_name: string;
}

export interface RoundScenario {
  id: string;
  company_id: string;
  name: string;
  inputs: RoundInputs;
  created_at: string;
}

export interface NewGrant {
  scheme_id: string;
  holder_id: string;
  quantity: number;
  exercise_price_pence: number;
  grant_date: string;
  vesting_start: string | null;
  cliff_months: number;
  total_months: number;
  vest_every_months: 1 | 3 | 12;
  acceleration: OptionGrant["acceleration"];
  note: string;
}

export interface NewInstrument {
  kind: InstrumentKind;
  holder_id: string;
  principal_pence: number;
  issue_date: string;
  discount_pct: number;
  valuation_cap_pence: number | null;
  interest_pct: number;
  longstop_date: string | null;
  warrant_shares: number | null;
  warrant_price_pence: number | null;
  share_class_id: string | null;
  note: string;
}

export interface ModelTables extends EquityTables {
  option_schemes: OptionScheme[];
  option_grants: OptionGrant[];
  instruments: Instrument[];
  round_scenarios: RoundScenario[];
}

export const SCHEME_LABELS: Record<SchemeKind, string> = {
  emi: "EMI",
  csop: "CSOP",
  unapproved: "Unapproved",
};
export const INSTRUMENT_LABELS: Record<InstrumentKind, string> = {
  asa: "ASA",
  cln: "Convertible loan note",
  warrant: "Warrant",
};

const live = (events: EquityEvent[]) => {
  const reversed = new Set(events.map((e) => e.reverses_event_id).filter(Boolean));
  return events.filter((e) => e.kind === "allotment" && !reversed.has(e.id));
};

/** Options exercised from a grant: its allotments (drafts too, so none is exercised twice). */
export function exercised(events: EquityEvent[], grantId: string): number {
  return live(events)
    .filter((e) => e.option_grant_id === grantId)
    .reduce((s, e) => s + e.quantity, 0);
}

/** Options still held under a grant: granted, less lapsed, less exercised. */
export function outstanding(g: OptionGrant, events: EquityEvent[]): number {
  return g.quantity - g.lapsed_quantity - exercised(events, g.id);
}

export function poolAvailable(scheme: OptionScheme, grants: OptionGrant[]): number {
  return (
    scheme.pool_size -
    grants
      .filter((g) => g.scheme_id === scheme.id)
      .reduce((s, g) => s + g.quantity - g.lapsed_quantity, 0)
  );
}

/** Whole months from one date to another. */
export function monthsBetween(from: string, to: string): number {
  const [fy = 0, fm = 1, fd = 1] = from.split("-").map(Number);
  const [ty = 0, tm = 1, td = 1] = to.split("-").map(Number);
  return (ty - fy) * 12 + (tm - fm) - (td < fd ? 1 : 0);
}

/** Options vested by a date: nothing before the cliff, then in steps to the end. */
export function vestedAsAt(g: OptionGrant, date: string): number {
  const cap = g.quantity - g.lapsed_quantity;
  if (date < g.vesting_start) return 0;
  if (g.total_months === 0) return cap;
  const m = monthsBetween(g.vesting_start, date);
  if (m < g.cliff_months) return 0;
  const steps = Math.floor(Math.min(m, g.total_months) / g.vest_every_months) * g.vest_every_months;
  return Math.min(cap, Math.floor((g.quantity * steps) / g.total_months));
}

/** The HMRC deadline for an EMI grant: 6 July after the tax year (ending 5 April) of the grant. */
export function emiNotifyBy(grantDate: string): string {
  const y = Number(grantDate.slice(0, 4));
  return `${grantDate > `${y}-04-05` ? y + 1 : y}-07-06`;
}

/** Whether an ASA or loan note has converted (a live allotment links to it). */
export function converted(i: Instrument, events: EquityEvent[]): boolean {
  return live(events).some((e) => e.instrument_id === i.id);
}

/** The amount a convertible converts: principal, plus simple interest for a loan note. */
export function conversionAmountPence(i: Instrument, date: string): number {
  if (i.kind === "warrant") return 0;
  if (i.kind !== "cln" || !i.interest_pct) return i.principal_pence;
  const years = Math.max(0, monthsBetween(i.issue_date, date)) / 12;
  return i.principal_pence * (1 + (i.interest_pct / 100) * years);
}

export interface FullyDiluted {
  issued: number;
  optionsOutstanding: number;
  poolAvailable: number;
  warrants: number;
  total: number;
  /** Per holder: issued shares, options held, warrants held. */
  holders: {
    holder_id: string;
    issued: number;
    options: number;
    warrants: number;
    total: number;
  }[];
}

/**
 * The fully diluted cap table as at a date: issued shares, options granted and not yet exercised
 * or lapsed, the unallocated pool and outstanding warrants. Convertibles aren't included: how
 * many shares they become depends on the next round (see roundModel).
 */
export function fullyDiluted(t: ModelTables, companyId: string, date: string): FullyDiluted {
  const holdings = holdingsAsAt(t.equity_events, companyId, date);
  const by = new Map<string, { issued: number; options: number; warrants: number }>();
  const add = (id: string, k: "issued" | "options" | "warrants", n: number) => {
    const h = by.get(id) ?? { issued: 0, options: 0, warrants: 0 };
    h[k] += n;
    by.set(id, h);
  };
  for (const h of holdings) add(h.stakeholder_id, "issued", h.shares);
  const grants = t.option_grants.filter((g) => g.company_id === companyId && g.grant_date <= date);
  for (const g of grants) {
    const n = outstanding(g, t.equity_events);
    if (n > 0) add(g.holder_id, "options", n);
  }
  const warrants = t.instruments.filter(
    (i) =>
      i.company_id === companyId &&
      i.kind === "warrant" &&
      i.status === "outstanding" &&
      i.issue_date <= date &&
      !converted(i, t.equity_events),
  );
  for (const w of warrants) add(w.holder_id, "warrants", w.warrant_shares ?? 0);
  const pool = t.option_schemes
    .filter((s) => s.company_id === companyId)
    .reduce((s, sc) => s + poolAvailable(sc, t.option_grants), 0);
  const holders = [...by.entries()]
    .map(([holder_id, h]) => ({ holder_id, ...h, total: h.issued + h.options + h.warrants }))
    .sort((a, b) => b.total - a.total);
  const issued = holdings.reduce((s, h) => s + h.shares, 0);
  const optionsOutstanding = holders.reduce((s, h) => s + h.options, 0);
  const w = holders.reduce((s, h) => s + h.warrants, 0);
  return {
    issued,
    optionsOutstanding,
    poolAvailable: pool,
    warrants: w,
    total: issued + optionsOutstanding + pool + w,
    holders,
  };
}

export interface RoundRow {
  name: string;
  before: number;
  beforePct: number;
  after: number;
  afterPct: number;
}

export interface RoundResult {
  pricePence: number;
  investorShares: number;
  poolTopUp: number;
  conversions: { instrument_id: string; holder: string; shares: number; pricePence: number }[];
  preFd: number;
  postFd: number;
  postMoneyGbp: number;
  rows: RoundRow[];
  /** Why the model can't run, if it can't. */
  error?: string;
}

/**
 * A priced round on the fully diluted cap table. The pool top-up and any convertibles come out
 * of the pre-money (the usual UK and US term sheet), so new investors get exactly their raise
 * at the round price. Convertibles convert at the lower of the discounted round price and their
 * cap price (cap ÷ pre-round fully diluted shares).
 */
export function roundModel(
  t: ModelTables,
  companyId: string,
  date: string,
  inputs: RoundInputs,
): RoundResult {
  const fd = fullyDiluted(t, companyId, date);
  const empty: RoundResult = {
    pricePence: 0,
    investorShares: 0,
    poolTopUp: 0,
    conversions: [],
    preFd: fd.total,
    postFd: fd.total,
    postMoneyGbp: 0,
    rows: [],
  };
  const pre = inputs.pre_money_gbp * 100;
  const raise = inputs.raise_gbp * 100;
  const p = inputs.pool_target_pct / 100;
  const k = (pre + raise) / Math.max(pre, 1);
  if (!(pre > 0) || !(raise > 0))
    return { ...empty, error: "Enter a pre-money valuation and a raise above £0" };
  if (fd.total <= 0) return { ...empty, error: "Record some shares first" };
  if (!(p >= 0) || p * k >= 1)
    return { ...empty, error: "The pool target is too large for this round" };
  const S = fd.total;
  const notes = inputs.include_convertibles
    ? t.instruments.filter(
        (i) =>
          i.company_id === companyId &&
          i.kind !== "warrant" &&
          i.status === "outstanding" &&
          !converted(i, t.equity_events),
      )
    : [];
  let T = 0;
  let conv: RoundResult["conversions"] = [];
  for (let iter = 0; iter < 100; iter++) {
    const C = conv.reduce((s, c) => s + c.shares, 0);
    const price = pre / (S + T + C);
    conv = notes.map((i) => {
      const discounted = price * (1 - i.discount_pct / 100);
      const capPrice = i.valuation_cap_pence ? i.valuation_cap_pence / S : Infinity;
      const cp = Math.min(discounted, capPrice);
      return {
        instrument_id: i.id,
        holder: t.stakeholders.find((s) => s.id === i.holder_id)?.name ?? "Holder",
        shares: Math.floor(conversionAmountPence(i, date) / cp),
        pricePence: cp,
      };
    });
    const C2 = conv.reduce((s, c) => s + c.shares, 0);
    const T2 = Math.max(0, Math.ceil((p * k * (S + C2) - fd.poolAvailable) / (1 - p * k)));
    if (T2 === T && C2 === C) break;
    T = T2;
  }
  const C = conv.reduce((s, c) => s + c.shares, 0);
  const price = pre / (S + T + C);
  const N = Math.floor(raise / price);
  const postFd = S + T + C + N;
  const name = (id: string) => t.stakeholders.find((s) => s.id === id)?.name ?? "Holder";
  const rows: RoundRow[] = [];
  const pct = (n: number, d: number) => (d ? (n / d) * 100 : 0);
  for (const h of fd.holders) {
    const extra = conv
      .filter((c) => t.instruments.find((i) => i.id === c.instrument_id)?.holder_id === h.holder_id)
      .reduce((s, c) => s + c.shares, 0);
    rows.push({
      name: name(h.holder_id),
      before: h.total,
      beforePct: pct(h.total, S),
      after: h.total + extra,
      afterPct: pct(h.total + extra, postFd),
    });
  }
  // Convertible holders with nothing else on the cap table yet.
  for (const c of conv) {
    const holderId = t.instruments.find((i) => i.id === c.instrument_id)?.holder_id ?? "";
    if (fd.holders.some((h) => h.holder_id === holderId)) continue;
    const existing = rows.find((r) => r.name === c.holder);
    if (existing) {
      existing.after += c.shares;
      existing.afterPct = pct(existing.after, postFd);
    } else
      rows.push({
        name: c.holder,
        before: 0,
        beforePct: 0,
        after: c.shares,
        afterPct: pct(c.shares, postFd),
      });
  }
  rows.push({
    name: "Unallocated pool",
    before: fd.poolAvailable,
    beforePct: pct(fd.poolAvailable, S),
    after: fd.poolAvailable + T,
    afterPct: pct(fd.poolAvailable + T, postFd),
  });
  rows.push({
    name: inputs.investor_name.trim() || "New investors",
    before: 0,
    beforePct: 0,
    after: N,
    afterPct: pct(N, postFd),
  });
  return {
    pricePence: price,
    investorShares: N,
    poolTopUp: T,
    conversions: conv,
    preFd: S,
    postFd,
    postMoneyGbp: (price * postFd) / 100,
    rows: rows.sort((a, b) => b.after - a.after),
  };
}

export interface WaterfallLine {
  holder_id: string;
  name: string;
  preference: number;
  common: number;
  total: number;
}

export interface WaterfallResult {
  lines: WaterfallLine[];
  /** Classes that do better converting to ordinary than taking their preference. */
  converting: string[];
  perCommonSharePence: number;
}

/**
 * Who gets what if the company is sold for a price, on issued shares as at a date. Preference
 * classes are paid their multiple of what was paid for their shares, most senior first (pro rata
 * within a tier); what's left goes to ordinary shares, participating classes and any
 * non-participating class better off converting. Options and convertibles aren't included.
 */
export function waterfall(
  t: ModelTables,
  companyId: string,
  date: string,
  exitGbp: number,
): WaterfallResult {
  const exit = Math.max(0, exitGbp * 100);
  const holdings = holdingsAsAt(t.equity_events, companyId, date);
  const classes = new Map(
    t.share_classes.filter((c) => c.company_id === companyId).map((c) => [c.id, c]),
  );
  // What each holder paid for each class: their live allotments' price × quantity.
  const paid = new Map<string, number>();
  for (const e of live(t.equity_events)) {
    if (e.company_id !== companyId || e.status !== "recorded" || e.effective_date > date) continue;
    const key = `${e.to_stakeholder_id}|${e.share_class_id}`;
    paid.set(key, (paid.get(key) ?? 0) + e.quantity * (e.price_per_share_pence ?? 0));
  }
  const prefOf = (h: (typeof holdings)[number]) => {
    const c = classes.get(h.share_class_id);
    return c && c.liquidation_pref_multiple > 0
      ? c.liquidation_pref_multiple * (paid.get(`${h.stakeholder_id}|${h.share_class_id}`) ?? 0)
      : 0;
  };
  const isPref = (c: ShareClass | undefined) => !!c && c.liquidation_pref_multiple > 0;
  const converting = new Set<string>();
  let result: { pref: Map<string, number>; perShare: number } = { pref: new Map(), perShare: 0 };
  for (let pass = 0; pass <= classes.size; pass++) {
    // Preferences, by seniority tier.
    const pref = new Map<string, number>();
    let remaining = exit;
    const tiers = [
      ...new Set(
        [...classes.values()]
          .filter((c) => isPref(c) && !converting.has(c.id))
          .map((c) => c.seniority),
      ),
    ].sort((a, b) => b - a);
    for (const tier of tiers) {
      const due = holdings.filter((h) => {
        const c = classes.get(h.share_class_id);
        return isPref(c) && c!.seniority === tier && !converting.has(h.share_class_id);
      });
      const owed = due.reduce((s, h) => s + prefOf(h), 0);
      const pay = Math.min(owed, remaining);
      for (const h of due) {
        const key = `${h.stakeholder_id}|${h.share_class_id}`;
        pref.set(key, owed ? (prefOf(h) / owed) * pay : 0);
      }
      remaining -= pay;
    }
    const commonShares = holdings
      .filter((h) => {
        const c = classes.get(h.share_class_id);
        return !isPref(c) || c!.participating || converting.has(h.share_class_id);
      })
      .reduce((s, h) => s + h.shares, 0);
    const perShare = commonShares ? remaining / commonShares : 0;
    result = { pref, perShare };
    // Would any non-participating preference class do better as ordinary shares?
    let changed = false;
    for (const c of classes.values()) {
      if (!isPref(c) || c.participating || converting.has(c.id)) continue;
      const mine = holdings.filter((h) => h.share_class_id === c.id);
      const asPref = mine.reduce(
        (s, h) => s + (pref.get(`${h.stakeholder_id}|${h.share_class_id}`) ?? 0),
        0,
      );
      const asCommon = mine.reduce((s, h) => s + h.shares, 0) * perShare;
      if (asCommon > asPref) {
        converting.add(c.id);
        changed = true;
      }
    }
    if (!changed) break;
  }
  const lines = new Map<string, WaterfallLine>();
  for (const h of holdings) {
    const name = t.stakeholders.find((s) => s.id === h.stakeholder_id)?.name ?? "Holder";
    const line = lines.get(h.stakeholder_id) ?? {
      holder_id: h.stakeholder_id,
      name,
      preference: 0,
      common: 0,
      total: 0,
    };
    const c = classes.get(h.share_class_id);
    line.preference += result.pref.get(`${h.stakeholder_id}|${h.share_class_id}`) ?? 0;
    if (!isPref(c) || c!.participating || converting.has(h.share_class_id))
      line.common += h.shares * result.perShare;
    line.total = line.preference + line.common;
    lines.set(h.stakeholder_id, line);
  }
  return {
    lines: [...lines.values()].sort((a, b) => b.total - a.total),
    converting: [...converting].map((id) => classes.get(id)?.name ?? ""),
    perCommonSharePence: result.perShare,
  };
}

// The demo store's rules (the same as the database's RPCs) ------------------------------------

type Ctx = { now: Date; uid: (p: string) => string };
type Result<X = object> = ({ db: ModelTables } & X) | { error: string };
const today = (ctx: Ctx) => ctx.now.toISOString().slice(0, 10);
const holderName = (t: ModelTables, id: string, cid: string) =>
  t.stakeholders.find((s) => s.id === id && s.company_id === cid)?.name;

export function demoCreateScheme(
  t: ModelTables,
  cid: string,
  s: { kind: SchemeKind; name: string; share_class_id: string; pool_size: number },
  ctx: Ctx,
): Result<{ id: string }> {
  const name = s.name.trim();
  if (!name) return { error: "Name the scheme" };
  if (!t.share_classes.some((c) => c.id === s.share_class_id && c.company_id === cid))
    return { error: "Choose one of this company's share classes" };
  if (!Number.isInteger(s.pool_size) || s.pool_size <= 0)
    return { error: "The pool must be more than 0 shares" };
  if (
    t.option_schemes.some(
      (x) => x.company_id === cid && x.name.toLowerCase() === name.toLowerCase(),
    )
  )
    return { error: `There is already a scheme called ${name}` };
  const row: OptionScheme = {
    ...s,
    name,
    id: ctx.uid("os"),
    company_id: cid,
    created_at: ctx.now.toISOString(),
  };
  return { db: { ...t, option_schemes: [...t.option_schemes, row] }, id: row.id };
}

export function demoResizePool(t: ModelTables, schemeId: string, size: number): Result {
  const s = t.option_schemes.find((x) => x.id === schemeId);
  if (!s) return { error: "Scheme not found" };
  const granted = s.pool_size - poolAvailable(s, t.option_grants);
  if (!(size >= granted))
    return { error: `The pool can't be smaller than the ${granted} options already granted` };
  return {
    db: {
      ...t,
      option_schemes: t.option_schemes.map((x) =>
        x.id === schemeId ? { ...x, pool_size: size } : x,
      ),
    },
  };
}

export function demoGrantOptions(t: ModelTables, g: NewGrant, ctx: Ctx): Result<{ id: string }> {
  const s = t.option_schemes.find((x) => x.id === g.scheme_id);
  if (!s) return { error: "Scheme not found" };
  const name = holderName(t, g.holder_id, s.company_id);
  if (!name) return { error: "Choose a holder from this company's cap table" };
  if (!Number.isInteger(g.quantity) || g.quantity <= 0)
    return { error: "Grant more than 0 options" };
  const left = poolAvailable(s, t.option_grants);
  if (g.quantity > left) return { error: `Only ${left} options are left in the ${s.name} pool` };
  if (!g.grant_date || g.grant_date > today(ctx))
    return { error: "The grant date can't be in the future" };
  if (!(g.exercise_price_pence >= 0)) return { error: "Set an exercise price (it can be 0)" };
  if (g.cliff_months > g.total_months)
    return { error: "The cliff can't be longer than the vesting period" };
  let compliance: ComplianceItem[] = t.compliance_items;
  let itemId: string | null = null;
  if (s.kind === "emi") {
    const due = emiNotifyBy(g.grant_date);
    const item: ComplianceItem = {
      id: ctx.uid("ci"),
      company_id: s.company_id,
      title: `Notify HMRC of the EMI option grant to ${name} on ${fmtDate(g.grant_date)}`,
      category: "HMRC",
      due_date: due,
      status: due < today(ctx) ? "overdue" : "upcoming",
      statutory: true,
    };
    compliance = [...compliance, item];
    itemId = item.id;
  }
  const row: OptionGrant = {
    ...g,
    id: ctx.uid("og"),
    company_id: s.company_id,
    vesting_start: g.vesting_start ?? g.grant_date,
    lapsed_quantity: 0,
    lapsed_on: null,
    lapse_reason: "",
    hmrc_notified_on: null,
    compliance_item_id: itemId,
    note: g.note.slice(0, 1000),
    created_at: ctx.now.toISOString(),
  };
  return {
    db: { ...t, compliance_items: compliance, option_grants: [...t.option_grants, row] },
    id: row.id,
  };
}

export function demoLapseOptions(
  t: ModelTables,
  grantId: string,
  qty: number,
  date: string,
  reason: string,
): Result {
  const g = t.option_grants.find((x) => x.id === grantId);
  if (!g) return { error: "Grant not found" };
  const left = outstanding(g, t.equity_events);
  if (!Number.isInteger(qty) || qty <= 0 || qty > left)
    return { error: `Only ${left} options on this grant can lapse` };
  if (!reason.trim()) return { error: "Say why they lapsed" };
  return {
    db: {
      ...t,
      option_grants: t.option_grants.map((x) =>
        x.id === grantId
          ? {
              ...x,
              lapsed_quantity: x.lapsed_quantity + qty,
              lapsed_on: date,
              lapse_reason: reason.trim().slice(0, 500),
            }
          : x,
      ),
    },
  };
}

function linkDraft(t: EquityTables, id: string, patch: Partial<EquityEvent>): EquityEvent[] {
  return t.equity_events.map((e) => (e.id === id ? { ...e, ...patch } : e));
}

export function demoExerciseOptions(
  t: ModelTables,
  grantId: string,
  qty: number,
  date: string,
  ctx: Ctx,
): Result<{ id: string }> {
  const g = t.option_grants.find((x) => x.id === grantId);
  if (!g) return { error: "Grant not found" };
  const s = t.option_schemes.find((x) => x.id === g.scheme_id)!;
  const left = outstanding(g, t.equity_events);
  if (!Number.isInteger(qty) || qty <= 0 || qty > left)
    return { error: `Only ${left} options on this grant can be exercised` };
  const r = demoAddDraft(
    t,
    g.company_id,
    {
      kind: "allotment",
      effective_date: date,
      share_class_id: s.share_class_id,
      from_stakeholder_id: null,
      to_stakeholder_id: g.holder_id,
      quantity: qty,
      price_per_share_pence: g.exercise_price_pence,
      tax_relief: "none",
      note: `Option exercise (${s.name})`,
      on_incorporation: false,
    },
    ctx,
  );
  if ("error" in r) return r;
  const id = r.id!;
  return {
    db: { ...t, ...r.db, equity_events: linkDraft(r.db, id, { option_grant_id: grantId }) },
    id,
  };
}

export function demoAddInstrument(
  t: ModelTables,
  cid: string,
  i: NewInstrument,
  ctx: Ctx,
): Result<{ id: string }> {
  if (!holderName(t, i.holder_id, cid))
    return { error: "Choose a holder from this company's cap table" };
  if (
    i.share_class_id &&
    !t.share_classes.some((c) => c.id === i.share_class_id && c.company_id === cid)
  )
    return { error: "Choose one of this company's share classes" };
  if (i.kind === "warrant" && !((i.warrant_shares ?? 0) > 0))
    return { error: "Say how many shares the warrant is over" };
  if (i.kind !== "warrant" && !(i.principal_pence > 0))
    return { error: "Enter the amount invested" };
  if (!i.issue_date || i.issue_date > today(ctx))
    return { error: "The issue date can't be in the future" };
  const row: Instrument = {
    ...i,
    principal_pence: i.kind === "warrant" ? 0 : i.principal_pence,
    warrant_shares: i.kind === "warrant" ? i.warrant_shares : null,
    warrant_price_pence: i.kind === "warrant" ? i.warrant_price_pence : null,
    id: ctx.uid("in"),
    company_id: cid,
    status: "outstanding",
    note: i.note.slice(0, 1000),
    created_at: ctx.now.toISOString(),
  };
  return { db: { ...t, instruments: [...t.instruments, row] }, id: row.id };
}

export function demoConvertInstrument(
  t: ModelTables,
  instrumentId: string,
  qty: number,
  date: string,
  classId: string | null,
  ctx: Ctx,
): Result<{ id: string }> {
  const i = t.instruments.find((x) => x.id === instrumentId);
  if (!i) return { error: "Instrument not found" };
  if (i.status !== "outstanding" || converted(i, t.equity_events))
    return { error: "This instrument has already converted or ended" };
  const cls = classId ?? i.share_class_id;
  if (!cls) return { error: "Choose the share class it converts into" };
  const price =
    i.kind === "warrant"
      ? i.warrant_price_pence
      : qty > 0
        ? Math.round((i.principal_pence / qty) * 1e8) / 1e8
        : null;
  const r = demoAddDraft(
    t,
    i.company_id,
    {
      kind: "allotment",
      effective_date: date,
      share_class_id: cls,
      from_stakeholder_id: null,
      to_stakeholder_id: i.holder_id,
      quantity: qty,
      price_per_share_pence: price,
      tax_relief: "none",
      note: `Conversion of ${i.kind === "asa" ? "ASA" : i.kind === "cln" ? "loan note" : "warrant"}`,
      on_incorporation: false,
    },
    ctx,
  );
  if ("error" in r) return r;
  const id = r.id!;
  return {
    db: { ...t, ...r.db, equity_events: linkDraft(r.db, id, { instrument_id: instrumentId }) },
    id,
  };
}

export function demoEndInstrument(
  t: ModelTables,
  id: string,
  status: Instrument["status"],
): Result {
  if (!t.instruments.some((x) => x.id === id)) return { error: "Instrument not found" };
  return {
    db: { ...t, instruments: t.instruments.map((x) => (x.id === id ? { ...x, status } : x)) },
  };
}

export function demoSaveScenario(
  t: ModelTables,
  cid: string,
  name: string,
  inputs: RoundInputs,
  ctx: Ctx,
): Result<{ id: string }> {
  if (!name.trim()) return { error: "Name the scenario" };
  if (t.round_scenarios.filter((s) => s.company_id === cid).length >= 50)
    return { error: "Delete an old scenario first (50 at most)" };
  const row: RoundScenario = {
    id: ctx.uid("rs"),
    company_id: cid,
    name: name.trim().slice(0, 80),
    inputs,
    created_at: ctx.now.toISOString(),
  };
  return { db: { ...t, round_scenarios: [row, ...t.round_scenarios] }, id: row.id };
}

export function demoDeleteScenario(t: ModelTables, id: string): Result {
  if (!t.round_scenarios.some((s) => s.id === id)) return { error: "Scenario not found" };
  return { db: { ...t, round_scenarios: t.round_scenarios.filter((s) => s.id !== id) } };
}

/** StudyBuddy's EMI scheme, one grant and an ASA, matching supabase/seed.sql. */
export function demoEquityModel(now: Date): Pick<
  ModelTables,
  "option_schemes" | "option_grants" | "instruments" | "round_scenarios"
> & {
  stakeholders: EquityTables["stakeholders"];
  compliance_items: ComplianceItem[];
} {
  const day = (n: number) => new Date(now.getTime() - n * 86400000).toISOString().slice(0, 10);
  const at = (n: number) => new Date(now.getTime() - n * 86400000).toISOString();
  const grantDate = day(5);
  const item: ComplianceItem = {
    id: "ci_sb_emi",
    company_id: "c1",
    title: `Notify HMRC of the EMI option grant to Priya Shah on ${fmtDate(grantDate)}`,
    category: "HMRC",
    due_date: emiNotifyBy(grantDate),
    status: "upcoming",
    statutory: true,
  };
  return {
    stakeholders: [
      {
        id: "sh_sb_priya",
        company_id: "c1",
        kind: "person",
        name: "Priya Shah",
        email: "priya.shah@example.com",
        is_founder: false,
        is_employee: true,
        created_at: at(5),
      },
      {
        id: "sh_sb_launch",
        company_id: "c1",
        kind: "entity",
        name: "Launch Tayside Fund",
        email: "",
        is_founder: false,
        is_employee: false,
        created_at: at(20),
      },
    ],
    option_schemes: [
      {
        id: "os_sb_emi",
        company_id: "c1",
        kind: "emi",
        name: "Staff EMI",
        share_class_id: "sc_sb_ord",
        pool_size: 100000,
        created_at: at(6),
      },
    ],
    option_grants: [
      {
        id: "og_sb_priya",
        company_id: "c1",
        scheme_id: "os_sb_emi",
        holder_id: "sh_sb_priya",
        quantity: 20000,
        exercise_price_pence: 100,
        grant_date: grantDate,
        vesting_start: grantDate,
        cliff_months: 12,
        total_months: 48,
        vest_every_months: 1,
        acceleration: "double",
        lapsed_quantity: 0,
        lapsed_on: null,
        lapse_reason: "",
        hmrc_notified_on: null,
        compliance_item_id: item.id,
        note: "First engineering hire",
        created_at: at(5),
      },
    ],
    instruments: [
      {
        id: "in_sb_asa",
        company_id: "c1",
        kind: "asa",
        holder_id: "sh_sb_launch",
        principal_pence: 2500000,
        discount_pct: 20,
        valuation_cap_pence: 300000000,
        interest_pct: 0,
        warrant_shares: null,
        warrant_price_pence: null,
        share_class_id: "sc_sb_ord",
        issue_date: day(20),
        longstop_date: day(20 - 180),
        status: "outstanding",
        note: "£25k ASA, 20% discount, £3m cap, 6-month longstop",
        created_at: at(20),
      },
    ],
    round_scenarios: [],
    compliance_items: [item],
  };
}
