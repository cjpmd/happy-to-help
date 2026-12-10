import { STUDIO_ALLOWANCE } from "./credits";
import * as seed from "./seed";
import { demoJobTypes, type DB } from "./storeContext";
import { demoLinkData } from "./demoLinks";
import { demoInboxItems } from "./demoInbox";
import { demoFeedback, harbourHeard } from "./demoListening";
import { DEMO_BOT_TEMPLATES } from "./demoBots";
import { attributeRuns, seedAgents } from "./crew";
import { demoEquity } from "./equity";
import { demoEquityModel } from "./equityModel";
import { RELIEF_LIMITS } from "./readiness";
import { demoSpinouts } from "./spinouts";
import { demoNetwork } from "./network";
import { ACTION_TYPES, CREW_CATALOGUE, STARTER_CREW } from "./crewCatalogue";
import { defaultPolicies, defaultSettings, defaultVoice } from "./voicePolicy";
import { businessDefaults, isLayout, workspaceSeed, type LayoutItem } from "./workspace";

/** The demo store's starting data, from src/lib/seed.ts. */
export function demoDb(): DB {
  // Every company starts with Sol and the Starter crew, as in the database (Phase 20).
  const crew = seed.companies.map((c) =>
    seedAgents(c.id, STARTER_CREW, CREW_CATALOGUE, ACTION_TYPES),
  );
  const agents = crew.flatMap((x) => x.agents);
  const equity = demoEquity(seed.NOW);
  const model = demoEquityModel(seed.NOW);
  const spin = demoSpinouts(seed.NOW);
  const net = demoNetwork(seed.NOW);
  return {
    ...withHarbour(workspaceSeed(seed.companies, seed.tasks)),
    profiles: seed.profiles,
    companies: seed.companies.map((c) => ({
      ...c,
      sector: c.id === "c1" ? ("education" as const) : ("general" as const),
      channels: businessDefaults(c.customer_type),
    })),
    approvals: seed.approvals,
    agent_runs: attributeRuns(seed.agent_runs, agents),
    activity_events: seed.activity_events,
    // Each paid plan's studio allowance for the month (Phase S1, D126).
    credit_ledger: [
      ...seed.credit_ledger,
      ...seed.companies.map((c) => ({
        id: `studio_${c.id}`,
        company_id: c.id,
        entry_type: "grant" as const,
        amount: STUDIO_ALLOWANCE[c.plan],
        run_id: null,
        note: `${c.plan[0]!.toUpperCase()}${c.plan.slice(1)} plan — studio allowance`,
        created_at: "2026-10-01T00:00:00Z",
        bucket: "studio" as const,
        expires_at: "2026-11-01T00:00:00Z",
      })),
    ],
    chat_messages: seed.chat_messages,
    stage_gates: seed.stage_gates,
    investors: seed.investors,
    gate_comments: seed.gate_comments,
    company_members: seed.company_members,
    evidence_items: seed.evidence_items,
    social_posts: seed.social_posts,
    compliance_items: [
      ...seed.compliance_items,
      ...equity.compliance_items,
      ...model.compliance_items,
    ],
    metrics_daily: seed.metrics_daily,
    contacts: seed.contacts,
    grants: seed.grants,
    site_versions: seed.site_versions,
    cohorts: seed.cohorts.map((h) => ({
      ...h,
      institution_id: h.institution === "Taybridge University" ? "inst_taybridge" : null,
    })),
    cohort_companies: seed.cohort_companies,
    cohort_mentors: seed.cohort_mentors,
    job_types: demoJobTypes(),
    voice_profiles: seed.companies.map((c) => defaultVoice(c.id, seed.NOW.toISOString())),
    voice_examples: [],
    response_policies: seed.companies.flatMap((c) => defaultPolicies(c.id)),
    response_settings: seed.companies.map((c) => defaultSettings(c.id)),
    captures: [],
    extracted_items: [],
    ideas: [],
    commitments: [],
    capture_settings: [],
    ...demoLinkData(seed.companies, seed.NOW),
    subscriptions: [],
    integration_settings: [],
    platform_integrations: [],
    auto_sessions: [],
    company_automation: [],
    briefs: [],
    inbox_items: demoInboxItems([...seed.harbour_emails, ...harbourHeard(seed.NOW)]),
    campaigns: [],
    campaign_assets: [],
    campaign_results: [],
    listening_settings: [],
    feedback: demoFeedback(seed.NOW),
    feedback_requests: [],
    bot_templates: DEMO_BOT_TEMPLATES,
    bots: [],
    bot_runs: [],
    agent_catalogue: CREW_CATALOGUE,
    autonomy_action_types: ACTION_TYPES,
    agents,
    agent_autonomy: crew.flatMap((x) => x.autonomy),
    calendar_connections: [],
    calendar_events: [],
    phone_numbers: [],
    call_sessions: [],
    ad_campaigns: [],
    share_classes: [...equity.share_classes, ...spin.share_classes],
    stakeholders: [...equity.stakeholders, ...model.stakeholders, ...spin.stakeholders],
    equity_events: [...equity.equity_events, ...spin.equity_events],
    option_schemes: model.option_schemes,
    option_grants: model.option_grants,
    instruments: model.instruments,
    round_scenarios: model.round_scenarios,
    company_tax_relief: [
      {
        company_id: "c1",
        advance_assurance: "applied",
        scheme: "both",
        reference: "",
        applied_on: "2026-10-02",
        decided_on: null,
        trade_started_on: "2026-09-22",
        knowledge_intensive: false,
      },
    ],
    relief_limits: RELIEF_LIMITS,
    institutions: spin.institutions,
    institution_members: spin.institution_members,
    spinout_terms: spin.spinout_terms,
    spinout_consents: spin.spinout_consents,
    institution_sharing: spin.institution_sharing,
    founder_vesting: net.founder_vesting,
    network_connections: net.network_connections,
    network_requests: net.network_requests,
  };
}

/** A saved HQ layout is usable if it lists each card exactly once. */
export function isValidLayout(value: unknown): value is LayoutItem[] {
  return isLayout(value);
}

/** Harbour Bakes' seeded inbox replaces the empty one workspaceSeed gives other companies. */
function withHarbour(w: ReturnType<typeof workspaceSeed>) {
  return { ...w, emails: [...w.emails, ...seed.harbour_emails, ...harbourHeard(seed.NOW)] };
}
