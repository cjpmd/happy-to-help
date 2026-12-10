// The cap table (Phase 25): types, the "as at" maths, and the demo store's versions of the
// database rules in supabase/migrations/20261211100000_cap_table.sql. Pure; tested in
// src/test/equity.test.ts. Share counts are whole numbers; money is pence.
import type { ComplianceItem } from "./types";
import { fmtDate } from "./format";

export type StakeholderKind = "person" | "entity" | "university" | "option_pool" | "trust";
export type EquityKind = "allotment" | "transfer" | "buyback" | "cancellation" | "reversal";
export type TaxRelief = "seis" | "eis" | "none" | "pending";

export interface ShareClass {
  id: string;
  company_id: string;
  name: string;
  /** Nominal value per share in pence: £0.0001 is 0.01. */
  nominal_value_pence: number;
  votes_per_share: number;
  /** 0 for ordinary shares, 1 for a 1x liquidation preference. */
  liquidation_pref_multiple: number;
  participating: boolean;
  /** Higher is paid first on an exit. */
  seniority: number;
  created_at: string;
}

export interface Stakeholder {
  id: string;
  company_id: string;
  kind: StakeholderKind;
  name: string;
  email: string;
  is_founder: boolean;
  is_employee: boolean;
  created_at: string;
}

export interface EquityEvent {
  id: string;
  company_id: string;
  kind: EquityKind;
  effective_date: string;
  share_class_id: string;
  from_stakeholder_id: string | null;
  to_stakeholder_id: string | null;
  quantity: number;
  price_per_share_pence: number | null;
  tax_relief: TaxRelief;
  /** Subscriber shares taken on incorporation (no SH01). */
  on_incorporation: boolean;
  note: string;
  reverses_event_id: string | null;
  status: "draft" | "recorded";
  compliance_item_id: string | null;
  /** Phase 26: the option grant an exercise came from, or the instrument a conversion did. */
  option_grant_id: string | null;
  instrument_id: string | null;
  recorded_at: string | null;
  created_at: string;
}

export type NewShareClass = Pick<
  ShareClass,
  | "name"
  | "nominal_value_pence"
  | "votes_per_share"
  | "liquidation_pref_multiple"
  | "participating"
  | "seniority"
>;

export interface StakeholderInput {
  /** Set to change an existing stakeholder. */
  id?: string;
  kind: StakeholderKind;
  name: string;
  email: string;
  is_founder: boolean;
  is_employee: boolean;
}

export interface NewEquityEvent {
  kind: Exclude<EquityKind, "reversal">;
  effective_date: string;
  share_class_id: string;
  from_stakeholder_id: string | null;
  to_stakeholder_id: string | null;
  quantity: number;
  price_per_share_pence: number | null;
  tax_relief: TaxRelief;
  note: string;
  on_incorporation: boolean;
}

/** A row of an imported spreadsheet (see parseCapTableCsv). */
export interface CapTableRow {
  holder: string;
  email?: string | undefined;
  kind?: string | undefined;
  class?: string | undefined;
  shares: number;
  price_pence?: number | null | undefined;
  date?: string | undefined;
  tax_relief?: string | undefined;
}

export interface EquityTables {
  share_classes: ShareClass[];
  stakeholders: Stakeholder[];
  equity_events: EquityEvent[];
  compliance_items: ComplianceItem[];
}

export const STAKEHOLDER_KINDS: { value: StakeholderKind; label: string }[] = [
  { value: "person", label: "Person" },
  { value: "entity", label: "Company or fund" },
  { value: "university", label: "University" },
  { value: "option_pool", label: "Option pool" },
  { value: "trust", label: "Trust" },
];

export const EVENT_LABELS: Record<EquityKind, string> = {
  allotment: "Allotment",
  transfer: "Transfer",
  buyback: "Buyback",
  cancellation: "Cancellation",
  reversal: "Reversal",
};

export const TAX_RELIEF_LABELS: Record<TaxRelief, string> = {
  seis: "SEIS",
  eis: "EIS",
  pending: "SEIS/EIS pending",
  none: "No relief",
};

interface Delta {
  stakeholder_id: string;
  share_class_id: string;
  effective_date: string;
  delta: number;
}

/**
 * Each event's effect on holdings: + to the receiver, - from the giver; a reversal negates the
 * event it reverses. Recorded events only, plus any drafts named.
 */
export function equityDeltas(
  events: EquityEvent[],
  companyId: string,
  drafts: Iterable<string> = [],
): Delta[] {
  const include = new Set(drafts);
  const byId = new Map(events.map((e) => [e.id, e]));
  const out: Delta[] = [];
  for (const e of events) {
    if (e.company_id !== companyId || (e.status !== "recorded" && !include.has(e.id))) continue;
    const base =
      e.kind === "reversal" ? (byId.get(e.reverses_event_id ?? "")?.kind ?? null) : e.kind;
    if (!base || base === "reversal") continue;
    const sign = e.kind === "reversal" ? -1 : 1;
    if ((base === "allotment" || base === "transfer") && e.to_stakeholder_id)
      out.push({
        stakeholder_id: e.to_stakeholder_id,
        share_class_id: e.share_class_id,
        effective_date: e.effective_date,
        delta: sign * e.quantity,
      });
    if (base !== "allotment" && e.from_stakeholder_id)
      out.push({
        stakeholder_id: e.from_stakeholder_id,
        share_class_id: e.share_class_id,
        effective_date: e.effective_date,
        delta: -sign * e.quantity,
      });
  }
  return out;
}

export interface Holding {
  stakeholder_id: string;
  share_class_id: string;
  shares: number;
}

/** Each holder's shares of each class at the end of a day (YYYY-MM-DD). */
export function holdingsAsAt(
  events: EquityEvent[],
  companyId: string,
  date: string,
  drafts: Iterable<string> = [],
): Holding[] {
  const sums = new Map<string, Holding>();
  for (const d of equityDeltas(events, companyId, drafts)) {
    if (d.effective_date > date) continue;
    const key = `${d.stakeholder_id}|${d.share_class_id}`;
    const h = sums.get(key) ?? {
      stakeholder_id: d.stakeholder_id,
      share_class_id: d.share_class_id,
      shares: 0,
    };
    h.shares += d.delta;
    sums.set(key, h);
  }
  return [...sums.values()].filter((h) => h.shares !== 0).sort((a, b) => b.shares - a.shares);
}

/** The first day anyone would hold fewer than zero shares of a class, or null. */
export function firstNegative(
  events: EquityEvent[],
  companyId: string,
  drafts: Iterable<string> = [],
): (Holding & { date: string }) | null {
  const deltas = equityDeltas(events, companyId, drafts).sort((a, b) =>
    a.effective_date.localeCompare(b.effective_date),
  );
  const running = new Map<string, Holding>();
  // End-of-day totals: apply a whole day before checking it.
  const days = [...new Set(deltas.map((d) => d.effective_date))];
  for (const day of days) {
    const touched = new Set<string>();
    for (const d of deltas) {
      if (d.effective_date !== day) continue;
      const key = `${d.stakeholder_id}|${d.share_class_id}`;
      const h = running.get(key) ?? {
        stakeholder_id: d.stakeholder_id,
        share_class_id: d.share_class_id,
        shares: 0,
      };
      h.shares += d.delta;
      running.set(key, h);
      touched.add(key);
    }
    for (const key of [...touched].sort()) {
      const h = running.get(key);
      if (h && h.shares < 0) return { ...h, date: day };
    }
  }
  return null;
}

export interface CapTableLine {
  stakeholder: Stakeholder;
  /** Shares by class id. */
  byClass: Record<string, number>;
  total: number;
  /** Of all shares in issue, 0–100. */
  pct: number;
}

export interface CapTableSummary {
  lines: CapTableLine[];
  classes: ShareClass[];
  /** Shares in issue by class id. */
  classTotals: Record<string, number>;
  total: number;
  foundersPct: number;
}

/** The cap table as at a date, one line per holder, largest first. */
export function capTableAsAt(t: EquityTables, companyId: string, date: string): CapTableSummary {
  const holdings = holdingsAsAt(t.equity_events, companyId, date);
  const classes = t.share_classes
    .filter((c) => c.company_id === companyId)
    .sort((a, b) => b.seniority - a.seniority || a.name.localeCompare(b.name));
  const holders = new Map(t.stakeholders.map((s) => [s.id, s]));
  const lines = new Map<string, CapTableLine>();
  const classTotals: Record<string, number> = {};
  let total = 0;
  for (const h of holdings) {
    const s = holders.get(h.stakeholder_id);
    if (!s) continue;
    const line = lines.get(s.id) ?? { stakeholder: s, byClass: {}, total: 0, pct: 0 };
    line.byClass[h.share_class_id] = (line.byClass[h.share_class_id] ?? 0) + h.shares;
    line.total += h.shares;
    lines.set(s.id, line);
    classTotals[h.share_class_id] = (classTotals[h.share_class_id] ?? 0) + h.shares;
    total += h.shares;
  }
  const sorted = [...lines.values()]
    .map((l) => ({ ...l, pct: total ? (l.total / total) * 100 : 0 }))
    .sort((a, b) => b.total - a.total || a.stakeholder.name.localeCompare(b.stakeholder.name));
  const foundersPct = sorted.filter((l) => l.stakeholder.is_founder).reduce((s, l) => s + l.pct, 0);
  return { lines: sorted, classes, classTotals, total, foundersPct };
}

/** A date one calendar month later, clamped to the month's end (as Postgres does). */
export function addOneMonth(date: string): string {
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

export function sh01Title(date: string) {
  return `File SH01 (return of allotment) for shares allotted on ${fmtDate(date)}`;
}

/** A plain-English line for an event, e.g. "Allotment: 50,000 Ordinary to Fiona Lamb". */
export function describeEvent(
  e: EquityEvent,
  t: Pick<EquityTables, "share_classes" | "stakeholders" | "equity_events">,
): string {
  const name = (id: string | null) => t.stakeholders.find((s) => s.id === id)?.name ?? "someone";
  const cls = t.share_classes.find((c) => c.id === e.share_class_id)?.name ?? "";
  const qty = `${fmtShares(e.quantity)} ${cls}`.trim();
  if (e.kind === "reversal") {
    const o = t.equity_events.find((x) => x.id === e.reverses_event_id);
    return o ? `Reverses: ${describeEvent(o, t)}` : "Reversal";
  }
  switch (e.kind) {
    case "allotment":
      return `${qty} allotted to ${name(e.to_stakeholder_id)}`;
    case "transfer":
      return `${qty} from ${name(e.from_stakeholder_id)} to ${name(e.to_stakeholder_id)}`;
    case "buyback":
      return `${qty} bought back from ${name(e.from_stakeholder_id)}`;
    case "cancellation":
      return `${qty} of ${name(e.from_stakeholder_id)}'s cancelled`;
  }
}

export function fmtShares(n: number) {
  return n.toLocaleString("en-GB");
}

export function fmtPct(n: number) {
  return `${n.toFixed(n > 0 && n < 1 ? 2 : 1)}%`;
}

/** Pence per share as pounds, e.g. 0.01 → "£0.0001", 120 → "£1.20". */
export function fmtPricePence(p: number | null) {
  if (p === null) return "—";
  const pounds = p / 100;
  const decimals =
    pounds >= 0.01 ? 2 : Math.min(8, Math.max(2, -Math.floor(Math.log10(pounds)) + 1));
  return `£${pounds.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: decimals })}`;
}

/** Money raised by recorded allotments, in pence. */
export function raisedPence(events: EquityEvent[], companyId: string): number {
  const reversed = new Set(
    events.filter((e) => e.kind === "reversal").map((e) => e.reverses_event_id),
  );
  return events
    .filter(
      (e) =>
        e.company_id === companyId &&
        e.kind === "allotment" &&
        e.status === "recorded" &&
        !reversed.has(e.id),
    )
    .reduce((s, e) => s + e.quantity * (e.price_per_share_pence ?? 0), 0);
}

// CSV ---------------------------------------------------------------------------------------

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const HEADER_ALIASES: Record<string, keyof CapTableRow> = {
  holder: "holder",
  name: "holder",
  shareholder: "holder",
  "stakeholder name": "holder",
  email: "email",
  kind: "kind",
  type: "kind",
  class: "class",
  "share class": "class",
  shares: "shares",
  quantity: "shares",
  "number of shares": "shares",
  "price per share": "price_pence",
  "price per share (£)": "price_pence",
  price: "price_pence",
  date: "date",
  "issue date": "date",
  "tax relief": "tax_relief",
  relief: "tax_relief",
};

/** dd/mm/yyyy or yyyy-mm-dd → yyyy-mm-dd, or null. */
function isoDate(s: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (!m) return null;
  const [, d = "", mo = "", y = ""] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

/**
 * Parses a spreadsheet of holdings. Needs a holder and a number of shares on each row; prices
 * are in pounds per share and become pence. Errors name the spreadsheet row.
 */
export function parseCapTableCsv(text: string): { rows: CapTableRow[]; errors: string[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return { rows: [], errors: ["The file is empty"] };
  const header = splitCsvLine(lines[0] ?? "").map((h) => HEADER_ALIASES[h.toLowerCase()]);
  if (!header.includes("holder") || !header.includes("shares"))
    return { rows: [], errors: ["The first row needs a Holder column and a Shares column"] };
  const rows: CapTableRow[] = [];
  const errors: string[] = [];
  lines.slice(1).forEach((line, i) => {
    const cells = splitCsvLine(line);
    const get = (k: keyof CapTableRow) => {
      const idx = header.indexOf(k);
      return idx >= 0 ? (cells[idx] ?? "") : "";
    };
    const n = i + 2;
    const holder = get("holder");
    const shares = Number(get("shares").replace(/,/g, ""));
    if (!holder) return void errors.push(`Row ${n}: the holder's name is missing`);
    if (!Number.isInteger(shares) || shares <= 0)
      return void errors.push(`Row ${n}: shares must be a whole number above 0`);
    const priceText = get("price_pence").replace(/[£,]/g, "");
    const price = priceText ? Number(priceText) : null;
    if (price !== null && !(price >= 0))
      return void errors.push(`Row ${n}: the price isn't a number`);
    const dateText = get("date");
    const date = dateText ? isoDate(dateText) : undefined;
    if (dateText && !date) return void errors.push(`Row ${n}: use dates like 14/10/2026`);
    rows.push({
      holder,
      email: get("email") || undefined,
      kind: get("kind").toLowerCase().replace(/ /g, "_") || undefined,
      class: get("class") || undefined,
      shares,
      // Pounds per share → pence, keeping sub-penny nominal prices.
      price_pence: price === null ? null : Math.round(price * 100 * 1e6) / 1e6,
      date: date ?? undefined,
      tax_relief: get("tax_relief").toLowerCase() || undefined,
    });
  });
  if (rows.length > 500) errors.push("Import at most 500 rows at a time");
  return { rows, errors };
}

function csvCell(v: string | number) {
  const s = String(v);
  // Guard against spreadsheet formula injection, as the ownership export does.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** The cap table as a spreadsheet: one row per holder and class. */
export function capTableCsv(summary: CapTableSummary): string {
  const rows: (string | number)[][] = [
    ["Holder", "Email", "Kind", "Founder", "Share class", "Shares", "% of issued"],
  ];
  for (const l of summary.lines)
    for (const c of summary.classes) {
      const n = l.byClass[c.id];
      if (!n) continue;
      rows.push([
        l.stakeholder.name,
        l.stakeholder.email,
        l.stakeholder.kind,
        l.stakeholder.is_founder ? "Yes" : "",
        c.name,
        n,
        summary.total ? ((n / summary.total) * 100).toFixed(4) : "0",
      ]);
    }
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}

/**
 * Every recorded event in a layout most cap table tools import (Carta, Vestd): one row per
 * issue or movement, prices in pounds.
 */
export function ledgerCsv(t: EquityTables, companyId: string): string {
  const name = (id: string | null) => t.stakeholders.find((s) => s.id === id)?.name ?? "";
  const email = (id: string | null) => t.stakeholders.find((s) => s.id === id)?.email ?? "";
  const cls = (id: string) => t.share_classes.find((c) => c.id === id)?.name ?? "";
  const rows: (string | number)[][] = [
    [
      "Date",
      "Event",
      "Share class",
      "From",
      "To",
      "To email",
      "Quantity",
      "Price per share (£)",
      "Tax relief",
      "Note",
    ],
  ];
  for (const e of t.equity_events
    .filter((x) => x.company_id === companyId && x.status === "recorded")
    .sort((a, b) => a.effective_date.localeCompare(b.effective_date))) {
    rows.push([
      e.effective_date,
      EVENT_LABELS[e.kind],
      cls(e.share_class_id),
      name(e.from_stakeholder_id),
      name(e.to_stakeholder_id),
      email(e.to_stakeholder_id),
      e.quantity,
      e.price_per_share_pence === null ? "" : String(e.price_per_share_pence / 100),
      TAX_RELIEF_LABELS[e.tax_relief],
      e.note,
    ]);
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}

// The demo store's rules (the same as the database's RPCs) ------------------------------------

type Ctx = { now: Date; uid: (p: string) => string };
type Result = { db: EquityTables } | { error: string };

const today = (ctx: Ctx) => ctx.now.toISOString().slice(0, 10);
const nameTaken = (t: EquityTables, cid: string, name: string, except?: string) =>
  t.stakeholders.some(
    (s) =>
      s.company_id === cid && s.name.toLowerCase() === name.trim().toLowerCase() && s.id !== except,
  );

export function demoCreateShareClass(
  t: EquityTables,
  companyId: string,
  c: NewShareClass,
  ctx: Ctx,
): Result & { id?: string } {
  const name = c.name.trim();
  if (!name || name.length > 60) return { error: "Give the class a name (up to 60 characters)" };
  if (
    t.share_classes.some(
      (x) => x.company_id === companyId && x.name.toLowerCase() === name.toLowerCase(),
    )
  )
    return { error: `There is already a ${name} class` };
  const row: ShareClass = {
    ...c,
    name,
    id: ctx.uid("sc"),
    company_id: companyId,
    created_at: ctx.now.toISOString(),
  };
  return { db: { ...t, share_classes: [...t.share_classes, row] }, id: row.id };
}

export function demoSaveStakeholder(
  t: EquityTables,
  companyId: string,
  s: StakeholderInput,
  ctx: Ctx,
): Result & { id?: string } {
  const name = s.name.trim();
  if (!name || name.length > 120) return { error: "Give the stakeholder a name" };
  const email = s.email.trim().toLowerCase();
  if (email && !/^.+@.+$/.test(email)) return { error: "That email address doesn't look right" };
  if (nameTaken(t, companyId, name, s.id)) return { error: `${name} is already on the cap table` };
  if (s.id) {
    if (!t.stakeholders.some((x) => x.id === s.id && x.company_id === companyId))
      return { error: "Stakeholder not found" };
    return {
      db: {
        ...t,
        stakeholders: t.stakeholders.map((x) =>
          x.id === s.id
            ? {
                ...x,
                kind: s.kind,
                name,
                email,
                is_founder: s.is_founder,
                is_employee: s.is_employee,
              }
            : x,
        ),
      },
      id: s.id,
    };
  }
  const row: Stakeholder = {
    id: ctx.uid("sh"),
    company_id: companyId,
    kind: s.kind,
    name,
    email,
    is_founder: s.is_founder,
    is_employee: s.is_employee,
    created_at: ctx.now.toISOString(),
  };
  return { db: { ...t, stakeholders: [...t.stakeholders, row] }, id: row.id };
}

/** The same checks as add_equity_draft. */
export function draftError(
  t: EquityTables,
  companyId: string,
  e: NewEquityEvent,
  todayIso: string,
): string | null {
  if (!["allotment", "transfer", "buyback", "cancellation"].includes(e.kind))
    return "Choose an allotment, transfer, buyback or cancellation";
  if (!e.effective_date || e.effective_date > todayIso) return "The date can't be in the future";
  if (!Number.isInteger(e.quantity) || e.quantity <= 0)
    return "The number of shares must be more than 0";
  if (!t.share_classes.some((c) => c.id === e.share_class_id && c.company_id === companyId))
    return "Choose one of this company's share classes";
  const mine = (id: string | null) =>
    id === null || t.stakeholders.some((s) => s.id === id && s.company_id === companyId);
  if (!mine(e.from_stakeholder_id) || !mine(e.to_stakeholder_id))
    return "Choose stakeholders from this company's cap table";
  const { from_stakeholder_id: from, to_stakeholder_id: to } = e;
  if (
    (e.kind === "allotment" && (!to || from)) ||
    (e.kind === "transfer" && (!to || !from || to === from)) ||
    ((e.kind === "buyback" || e.kind === "cancellation") && (!from || to))
  )
    return "An allotment needs a receiver; a transfer needs two different holders; a buyback or cancellation needs the holder";
  if ((e.tax_relief === "seis" || e.tax_relief === "eis") && e.kind !== "allotment")
    return "Only newly allotted shares can qualify for SEIS or EIS";
  if (e.price_per_share_pence !== null && !(e.price_per_share_pence >= 0))
    return "The price can't be negative";
  return null;
}

export function demoAddDraft(
  t: EquityTables,
  companyId: string,
  e: NewEquityEvent,
  ctx: Ctx,
): Result & { id?: string } {
  const err = draftError(t, companyId, e, today(ctx));
  if (err) return { error: err };
  const row: EquityEvent = {
    ...e,
    on_incorporation: e.kind === "allotment" && e.on_incorporation,
    note: e.note.slice(0, 1000),
    id: ctx.uid("eq"),
    company_id: companyId,
    reverses_event_id: null,
    status: "draft",
    compliance_item_id: null,
    option_grant_id: null,
    instrument_id: null,
    recorded_at: null,
    created_at: ctx.now.toISOString(),
  };
  return { db: { ...t, equity_events: [...t.equity_events, row] }, id: row.id };
}

export function demoDeleteDraft(t: EquityTables, id: string): Result {
  const e = t.equity_events.find((x) => x.id === id);
  if (!e) return { error: "Event not found" };
  if (e.status !== "draft")
    return { error: "A recorded equity event can't be changed. Reverse it instead." };
  return { db: { ...t, equity_events: t.equity_events.filter((x) => x.id !== id) } };
}

function negativeError(t: EquityTables, n: Holding & { date: string }) {
  const holder = t.stakeholders.find((s) => s.id === n.stakeholder_id)?.name ?? "Someone";
  const cls = t.share_classes.find((c) => c.id === n.share_class_id)?.name ?? "";
  return `${holder} would hold ${n.shares} ${cls} shares on ${fmtDate(n.date)}. Record the shares they receive first, or fix the quantity.`;
}

export function demoRecordEvents(
  t: EquityTables,
  companyId: string,
  ids: string[],
  ctx: Ctx,
): Result & { count?: number } {
  const unique = [...new Set(ids)];
  if (!unique.length) return { error: "Choose the events to record" };
  const drafts = t.equity_events.filter(
    (e) => unique.includes(e.id) && e.company_id === companyId && e.status === "draft",
  );
  if (drafts.length !== unique.length)
    return { error: "Only this company's drafts can be recorded" };
  const neg = firstNegative(t.equity_events, companyId, unique);
  if (neg) return { error: negativeError(t, neg) };
  let compliance = t.compliance_items;
  const itemFor = new Map<string, string>();
  for (const d of new Set(
    drafts
      .filter((e) => e.kind === "allotment" && !e.on_incorporation)
      .map((e) => e.effective_date),
  )) {
    const title = sh01Title(d);
    const existing = compliance.find((c) => c.company_id === companyId && c.title === title);
    if (existing) {
      itemFor.set(d, existing.id);
      continue;
    }
    const due = addOneMonth(d);
    const item: ComplianceItem = {
      id: ctx.uid("ci"),
      company_id: companyId,
      title,
      category: "Companies House",
      due_date: due,
      status: due < today(ctx) ? "overdue" : "upcoming",
      statutory: true,
    };
    compliance = [...compliance, item];
    itemFor.set(d, item.id);
  }
  const at = ctx.now.toISOString();
  return {
    db: {
      ...t,
      compliance_items: compliance,
      equity_events: t.equity_events.map((e) =>
        unique.includes(e.id)
          ? {
              ...e,
              status: "recorded" as const,
              recorded_at: at,
              compliance_item_id:
                e.kind === "allotment" && !e.on_incorporation
                  ? (itemFor.get(e.effective_date) ?? null)
                  : null,
            }
          : e,
      ),
    },
    count: unique.length,
  };
}

export function demoReverseEvent(t: EquityTables, id: string, reason: string, ctx: Ctx): Result {
  const e = t.equity_events.find((x) => x.id === id);
  if (!e) return { error: "Event not found" };
  if (e.status !== "recorded" || e.kind === "reversal")
    return { error: "Only a recorded event can be reversed" };
  if (t.equity_events.some((x) => x.reverses_event_id === id))
    return { error: "This event is already reversed" };
  if (!reason.trim()) return { error: "Say why it's being reversed" };
  const at = ctx.now.toISOString();
  const rev: EquityEvent = {
    ...e,
    id: ctx.uid("eq"),
    kind: "reversal",
    tax_relief: "none",
    on_incorporation: false,
    note: reason.trim().slice(0, 1000),
    reverses_event_id: e.id,
    status: "recorded",
    compliance_item_id: null,
    option_grant_id: null,
    instrument_id: null,
    recorded_at: at,
    created_at: at,
  };
  const next = { ...t, equity_events: [...t.equity_events, rev] };
  const neg = firstNegative(next.equity_events, e.company_id);
  if (neg) return { error: negativeError(t, neg) };
  return { db: next };
}

/** The same as import_cap_table: classes and holders by name, allotments as drafts. */
export function demoImport(
  t: EquityTables,
  companyId: string,
  rows: CapTableRow[],
  ctx: Ctx,
): Result & { count?: number } {
  if (!rows.length) return { error: "The file has no rows" };
  if (rows.length > 500) return { error: "Import at most 500 rows at a time" };
  let db = t;
  for (const [i, r] of rows.entries()) {
    const n = i + 1;
    const holder = r.holder.trim();
    if (!holder) return { error: `Row ${n}: the holder's name is missing` };
    if (!Number.isInteger(r.shares) || r.shares <= 0)
      return { error: `Row ${n}: shares must be a whole number above 0` };
    const clsName = r.class?.trim() || "Ordinary";
    let cls = db.share_classes.find(
      (c) => c.company_id === companyId && c.name.toLowerCase() === clsName.toLowerCase(),
    );
    if (!cls) {
      const made = demoCreateShareClass(
        db,
        companyId,
        {
          name: clsName,
          nominal_value_pence: 0.01,
          votes_per_share: 1,
          liquidation_pref_multiple: 0,
          participating: false,
          seniority: 0,
        },
        ctx,
      );
      if ("error" in made) return { error: `Row ${n}: ${made.error}` };
      db = made.db;
      cls = db.share_classes.find((c) => c.id === made.id)!;
    }
    let sh = db.stakeholders.find(
      (s) => s.company_id === companyId && s.name.toLowerCase() === holder.toLowerCase(),
    );
    if (!sh) {
      const kind = STAKEHOLDER_KINDS.some((k) => k.value === r.kind)
        ? (r.kind as StakeholderKind)
        : "person";
      const made = demoSaveStakeholder(
        db,
        companyId,
        { kind, name: holder, email: r.email ?? "", is_founder: false, is_employee: false },
        ctx,
      );
      if ("error" in made) return { error: `Row ${n}: ${made.error}` };
      db = made.db;
      sh = db.stakeholders.find((s) => s.id === made.id)!;
    }
    const relief: TaxRelief = ["seis", "eis", "pending"].includes(r.tax_relief ?? "")
      ? (r.tax_relief as TaxRelief)
      : "none";
    const added = demoAddDraft(
      db,
      companyId,
      {
        kind: "allotment",
        effective_date: r.date ?? today(ctx),
        share_class_id: cls.id,
        from_stakeholder_id: null,
        to_stakeholder_id: sh.id,
        quantity: r.shares,
        price_per_share_pence: r.price_pence ?? null,
        tax_relief: relief,
        note: "Imported",
        on_incorporation: false,
      },
      ctx,
    );
    if ("error" in added) return { error: `Row ${n}: ${added.error}` };
    db = added.db;
  }
  return { db, count: rows.length };
}

/** The demo's StudyBuddy cap table, matching supabase/seed.sql. */
export function demoEquity(now: Date): Omit<EquityTables, "compliance_items"> & {
  compliance_items: ComplianceItem[];
} {
  const day = (n: number) => new Date(now.getTime() - n * 86400000).toISOString().slice(0, 10);
  const at = (n: number) => new Date(now.getTime() - n * 86400000).toISOString();
  const c = "c1";
  const cls: ShareClass = {
    id: "sc_sb_ord",
    company_id: c,
    name: "Ordinary",
    nominal_value_pence: 0.01,
    votes_per_share: 1,
    liquidation_pref_multiple: 0,
    participating: false,
    seniority: 0,
    created_at: at(29),
  };
  const holder = (
    id: string,
    name: string,
    email: string,
    kind: StakeholderKind,
    founder = false,
  ): Stakeholder => ({
    id,
    company_id: c,
    kind,
    name,
    email,
    is_founder: founder,
    is_employee: false,
    created_at: at(29),
  });
  const sh01: ComplianceItem = {
    id: "ci_sb_sh01",
    company_id: c,
    title: sh01Title(day(7)),
    category: "Companies House",
    due_date: addOneMonth(day(7)),
    status: "upcoming",
    statutory: true,
  };
  const ev = (
    id: string,
    ago: number,
    to: string,
    qty: number,
    price: number,
    extra: Partial<EquityEvent>,
  ): EquityEvent => ({
    id,
    company_id: c,
    kind: "allotment",
    effective_date: day(ago),
    share_class_id: cls.id,
    from_stakeholder_id: null,
    to_stakeholder_id: to,
    quantity: qty,
    price_per_share_pence: price,
    tax_relief: "none",
    on_incorporation: false,
    note: "",
    reverses_event_id: null,
    status: "recorded",
    compliance_item_id: null,
    option_grant_id: null,
    instrument_id: null,
    recorded_at: at(ago),
    created_at: at(ago),
    ...extra,
  });
  return {
    share_classes: [cls],
    stakeholders: [
      holder("sh_sb_aisha", "Aisha Grant", "aisha.grant@example.com", "person", true),
      holder("sh_sb_ewan", "Ewan Doig", "ewan.doig@example.com", "person", true),
      holder("sh_sb_fiona", "Fiona Lamb", "fiona.lamb@example.com", "person"),
      holder("sh_sb_tay", "Tay Angels Syndicate", "", "entity"),
    ],
    equity_events: [
      ev("eq_sb_1", 29, "sh_sb_aisha", 800000, 0.01, {
        on_incorporation: true,
        note: "Subscriber shares",
      }),
      ev("eq_sb_2", 29, "sh_sb_ewan", 200000, 0.01, {
        on_incorporation: true,
        note: "Subscriber shares",
      }),
      ev("eq_sb_3", 7, "sh_sb_fiona", 50000, 100, {
        tax_relief: "seis",
        compliance_item_id: sh01.id,
        note: "Pre-seed angel, SEIS",
      }),
      ev("eq_sb_4", 1, "sh_sb_tay", 25000, 100, {
        tax_relief: "pending",
        status: "draft",
        recorded_at: null,
        note: "Syndicate follow-on, waiting on EIS advance assurance",
      }),
    ],
    compliance_items: [sh01],
  };
}
