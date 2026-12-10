// Spinout mode and institutions (Phase 30): types, the university's stake summary, the
// institution portfolio, published equity benchmarks, and the demo store's copies of the
// database rules in supabase/migrations/20261214100000_spinouts.sql. Pure; tested in
// src/test/spinouts.test.ts.
import {
  equityDeltas,
  type EquityEvent,
  type EquityTables,
  type ShareClass,
  type Stakeholder,
} from "./equity";

export interface Institution {
  id: string;
  name: string;
  kind: "university" | "incubator" | "funder";
  tto_email: string;
}

export interface InstitutionMember {
  institution_id: string;
  user_id: string;
  role: "tto" | "programme_lead" | "viewer";
}

export type SpinoutSector = "software" | "life_sciences" | "deep_tech" | "social" | "other";

export interface SpinoutTerms {
  company_id: string;
  institution_id: string;
  university_stakeholder_id: string | null;
  sector: SpinoutSector;
  ip_arrangement: "assignment" | "licence" | "none" | "pending";
  ip_document_title: string;
  equity_pct_agreed: number | null;
  anti_dilution_until_pence: number | null;
  royalty_pct: number | null;
  consent_matters: string[];
  tto_contact: string;
  status: "draft" | "agreed";
}

export interface SpinoutConsent {
  id: string;
  company_id: string;
  institution_id: string;
  matter: string;
  detail: string;
  status: "pending" | "given" | "refused" | "withdrawn";
  requested_by: string | null;
  decided_by: string | null;
  decided_at: string | null;
  note: string;
  created_at: string;
}

export interface InstitutionSharing {
  company_id: string;
  institution_id: string;
  share_raised: boolean;
}

export interface SpinoutSummary {
  issued: number;
  university_shares: number;
  university_pct: number | null;
  founders_pct: number | null;
  others_pct: number | null;
  equity_pct_agreed: number | null;
  raised_gbp: number;
  anti_dilution_active: boolean;
}

export interface PortfolioRow {
  company_id: string;
  name: string;
  stage: string;
  entry_path: string;
  cohort: string | null;
  spinout: boolean;
  team_size: number;
  raised_gbp: number | null;
  pending_consents: number;
  last_activity: string | null;
}

export const SECTOR_LABELS: Record<SpinoutSector, string> = {
  software: "Software",
  life_sciences: "Life sciences",
  deep_tech: "Deep tech and hardware",
  social: "Social venture",
  other: "Other",
};

/** Matters spinout agreements commonly reserve for the university's consent. */
export const COMMON_CONSENT_MATTERS = [
  "New share classes",
  "Selling or licensing the IP",
  "Changing the business",
  "Issuing shares outside the option pool",
  "Winding up the company",
];

/**
 * Published guidance on a university's founding stake, for context only. Software: TenU's USIT
 * for Software guide (May 2024) recommends 5–10%. Others: many UK universities now publish
 * policies of about 10–25% with no anti-dilution, following the USIT guide (2023) and the
 * Independent Review of University Spin-out Companies (2023); e.g. Oxford 20%, Southampton 10%.
 */
export const BENCHMARKS: Record<SpinoutSector, { low: number; high: number; source: string }> = {
  software: { low: 5, high: 10, source: "USIT for Software guide (TenU, 2024)" },
  life_sciences: { low: 10, high: 25, source: "USIT guide (TenU, 2023) and university policies" },
  deep_tech: { low: 10, high: 25, source: "USIT guide (TenU, 2023) and university policies" },
  social: { low: 0, high: 10, source: "University policies for student and social ventures" },
  other: { low: 10, high: 25, source: "USIT guide (TenU, 2023) and university policies" },
};

export interface SpinoutTables extends EquityTables {
  institutions: Institution[];
  institution_members: InstitutionMember[];
  spinout_terms: SpinoutTerms[];
  spinout_consents: SpinoutConsent[];
  institution_sharing: InstitutionSharing[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function liveRaisedGbp(events: EquityEvent[], cid: string) {
  const reversed = new Set(events.map((e) => e.reverses_event_id).filter(Boolean));
  return (
    events
      .filter(
        (e) =>
          e.company_id === cid &&
          e.kind === "allotment" &&
          e.status === "recorded" &&
          !reversed.has(e.id),
      )
      .reduce((s, e) => s + e.quantity * (e.price_per_share_pence ?? 0), 0) / 100
  );
}

/** The same figures as spinout_cap_summary. */
export function spinoutSummary(
  t: SpinoutTables,
  cid: string,
  today: string,
): SpinoutSummary | null {
  const terms = t.spinout_terms.find((s) => s.company_id === cid);
  if (!terms) return null;
  const held = new Map<string, number>();
  for (const d of equityDeltas(t.equity_events, cid))
    if (d.effective_date <= today)
      held.set(d.stakeholder_id, (held.get(d.stakeholder_id) ?? 0) + d.delta);
  const issued = [...held.values()].reduce((s, n) => s + n, 0);
  const holder = (id: string) => t.stakeholders.find((s) => s.id === id);
  const uni = terms.university_stakeholder_id
    ? (held.get(terms.university_stakeholder_id) ?? 0)
    : 0;
  let founders = 0;
  let others = 0;
  for (const [id, n] of held) {
    if (id === terms.university_stakeholder_id) continue;
    if (holder(id)?.is_founder) founders += n;
    else others += n;
  }
  const pct = (n: number) => (issued ? round2((100 * n) / issued) : null);
  const raised = liveRaisedGbp(t.equity_events, cid);
  return {
    issued,
    university_shares: uni,
    university_pct: pct(uni),
    founders_pct: pct(founders),
    others_pct: pct(others),
    equity_pct_agreed: terms.equity_pct_agreed,
    raised_gbp: raised,
    anti_dilution_active:
      terms.anti_dilution_until_pence !== null && raised * 100 < terms.anti_dilution_until_pence,
  };
}

/** Companies an institution looks after: its cohorts' companies and its spinouts. */
export function institutionCompanies(
  t: Pick<SpinoutTables, "spinout_terms"> & {
    cohorts: { id: string; institution_id?: string | null | undefined }[];
    cohort_companies: { cohort_id: string; company_id: string }[];
  },
  institutionId: string,
): Set<string> {
  const cohorts = new Set(
    t.cohorts.filter((c) => c.institution_id === institutionId).map((c) => c.id),
  );
  return new Set([
    ...t.cohort_companies.filter((cc) => cohorts.has(cc.cohort_id)).map((cc) => cc.company_id),
    ...t.spinout_terms.filter((s) => s.institution_id === institutionId).map((s) => s.company_id),
  ]);
}

/** The same rows as institution_portfolio. */
export function portfolio(
  t: SpinoutTables & {
    companies: { id: string; name: string; stage: string; entry_path?: string | undefined }[];
    cohorts: { id: string; name: string; institution_id?: string | null | undefined }[];
    cohort_companies: { cohort_id: string; company_id: string }[];
    company_members: { company_id: string; role: string }[];
    activity_events: { company_id: string; created_at: string }[];
  },
  institutionId: string,
): PortfolioRow[] {
  const ids = institutionCompanies(t, institutionId);
  return t.companies
    .filter((c) => ids.has(c.id))
    .map((c) => {
      const cohort = t.cohort_companies
        .filter((cc) => cc.company_id === c.id)
        .map((cc) =>
          t.cohorts.find((h) => h.id === cc.cohort_id && h.institution_id === institutionId),
        )
        .find(Boolean);
      const shared = t.institution_sharing.some(
        (x) => x.company_id === c.id && x.institution_id === institutionId && x.share_raised,
      );
      const last = t.activity_events
        .filter((a) => a.company_id === c.id)
        .map((a) => a.created_at)
        .sort()
        .at(-1);
      return {
        company_id: c.id,
        name: c.name,
        stage: c.stage,
        entry_path: c.entry_path ?? "start_up",
        cohort: cohort?.name ?? null,
        spinout: t.spinout_terms.some(
          (s) => s.company_id === c.id && s.institution_id === institutionId,
        ),
        team_size: t.company_members.filter(
          (m) => m.company_id === c.id && (m.role === "founder" || m.role === "teammate"),
        ).length,
        raised_gbp: shared ? liveRaisedGbp(t.equity_events, c.id) : null,
        pending_consents: t.spinout_consents.filter(
          (k) =>
            k.company_id === c.id && k.institution_id === institutionId && k.status === "pending",
        ).length,
        last_activity: last ?? null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

// The demo store's rules -------------------------------------------------------------------

type Ctx = { now: Date; uid: (p: string) => string };
type Result = { db: SpinoutTables } | { error: string };
export type TermsInput = Omit<SpinoutTerms, "company_id">;

export function demoSaveTerms(t: SpinoutTables, cid: string, s: TermsInput): Result {
  if (!t.institutions.some((i) => i.id === s.institution_id))
    return { error: "Choose the university" };
  if (
    s.university_stakeholder_id &&
    !t.stakeholders.some(
      (h) =>
        h.id === s.university_stakeholder_id && h.company_id === cid && h.kind === "university",
    )
  )
    return { error: "Choose the university from your cap table's holders (kind: university)" };
  const row: SpinoutTerms = {
    ...s,
    company_id: cid,
    ip_document_title: s.ip_document_title.trim().slice(0, 200),
    consent_matters: s.consent_matters.map((m) => m.trim().slice(0, 120)).filter(Boolean),
    tto_contact: s.tto_contact.trim().slice(0, 200),
  };
  const sharing = t.institution_sharing.some(
    (x) => x.company_id === cid && x.institution_id === s.institution_id,
  )
    ? t.institution_sharing
    : [
        ...t.institution_sharing,
        { company_id: cid, institution_id: s.institution_id, share_raised: false },
      ];
  return {
    db: {
      ...t,
      spinout_terms: [...t.spinout_terms.filter((x) => x.company_id !== cid), row],
      institution_sharing: sharing,
    },
  };
}

export function demoRequestConsent(
  t: SpinoutTables,
  cid: string,
  matter: string,
  detail: string,
  userId: string,
  ctx: Ctx,
): Result {
  const terms = t.spinout_terms.find((s) => s.company_id === cid);
  if (!terms) return { error: "Record your spinout terms first" };
  if (!matter.trim()) return { error: "Say what you need consent for" };
  const row: SpinoutConsent = {
    id: ctx.uid("sc"),
    company_id: cid,
    institution_id: terms.institution_id,
    matter: matter.trim().slice(0, 120),
    detail: detail.trim().slice(0, 2000),
    status: "pending",
    requested_by: userId,
    decided_by: null,
    decided_at: null,
    note: "",
    created_at: ctx.now.toISOString(),
  };
  return { db: { ...t, spinout_consents: [row, ...t.spinout_consents] } };
}

export function demoDecideConsent(
  t: SpinoutTables & { company_members: { company_id: string; user_id: string; role: string }[] },
  id: string,
  decision: "given" | "refused" | "withdrawn",
  note: string,
  userId: string,
  ctx: Ctx,
): Result {
  const c = t.spinout_consents.find((x) => x.id === id);
  if (!c) return { error: "Request not found" };
  if (c.status !== "pending") return { error: "This request has already been decided" };
  if (decision === "withdrawn") {
    if (
      !t.company_members.some(
        (m) => m.company_id === c.company_id && m.user_id === userId && m.role === "founder",
      )
    )
      return { error: "Only a founder can withdraw a request" };
  } else if (
    !t.institution_members.some(
      (m) => m.institution_id === c.institution_id && m.user_id === userId && m.role === "tto",
    )
  )
    return { error: "Only the university's technology transfer office can decide" };
  return {
    db: {
      ...t,
      spinout_consents: t.spinout_consents.map((x) =>
        x.id === id
          ? {
              ...x,
              status: decision,
              decided_by: userId,
              decided_at: ctx.now.toISOString(),
              note: note.trim().slice(0, 1000),
            }
          : x,
      ),
    },
  };
}

export function demoSetSharing(
  t: Parameters<typeof institutionCompanies>[0] & SpinoutTables,
  cid: string,
  institutionId: string,
  share: boolean,
): Result {
  if (!institutionCompanies(t, institutionId).has(cid))
    return { error: "This company isn't with that institution" };
  return {
    db: {
      ...t,
      institution_sharing: [
        ...t.institution_sharing.filter(
          (x) => !(x.company_id === cid && x.institution_id === institutionId),
        ),
        { company_id: cid, institution_id: institutionId, share_raised: share },
      ],
    },
  };
}

/** The demo's Taybridge University and Kelpie Energy spinout, matching supabase/seed.sql. */
export function demoSpinouts(
  now: Date,
): Pick<
  SpinoutTables,
  | "institutions"
  | "institution_members"
  | "spinout_terms"
  | "spinout_consents"
  | "institution_sharing"
> & { share_classes: ShareClass[]; stakeholders: Stakeholder[]; equity_events: EquityEvent[] } {
  const day = (n: number) => new Date(now.getTime() - n * 86400000).toISOString().slice(0, 10);
  const at = (n: number) => new Date(now.getTime() - n * 86400000).toISOString();
  const c = "c2";
  const uni = "inst_taybridge";
  const holder = (
    id: string,
    name: string,
    email: string,
    kind: Stakeholder["kind"],
    founder: boolean,
  ): Stakeholder => ({
    id,
    company_id: c,
    kind,
    name,
    email,
    is_founder: founder,
    is_employee: false,
    created_at: at(13),
  });
  const allot = (id: string, to: string, qty: number, note: string): EquityEvent => ({
    id,
    company_id: c,
    kind: "allotment",
    effective_date: day(13),
    share_class_id: "sc_ke_ord",
    from_stakeholder_id: null,
    to_stakeholder_id: to,
    quantity: qty,
    price_per_share_pence: 0.01,
    tax_relief: "none",
    on_incorporation: true,
    note,
    reverses_event_id: null,
    status: "recorded",
    compliance_item_id: null,
    option_grant_id: null,
    instrument_id: null,
    recorded_at: at(13),
    created_at: at(13),
  });
  return {
    institutions: [
      {
        id: uni,
        name: "Taybridge University",
        kind: "university",
        tto_email: "tto@taybridge.example.ac.uk",
      },
    ],
    institution_members: [{ institution_id: uni, user_id: "u2", role: "tto" }],
    share_classes: [
      {
        id: "sc_ke_ord",
        company_id: c,
        name: "Ordinary",
        nominal_value_pence: 0.01,
        votes_per_share: 1,
        liquidation_pref_multiple: 0,
        participating: false,
        seniority: 0,
        created_at: at(13),
      },
    ],
    stakeholders: [
      holder("sh_ke_callum", "Callum Reid", "callum.reid@example.com", "person", true),
      holder("sh_ke_aisha", "Aisha Grant", "aisha.grant@example.com", "person", true),
      holder(
        "sh_ke_uni",
        "Taybridge University",
        "tto@taybridge.example.ac.uk",
        "university",
        false,
      ),
    ],
    equity_events: [
      allot("eq_ke_1", "sh_ke_callum", 600000, "Subscriber shares"),
      allot("eq_ke_2", "sh_ke_aisha", 300000, "Subscriber shares"),
      allot("eq_ke_3", "sh_ke_uni", 100000, "University founding stake"),
    ],
    spinout_terms: [
      {
        company_id: c,
        institution_id: uni,
        university_stakeholder_id: "sh_ke_uni",
        sector: "deep_tech",
        ip_arrangement: "licence",
        ip_document_title: "Exclusive licence: tenement heating control (TU-2025-031)",
        equity_pct_agreed: 10,
        anti_dilution_until_pence: null,
        royalty_pct: null,
        consent_matters: [
          "New share classes",
          "Selling or licensing the IP",
          "Changing the business",
        ],
        tto_contact: "Dr Morag Fraser",
        status: "agreed",
      },
    ],
    spinout_consents: [
      {
        id: "sc_ke_1",
        company_id: c,
        institution_id: uni,
        matter: "Sub-licence to a housing association pilot",
        detail: "A 6-month, non-exclusive pilot licence to Tay Homes for 40 flats.",
        status: "pending",
        requested_by: "u1",
        decided_by: null,
        decided_at: null,
        note: "",
        created_at: at(2),
      },
    ],
    institution_sharing: [{ company_id: c, institution_id: uni, share_raised: true }],
  };
}
