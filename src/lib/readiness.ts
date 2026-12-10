// Investor readiness (Phase 29): SEIS/EIS limits, the readiness checks (the same list as the
// database's equity_readiness), board minutes drafted from an allotment, and Ada's report.
// Pure; tested in src/test/readiness.test.ts. Used by the app and the agent service's mock runtime.
import type { ComplianceItem } from "./types";
import type { CompanyDocument } from "./workspace";
import {
  equityDeltas,
  fmtPricePence,
  fmtShares,
  type EquityEvent,
  type EquityTables,
} from "./equity";
import type { Instrument, OptionGrant, OptionScheme } from "./equityModel";
import { fmtDate } from "./format";

export interface ReliefLimit {
  key: string;
  label: string;
  value: number;
  unit: "gbp" | "count" | "years";
  source: string;
  verified_on: string | null;
}

export interface TaxRelief {
  company_id: string;
  advance_assurance: "not_started" | "applied" | "received" | "refused";
  scheme: "seis" | "eis" | "both";
  reference: string;
  applied_on: string | null;
  decided_on: string | null;
  trade_started_on: string | null;
  knowledge_intensive: boolean;
}

/** The same rows as the relief_limits table, for the demo. */
export const RELIEF_LIMITS: ReliefLimit[] = [
  {
    key: "seis_company_limit",
    label: "SEIS a company can raise in total",
    value: 250000,
    unit: "gbp",
    source: "GOV.UK SEIS guidance (limit since 6 Apr 2023)",
    verified_on: null,
  },
  {
    key: "seis_gross_assets",
    label: "SEIS: gross assets before the shares are issued, at most",
    value: 350000,
    unit: "gbp",
    source: "GOV.UK SEIS guidance",
    verified_on: null,
  },
  {
    key: "seis_employees",
    label: "SEIS: fewer full-time-equivalent employees than",
    value: 25,
    unit: "count",
    source: "GOV.UK SEIS guidance",
    verified_on: null,
  },
  {
    key: "seis_trade_age",
    label: "SEIS: years since the trade started, at most",
    value: 3,
    unit: "years",
    source: "GOV.UK SEIS guidance",
    verified_on: null,
  },
  {
    key: "eis_annual_limit",
    label: "EIS a company can raise in 12 months",
    value: 10000000,
    unit: "gbp",
    source: "GOV.UK, Budget 2025 measures in force 6 Apr 2026",
    verified_on: "2026-12-10",
  },
  {
    key: "eis_annual_limit_kic",
    label: "EIS in 12 months, knowledge-intensive companies",
    value: 20000000,
    unit: "gbp",
    source: "GOV.UK, Budget 2025 measures in force 6 Apr 2026",
    verified_on: "2026-12-10",
  },
  {
    key: "eis_lifetime_limit",
    label: "EIS and other risk finance a company can raise in its lifetime",
    value: 24000000,
    unit: "gbp",
    source: "GOV.UK, Budget 2025 measures in force 6 Apr 2026",
    verified_on: "2026-12-10",
  },
  {
    key: "eis_lifetime_limit_kic",
    label: "Lifetime risk finance, knowledge-intensive companies",
    value: 40000000,
    unit: "gbp",
    source: "GOV.UK, Budget 2025 measures in force 6 Apr 2026",
    verified_on: "2026-12-10",
  },
  {
    key: "eis_gross_assets_before",
    label: "EIS: gross assets before the shares are issued, at most",
    value: 30000000,
    unit: "gbp",
    source: "GOV.UK, Budget 2025 measures in force 6 Apr 2026",
    verified_on: "2026-12-10",
  },
  {
    key: "eis_gross_assets_after",
    label: "EIS: gross assets after the shares are issued, at most",
    value: 35000000,
    unit: "gbp",
    source: "GOV.UK, Budget 2025 measures in force 6 Apr 2026",
    verified_on: "2026-12-10",
  },
  {
    key: "emi_company_options",
    label: "EMI: value of unexercised options a company may have",
    value: 6000000,
    unit: "gbp",
    source: "GOV.UK, Budget 2025 measures in force 6 Apr 2026",
    verified_on: "2026-12-10",
  },
  {
    key: "emi_gross_assets",
    label: "EMI: gross assets at grant, at most",
    value: 120000000,
    unit: "gbp",
    source: "GOV.UK, Budget 2025 measures in force 6 Apr 2026",
    verified_on: "2026-12-10",
  },
  {
    key: "emi_employees",
    label: "EMI: fewer full-time-equivalent employees than",
    value: 500,
    unit: "count",
    source: "GOV.UK, Budget 2025 measures in force 6 Apr 2026",
    verified_on: "2026-12-10",
  },
  {
    key: "emi_employee_options",
    label: "EMI: value of options one employee may hold",
    value: 250000,
    unit: "gbp",
    source: "GOV.UK EMI guidance",
    verified_on: null,
  },
];

export const limitOf = (limits: ReliefLimit[], key: string) =>
  limits.find((l) => l.key === key)?.value ?? RELIEF_LIMITS.find((l) => l.key === key)?.value ?? 0;

export const minutesTitle = (date: string) => `Board minutes: allotment on ${fmtDate(date)}`;

export interface ReadinessCheck {
  key: string;
  ok: boolean;
  title: string;
  detail: string;
}

export interface ReadinessInput extends EquityTables {
  option_schemes: OptionScheme[];
  option_grants: OptionGrant[];
  instruments: Instrument[];
  documents: Pick<CompanyDocument, "company_id" | "title">[];
  company_tax_relief: TaxRelief[];
  relief_limits: ReliefLimit[];
}

const pounds = (n: number) => Math.round(n).toLocaleString("en-GB");

function liveAllotments(events: EquityEvent[], cid: string) {
  const reversed = new Set(events.map((e) => e.reverses_event_id).filter(Boolean));
  return events.filter(
    (e) =>
      e.company_id === cid &&
      e.kind === "allotment" &&
      e.status === "recorded" &&
      !reversed.has(e.id),
  );
}

const raisedGbp = (es: EquityEvent[]) =>
  es.reduce((s, e) => s + e.quantity * (e.price_per_share_pence ?? 0), 0) / 100;

/** The readiness checks, in the same order and words as the database's equity_readiness. */
export function readinessChecks(t: ReadinessInput, cid: string, today: string): ReadinessCheck[] {
  const live = liveAllotments(t.equity_events, cid);
  const checks: ReadinessCheck[] = [];
  const titles = new Set(t.documents.filter((d) => d.company_id === cid).map((d) => d.title));
  const missingMinutes = [
    ...new Set(
      live
        .filter((a) => !a.on_incorporation && !titles.has(minutesTitle(a.effective_date)))
        .map((a) => a.effective_date),
    ),
  ]
    .sort()
    .map(fmtDate);
  checks.push({
    key: "board_minutes",
    ok: !missingMinutes.length,
    title: "Board minutes for every allotment",
    detail: missingMinutes.length
      ? `Missing for ${missingMinutes.join(", ")}. Draft them from Raise, Readiness.`
      : "Every allotment has its minutes.",
  });
  const sh01 = t.compliance_items.filter(
    (c) =>
      c.company_id === cid &&
      c.title.startsWith("File SH01") &&
      c.status !== "done" &&
      c.due_date < today,
  ).length;
  checks.push({
    key: "sh01_filed",
    ok: sh01 === 0,
    title: "Returns of allotment (SH01) filed",
    detail:
      sh01 === 0
        ? "None overdue."
        : `${sh01} overdue on Stay legal. Companies House can fine late filers.`,
  });
  const seis = raisedGbp(live.filter((e) => e.tax_relief === "seis"));
  const seisLimit = limitOf(t.relief_limits, "seis_company_limit");
  checks.push({
    key: "seis_limit",
    ok: seis <= seisLimit,
    title: "SEIS within the company limit",
    detail: `£${pounds(seis)} of £${pounds(seisLimit)} raised under SEIS.`,
  });
  const seisDates = live.filter((e) => e.tax_relief === "seis").map((e) => e.effective_date);
  const badOrder = live.filter(
    (e) => e.tax_relief === "eis" && seisDates.some((d) => d >= e.effective_date),
  ).length;
  checks.push({
    key: "seis_before_eis",
    ok: badOrder === 0,
    title: "SEIS shares issued before EIS shares",
    detail:
      badOrder === 0
        ? "The order is right."
        : "Some EIS shares were issued on or before a SEIS issue, which can cost the SEIS relief. Check with your adviser.",
  });
  const relief = t.company_tax_relief.find((r) => r.company_id === cid);
  const reversed = new Set(t.equity_events.map((e) => e.reverses_event_id).filter(Boolean));
  const wanted = t.equity_events.some(
    (e) =>
      e.company_id === cid &&
      e.kind === "allotment" &&
      e.tax_relief !== "none" &&
      !reversed.has(e.id),
  );
  const aa = relief?.advance_assurance ?? "not_started";
  checks.push({
    key: "advance_assurance",
    ok: !wanted || aa === "received",
    title: "SEIS/EIS advance assurance",
    detail: !wanted
      ? "No SEIS or EIS shares planned."
      : aa === "received"
        ? "Received from HMRC."
        : aa === "applied"
          ? "Applied; waiting for HMRC. Investors usually want it before they commit."
          : aa === "refused"
            ? "HMRC refused it. Talk to your adviser before promising relief."
            : "Investors expect it before they commit. Apply to HMRC before the round.",
  });
  const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
  const eis = raisedGbp(live.filter((e) => e.tax_relief === "eis" && e.effective_date > yearAgo));
  checks.push({
    key: "eis_annual",
    ok:
      eis <=
      limitOf(
        t.relief_limits,
        relief?.knowledge_intensive ? "eis_annual_limit_kic" : "eis_annual_limit",
      ),
    title: "EIS within the 12-month limit",
    detail: `£${pounds(eis)} raised under EIS in the last 12 months.`,
  });
  const emiSchemes = new Set(t.option_schemes.filter((s) => s.kind === "emi").map((s) => s.id));
  const unnotified = t.option_grants.filter(
    (g) => g.company_id === cid && emiSchemes.has(g.scheme_id) && !g.hmrc_notified_on,
  ).length;
  checks.push({
    key: "emi_notified",
    ok: unnotified === 0,
    title: "EMI grants notified to HMRC",
    detail:
      unnotified === 0
        ? "All notified."
        : `${unnotified} not marked as notified. Late notification loses EMI tax treatment.`,
  });
  const convertedIds = new Set(
    t.equity_events
      .filter((e) => e.instrument_id && !reversed.has(e.id))
      .map((e) => e.instrument_id),
  );
  const pastLongstop = t.instruments.filter(
    (i) =>
      i.company_id === cid &&
      i.status === "outstanding" &&
      i.longstop_date !== null &&
      i.longstop_date < today &&
      !convertedIds.has(i.id),
  ).length;
  checks.push({
    key: "longstops",
    ok: pastLongstop === 0,
    title: "No convertible past its longstop",
    detail:
      pastLongstop === 0
        ? "None past their longstop."
        : `${pastLongstop} past the longstop date: check what the agreement says happens now.`,
  });
  const held = new Map<string, number>();
  for (const d of equityDeltas(t.equity_events, cid))
    held.set(d.stakeholder_id, (held.get(d.stakeholder_id) ?? 0) + d.delta);
  const noEmail = t.stakeholders
    .filter(
      (s) =>
        s.company_id === cid && !s.email && s.kind !== "option_pool" && (held.get(s.id) ?? 0) > 0,
    )
    .map((s) => s.name)
    .sort();
  checks.push({
    key: "holder_emails",
    ok: !noEmail.length,
    title: "Email addresses for every shareholder",
    detail: noEmail.length
      ? `Missing for ${noEmail.join(", ")}. You need them for notices and investor updates.`
      : "Everyone has one.",
  });
  return checks;
}

/**
 * Board minutes approving an allotment, from the day's recorded allotments. A starting draft
 * with the usual resolutions (authority to allot, pre-emption) for the company's lawyers to
 * check: the wording is a placeholder until the legal partner supplies it (TODO-LEGAL).
 */
export function boardMinutes(
  company: { name: string },
  date: string,
  allotments: EquityEvent[],
  t: Pick<EquityTables, "share_classes" | "stakeholders">,
  directors: string[],
): string {
  const name = (id: string | null) =>
    t.stakeholders.find((s) => s.id === id)?.name ?? "the subscriber";
  const cls = (id: string) => t.share_classes.find((c) => c.id === id)?.name ?? "";
  const nominal = (id: string) =>
    t.share_classes.find((c) => c.id === id)?.nominal_value_pence ?? 0;
  const lines = allotments.map(
    (a) =>
      `- ${fmtShares(a.quantity)} ${cls(a.share_class_id)} shares of ${fmtPricePence(nominal(a.share_class_id))} each to ${name(a.to_stakeholder_id)}` +
      (a.price_per_share_pence !== null
        ? ` at ${fmtPricePence(a.price_per_share_pence)} a share (£${pounds((a.quantity * a.price_per_share_pence) / 100)} in total)`
        : "") +
      (a.tax_relief === "seis" || a.tax_relief === "eis"
        ? `, intended to qualify for ${a.tax_relief.toUpperCase()}`
        : ""),
  );
  return [
    `# ${company.name}`,
    `## Minutes of a meeting of the board of directors held on ${fmtDate(date)}`,
    "",
    `Present: ${directors.length ? directors.join(", ") : "[directors]"}`,
    "",
    "> Draft for your lawyers to check. Wording to be supplied by the legal partner (TODO-LEGAL).",
    "",
    "1. **Quorum.** The chair noted that a quorum was present and that each director had declared any interest in the business of the meeting.",
    "2. **Authority to allot.** The board noted the directors' authority to allot shares under the articles and section 550 or 551 of the Companies Act 2006, and that any pre-emption rights had been complied with or disapplied by special resolution.",
    "3. **Subscriptions.** The board received the subscription letters and confirmed receipt of the subscription money in cleared funds.",
    "4. **Allotment.** It was resolved to allot, credited as fully paid:",
    ...lines,
    "5. **Registers and filing.** The secretary (or a director) was instructed to enter the allottees in the register of members, issue share certificates, and file form SH01 at Companies House within one month.",
    ...(allotments.some((a) => a.tax_relief === "seis" || a.tax_relief === "eis")
      ? [
          "6. **Tax relief.** The board noted that the shares are intended to qualify for SEIS or EIS relief and that the compliance statement will be sent to HMRC when the conditions are met.",
        ]
      : []),
    "",
    "Signed (chair): ____________________",
  ].join("\n");
}

/** Ada's report: what passes, what needs doing first, and the cap table in a line. */
export function readinessReport(
  company: string,
  checks: ReadinessCheck[],
  facts: { issued: number; holders: number; raised_gbp: number; seis_gbp: number; eis_gbp: number },
  today: string,
): string {
  const failing = checks.filter((c) => !c.ok);
  const passing = checks.filter((c) => c.ok);
  return [
    `# Investor readiness: ${company}`,
    `Checked ${fmtDate(today)}. ${passing.length} of ${checks.length} checks pass.`,
    "",
    `Cap table: ${fmtShares(facts.issued)} shares in issue across ${facts.holders} holders; £${pounds(facts.raised_gbp)} raised in equity (£${pounds(facts.seis_gbp)} under SEIS, £${pounds(facts.eis_gbp)} under EIS).`,
    "",
    ...(failing.length
      ? ["## Do these first", ...failing.map((c) => `- **${c.title}.** ${c.detail}`), ""]
      : ["Nothing outstanding: you're ready for diligence on these points.", ""]),
    ...(passing.length
      ? ["## Already in order", ...passing.map((c) => `- ${c.title}. ${c.detail}`), ""]
      : []),
    "This is a checklist, not legal or tax advice.",
  ].join("\n");
}

/** Board minutes for a company's recorded allotments on a date, or null if there are none. */
export function minutesFor(
  db: Pick<EquityTables, "equity_events" | "share_classes" | "stakeholders"> & {
    companies: { id: string; name: string }[];
    company_members: { company_id: string; user_id: string; role: string }[];
    profiles: { id: string; full_name: string }[];
  },
  cid: string,
  date: string,
): { title: string; content: string } | null {
  const allotments = liveAllotments(db.equity_events, cid).filter(
    (e) => e.effective_date === date && !e.on_incorporation,
  );
  if (!allotments.length) return null;
  const directors = db.company_members
    .filter((m) => m.company_id === cid && m.role === "founder")
    .map((m) => db.profiles.find((p) => p.id === m.user_id)?.full_name)
    .filter((n): n is string => !!n);
  const company = db.companies.find((c) => c.id === cid) ?? { name: "The company" };
  return {
    title: minutesTitle(date),
    content: boardMinutes(company, date, allotments, db, directors),
  };
}
