// co-fndr links (Phase 31): founder vesting, the co-founder agreement drafted from the cap table,
// and requests founders send to the co-fndr network through Network Connect. The network is a
// separate app that works without founderOS; these links are optional and founder-controlled
// (D125). Mirrors supabase/migrations/20261215100000_network_links.sql. Pure; tested in
// src/test/network.test.ts.
import { equityDeltas, fmtShares, type EquityTables, type Stakeholder } from "./equity";
import { monthsBetween } from "./equityModel";
import { fmtDate } from "./format";

export interface FounderVesting {
  id: string;
  company_id: string;
  stakeholder_id: string;
  shares: number;
  vesting_start: string;
  cliff_months: number;
  total_months: number;
  leaver_terms: "good_bad" | "time_based" | "none";
  note: string;
}

export type NetworkField =
  "company_name" | "company_description" | "request_text" | "contact_email" | "stage";

export interface NetworkConnection {
  company_id: string;
  connected: boolean;
  fields: NetworkField[];
  connected_at: string | null;
  disconnected_at: string | null;
}

export type RequestKind = "cofounder" | "role" | "student_project" | "expert_help";
export type Pillar =
  | "legal_ip"
  | "finance_funding"
  | "project_management"
  | "hr_operations"
  | "commercialisation_design";

export interface NetworkRequest {
  id: string;
  company_id: string;
  kind: RequestKind;
  title: string;
  description: string;
  skills: string[];
  commitment: string;
  pay: "paid" | "unpaid" | "equity" | "credit_only";
  academic_credit: boolean;
  pillar: Pillar | null;
  closes_on: string | null;
  status: "draft" | "submitted" | "live" | "matched" | "closed" | "rejected" | "withdrawn";
  external_ref: string | null;
  submitted_at: string | null;
  created_at: string;
}

export type RequestInput = Pick<
  NetworkRequest,
  | "kind"
  | "title"
  | "description"
  | "skills"
  | "commitment"
  | "pay"
  | "academic_credit"
  | "pillar"
  | "closes_on"
> & { id?: string };

export const REQUEST_KINDS: Record<RequestKind, { label: string; hint: string }> = {
  cofounder: { label: "Co-founder", hint: "Find a co-founder across the member universities." },
  role: { label: "Role", hint: "An early hire or internship on the roles board." },
  student_project: {
    label: "Student project",
    hint: "Scoped work for students, brokered by co-fndr, which can count towards academic credit.",
  },
  expert_help: {
    label: "Expert help",
    hint: "Time from the expert register, matched by the network.",
  },
};

export const PILLARS: Record<Pillar, string> = {
  legal_ip: "Legal and IP",
  finance_funding: "Finance and funding",
  project_management: "Project management",
  hr_operations: "HR and operations",
  commercialisation_design: "Commercialisation and design",
};

export const NETWORK_FIELDS: { value: NetworkField; label: string; required?: boolean }[] = [
  { value: "request_text", label: "The request's title and description", required: true },
  { value: "company_name", label: "Company name" },
  { value: "company_description", label: "One-line company description" },
  { value: "stage", label: "Stage (idea, evidence, build, launch, grow)" },
  { value: "contact_email", label: "The email of whoever drafted the request" },
];

/** The same check as private.network_text_problem: nothing may advertise an investment. */
export function networkTextProblem(text: string): string | null {
  return /(invest in|investment opportunit|funding round open|round is open|equity available|buy shares|seis\/eis relief available|guaranteed return)/i.test(
    text,
  )
    ? "Network posts can't advertise investment. Remove anything about investing or a funding round; the network arranges introductions to funders at events."
    : null;
}

/** Founder shares vested by a date (monthly after the cliff). Unvested shares are what a bad leaver may lose. */
export function founderVestedAsAt(v: FounderVesting, date: string): number {
  if (date < v.vesting_start) return 0;
  const m = monthsBetween(v.vesting_start, date);
  if (m < v.cliff_months) return 0;
  return Math.min(v.shares, Math.floor((v.shares * Math.min(m, v.total_months)) / v.total_months));
}

export const LEAVER_LABELS: Record<FounderVesting["leaver_terms"], string> = {
  good_bad: "Good and bad leaver",
  time_based: "Time-based only",
  none: "No leaver terms",
};

/**
 * A co-founder agreement, drafted from the cap table and founder vesting. A starting point for
 * the founders and their lawyers: the wording is a placeholder until the legal partner supplies
 * it (TODO-LEGAL).
 */
export function founderAgreement(
  company: { name: string },
  founders: { holder: Stakeholder; shares: number; vesting: FounderVesting | null }[],
  total: number,
  today: string,
): string {
  const pct = (n: number) => (total ? `${((n / total) * 100).toFixed(1)}%` : "—");
  return [
    `# ${company.name}: co-founder agreement`,
    `Draft prepared ${fmtDate(today)}.`,
    "",
    "> Draft for the founders and their lawyers. Wording to be supplied by the legal partner (TODO-LEGAL). Each founder should take independent advice before signing.",
    "",
    "## 1. The founders and their shares",
    ...founders.map(
      (f) =>
        `- **${f.holder.name}**${f.holder.email ? ` (${f.holder.email})` : ""}: ${fmtShares(f.shares)} shares, ${pct(f.shares)} of the shares in issue.`,
    ),
    "",
    "## 2. Vesting",
    ...founders.map((f) =>
      f.vesting
        ? `- ${f.holder.name}: ${fmtShares(f.vesting.shares)} shares vest over ${f.vesting.total_months} months from ${fmtDate(f.vesting.vesting_start)}, with a ${f.vesting.cliff_months}-month cliff. Leaver terms: ${LEAVER_LABELS[f.vesting.leaver_terms].toLowerCase()}.`
        : `- ${f.holder.name}: no vesting recorded. Agree it before you build.`,
    ),
    "",
    "## 3. Intellectual property",
    "Each founder assigns to the company all intellectual property they create for the business, before and after this agreement, and will sign anything needed to confirm it. University IP is dealt with in the spinout licence or assignment, not here.",
    "",
    "## 4. Roles and time",
    "[What each founder is responsible for, and how much time each commits.]",
    "",
    "## 5. Decisions",
    "[Which decisions need all founders' agreement (for example new share issues, borrowing, hiring a senior person, selling the company), and how deadlocks are resolved.]",
    "",
    "## 6. Leaving",
    "A founder who leaves offers their unvested shares back to the company at nominal value; a good leaver keeps their vested shares, a bad leaver may be asked to sell them at the lower of market value and what they paid. [Define good and bad leavers.]",
    "",
    "## 7. Confidentiality and competition",
    "[Confidentiality, and any restriction on working on a competing business while a founder and for a period after leaving.]",
    "",
    "Signed by each founder: ____________________",
  ].join("\n");
}

/** The agreement for a company's founders on the cap table, or null if there are none. */
export function founderAgreementFor(
  db: EquityTables & {
    companies: { id: string; name: string }[];
    founder_vesting: FounderVesting[];
  },
  cid: string,
  today: string,
): { title: string; content: string } | null {
  const held = new Map<string, number>();
  for (const d of equityDeltas(db.equity_events, cid))
    held.set(d.stakeholder_id, (held.get(d.stakeholder_id) ?? 0) + d.delta);
  const total = [...held.values()].reduce((s, n) => s + n, 0);
  const founders = db.stakeholders
    .filter((s) => s.company_id === cid && s.is_founder)
    .map((holder) => ({
      holder,
      shares: held.get(holder.id) ?? 0,
      vesting: db.founder_vesting.find((v) => v.stakeholder_id === holder.id) ?? null,
    }));
  if (!founders.length) return null;
  const company = db.companies.find((c) => c.id === cid) ?? { name: "The company" };
  return {
    title: "Co-founder agreement",
    content: founderAgreement(company, founders, total, today),
  };
}

// The demo store's rules ------------------------------------------------------------------

type Ctx = { now: Date; uid: (p: string) => string };
export interface NetworkTables extends EquityTables {
  founder_vesting: FounderVesting[];
  network_connections: NetworkConnection[];
  network_requests: NetworkRequest[];
}
type Result<X = object> = ({ db: NetworkTables } & X) | { error: string };

export function demoSaveVesting(
  t: NetworkTables,
  cid: string,
  v: Omit<FounderVesting, "id" | "company_id">,
  ctx: Ctx,
): Result {
  if (
    !t.stakeholders.some((s) => s.id === v.stakeholder_id && s.company_id === cid && s.is_founder)
  )
    return { error: "Choose one of the company's founders" };
  const held = equityDeltas(t.equity_events, cid)
    .filter((d) => d.stakeholder_id === v.stakeholder_id)
    .reduce((s, d) => s + d.delta, 0);
  if (!(v.shares > 0) || v.shares > held)
    return { error: `Vest at most the ${held} shares they hold (recorded)` };
  if (v.cliff_months > v.total_months)
    return { error: "The cliff can't be longer than the vesting period" };
  const existing = t.founder_vesting.find((x) => x.stakeholder_id === v.stakeholder_id);
  const row: FounderVesting = {
    ...v,
    id: existing?.id ?? ctx.uid("fv"),
    company_id: cid,
    note: v.note.slice(0, 1000),
  };
  return {
    db: {
      ...t,
      founder_vesting: [
        ...t.founder_vesting.filter((x) => x.stakeholder_id !== v.stakeholder_id),
        row,
      ],
    },
  };
}

export function demoSaveRequest(
  t: NetworkTables,
  cid: string,
  r: RequestInput,
  ctx: Ctx,
): Result<{ id: string }> {
  const problem = networkTextProblem(`${r.title} ${r.description}`);
  if (problem) return { error: problem };
  if (!r.title.trim()) return { error: "Give the request a title" };
  const clean = {
    kind: r.kind,
    title: r.title.trim().slice(0, 120),
    description: r.description.trim().slice(0, 2000),
    skills: r.skills.map((s) => s.trim().slice(0, 60)).filter(Boolean),
    commitment: r.commitment.trim().slice(0, 120),
    pay: r.pay,
    academic_credit: r.academic_credit,
    pillar: r.kind === "expert_help" ? r.pillar : null,
    closes_on: r.closes_on,
  };
  if (r.id) {
    const cur = t.network_requests.find((x) => x.id === r.id && x.company_id === cid);
    if (!cur || cur.status !== "draft") return { error: "Only drafts can be changed" };
    return {
      db: {
        ...t,
        network_requests: t.network_requests.map((x) => (x.id === r.id ? { ...x, ...clean } : x)),
      },
      id: r.id,
    };
  }
  const row: NetworkRequest = {
    ...clean,
    id: ctx.uid("nr"),
    company_id: cid,
    status: "draft",
    external_ref: null,
    submitted_at: null,
    created_at: ctx.now.toISOString(),
  };
  return { db: { ...t, network_requests: [row, ...t.network_requests] }, id: row.id };
}

export function demoConnect(
  t: NetworkTables,
  cid: string,
  fields: NetworkField[],
  ctx: Ctx,
): Result {
  if (!fields.includes("request_text"))
    return { error: "Requests need their text shared to appear on the network" };
  const row: NetworkConnection = {
    company_id: cid,
    connected: true,
    fields,
    connected_at: ctx.now.toISOString(),
    disconnected_at: null,
  };
  return {
    db: {
      ...t,
      network_connections: [...t.network_connections.filter((c) => c.company_id !== cid), row],
    },
  };
}

export function demoDisconnect(
  t: NetworkTables,
  cid: string,
  ctx: Ctx,
): Result<{ withdrawn: number }> {
  let n = 0;
  const requests = t.network_requests.map((r) => {
    if (r.company_id === cid && ["submitted", "live", "matched"].includes(r.status)) {
      n++;
      return { ...r, status: "withdrawn" as const };
    }
    return r;
  });
  return {
    db: {
      ...t,
      network_requests: requests,
      network_connections: t.network_connections.map((c) =>
        c.company_id === cid
          ? { ...c, connected: false, disconnected_at: ctx.now.toISOString() }
          : c,
      ),
    },
    withdrawn: n,
  };
}

/**
 * Sends a draft. The demo has no network to talk to, so it's shown as live straight away; the
 * live store queues it for the sync, which reports back the network's own status.
 */
export function demoSubmit(t: NetworkTables, id: string, ctx: Ctx): Result {
  const r = t.network_requests.find((x) => x.id === id);
  if (!r) return { error: "Request not found" };
  if (!t.network_connections.some((c) => c.company_id === r.company_id && c.connected))
    return { error: "Connect to co-fndr first, and choose what to share" };
  if (r.status !== "draft") return { error: "This request has already been sent" };
  return {
    db: {
      ...t,
      network_requests: t.network_requests.map((x) =>
        x.id === id
          ? {
              ...x,
              status: "live" as const,
              submitted_at: ctx.now.toISOString(),
              external_ref: `demo-${x.id}`,
            }
          : x,
      ),
    },
  };
}

export function demoCloseRequest(t: NetworkTables, id: string): Result {
  return {
    db: {
      ...t,
      network_requests: t.network_requests.map((x) =>
        x.id === id && ["submitted", "live", "matched"].includes(x.status)
          ? { ...x, status: "closed" as const }
          : x,
      ),
    },
  };
}

export function demoDeleteRequest(t: NetworkTables, id: string): Result {
  const r = t.network_requests.find((x) => x.id === id);
  if (!r) return { error: "Request not found" };
  if (r.status !== "draft")
    return { error: "Only drafts can be deleted; close a sent request instead" };
  return { db: { ...t, network_requests: t.network_requests.filter((x) => x.id !== id) } };
}

/** StudyBuddy's founder vesting and two draft requests, matching supabase/seed.sql. */
export function demoNetwork(
  now: Date,
): Pick<NetworkTables, "founder_vesting" | "network_connections" | "network_requests"> {
  const day = (n: number) => new Date(now.getTime() - n * 86400000).toISOString().slice(0, 10);
  const at = (n: number) => new Date(now.getTime() - n * 86400000).toISOString();
  const req = (
    id: string,
    r: Omit<
      NetworkRequest,
      "id" | "company_id" | "status" | "external_ref" | "submitted_at" | "created_at"
    >,
  ): NetworkRequest => ({
    ...r,
    id,
    company_id: "c1",
    status: "draft",
    external_ref: null,
    submitted_at: null,
    created_at: at(1),
  });
  return {
    founder_vesting: [
      {
        id: "fv_sb_aisha",
        company_id: "c1",
        stakeholder_id: "sh_sb_aisha",
        shares: 800000,
        vesting_start: day(29),
        cliff_months: 12,
        total_months: 48,
        leaver_terms: "good_bad",
        note: "",
      },
      {
        id: "fv_sb_ewan",
        company_id: "c1",
        stakeholder_id: "sh_sb_ewan",
        shares: 200000,
        vesting_start: day(29),
        cliff_months: 12,
        total_months: 48,
        leaver_terms: "good_bad",
        note: "",
      },
    ],
    network_connections: [],
    network_requests: [
      req("nr_sb_1", {
        kind: "student_project",
        title: "Question-bank audit for Higher Biology",
        description:
          "Check 300 practice questions against the SQA course specification and flag gaps. Suits a Life Sciences or Education student.",
        skills: ["Biology", "Attention to detail"],
        commitment: "6 weeks, about 5 hours a week",
        pay: "credit_only",
        academic_credit: true,
        pillar: null,
        closes_on: null,
      }),
      req("nr_sb_2", {
        kind: "expert_help",
        title: "Data protection for an app used by under-18s",
        description:
          "An hour with someone who knows UK GDPR and the Children's Code, before we open to schools.",
        skills: ["UK GDPR", "Children's Code"],
        commitment: "One session",
        pay: "unpaid",
        academic_credit: false,
        pillar: "legal_ip",
        closes_on: null,
      }),
    ],
  };
}
