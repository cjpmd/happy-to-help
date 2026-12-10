import { createContext, useContext } from "react";
import type * as T from "./types";
import type { LayoutItem, Preferences, Routine, Sharing, WorkspaceDB } from "./workspace";
import { ACTION_COSTS, creditBalance } from "./credits";
import { checkClaims, unbuiltFeatures } from "./workspace";
import { solStatus } from "./mission";
import type { Theme, ThemePref } from "./theme";
import type * as V from "./voicePolicy";
import type * as K from "./capture";
import type * as L from "./links";
import type { Metric } from "./campaigns";
import type * as B from "./bots";
import type * as C from "./crew";
import type * as E from "./equity";
import type * as EM from "./equityModel";
import type * as R from "./readiness";
import type * as SP from "./spinouts";
import type * as NW from "./network";

/**
 * The app's data, shaped like the Supabase tables. Two providers fill it: the demo store
 * (src/lib/store.tsx, in memory, seeded from src/lib/seed.ts) and the live store
 * (src/lib/live/LiveStoreProvider.tsx, Supabase with Realtime). Components only use the
 * hooks below, so they work the same on either.
 */
export type DB = WorkspaceDB & {
  profiles: T.Profile[];
  companies: T.Company[];
  approvals: T.Approval[];
  agent_runs: T.AgentRun[];
  activity_events: T.ActivityEvent[];
  credit_ledger: T.LedgerEntry[];
  chat_messages: T.ChatMessage[];
  stage_gates: T.StageGate[];
  investors: T.Investor[];
  gate_comments: T.GateComment[];
  company_members: T.CompanyMember[];
  evidence_items: T.EvidenceItem[];
  social_posts: T.SocialPost[];
  compliance_items: T.ComplianceItem[];
  metrics_daily: T.MetricsDaily[];
  contacts: T.Contact[];
  grants: T.Grant[];
  site_versions: T.SiteVersion[];
  cohorts: T.Cohort[];
  cohort_companies: T.CohortCompany[];
  cohort_mentors: T.CohortMentor[];
  /** Credit estimates per job type (the job_types table). */
  job_types: JobType[];
  /** Brand voice and response policy (SPEC part G). */
  voice_profiles: V.VoiceProfile[];
  voice_examples: V.VoiceExample[];
  response_policies: V.ResponsePolicy[];
  response_settings: V.ResponseSettings[];
  /** Capture from conversation (SPEC part P). Transcripts load on demand. */
  captures: K.Capture[];
  extracted_items: K.ExtractedItem[];
  ideas: K.Idea[];
  commitments: K.Commitment[];
  capture_settings: CaptureSettings[];
  /** The link layer (SPEC part H). */
  hub_pages: L.HubPage[];
  forms: L.LeadForm[];
  tracked_links: L.TrackedLink[];
  link_stats: L.LinkStat[];
  leads: L.Lead[];
  current_consents: L.ConsentState[];
  /** The company's Stripe subscription, if any (Phase 6). */
  subscriptions: Subscription[];
  /** Per-company provider switches, and what the platform has set up (Phase 7). */
  integration_settings: IntegrationSetting[];
  platform_integrations: { provider: string; configured: boolean }[];
  /** Phase 15: campaigns, their assets, and results through their tracked links. */
  campaigns: Campaign[];
  campaign_assets: CampaignAsset[];
  campaign_results: { campaign_id: string; clicks: number; leads: number; customers: number }[];
  /** Phase 16: what Sol listens to, what customers said, and the feedback requests sent. */
  listening_settings: ListeningSettings[];
  feedback: Feedback[];
  feedback_requests: FeedbackRequest[];
  /** Phase 17: process bots, their templates and what they did. */
  bot_templates: BotTemplate[];
  bots: Bot[];
  /** Phase 20: the crew. The catalogue and action types are the same for every company. */
  agent_catalogue: C.CatalogueEntry[];
  autonomy_action_types: C.ActionType[];
  agents: C.CrewAgent[];
  agent_autonomy: C.AgentAutonomy[];
  bot_runs: BotRun[];
  /** Phase 18: calendars, meetings the notetaker may join, the phone number and calls. */
  calendar_connections: CalendarConnection[];
  calendar_events: CalendarEvent[];
  phone_numbers: PhoneNumber[];
  call_sessions: CallSession[];
  /** Phase 19: paid ads launched from campaigns. */
  ad_campaigns: AdCampaign[];
  /** Phase 25: the cap table (founders only). */
  share_classes: E.ShareClass[];
  stakeholders: E.Stakeholder[];
  equity_events: E.EquityEvent[];
  /** Phase 26: options, convertibles and saved round models (founders only). */
  option_schemes: EM.OptionScheme[];
  option_grants: EM.OptionGrant[];
  instruments: EM.Instrument[];
  round_scenarios: EM.RoundScenario[];
  /** Phase 29: SEIS/EIS advance assurance (founders only) and the statutory limits (config). */
  company_tax_relief: R.TaxRelief[];
  relief_limits: R.ReliefLimit[];
  /** Phase 30: institutions, their staff, and spinout terms and consents. */
  institutions: SP.Institution[];
  institution_members: SP.InstitutionMember[];
  spinout_terms: SP.SpinoutTerms[];
  spinout_consents: SP.SpinoutConsent[];
  institution_sharing: SP.InstitutionSharing[];
  /** Phase 31: founder vesting (founders only) and co-fndr requests and consent. */
  founder_vesting: NW.FounderVesting[];
  network_connections: NW.NetworkConnection[];
  network_requests: NW.NetworkRequest[];
  /** Phase 14: every message that came in, and what Sol did with it. */
  inbox_items: InboxItem[];
  /** Phase 8: Auto Mode sessions, what Sol does on its own, and the morning briefs. */
  auto_sessions: AutoSession[];
  company_automation: Automation[];
  briefs: Brief[];
};

export interface PlatformHealth {
  errors: { id: number; source: string; message: string; created_at: string }[];
  costs: {
    day: string;
    model: string;
    runs: number;
    estimated_usd: number;
    actual_usd: number;
    difference_pct: number | null;
  }[];
}

export interface AutoSession {
  id: string;
  company_id: string;
  started_at: string;
  ends_at: string;
  cap_credits: number;
  spent_credits: number;
  steps: number;
  status: "running" | "stopped" | "finished" | "cap_reached";
}
export interface Automation {
  company_id: string;
  nightly_enabled: boolean;
  nightly_cap_credits: number;
  voice_review_enabled: boolean;
}
export interface Brief {
  company_id: string;
  brief_date: string;
  content: string;
}

export type IntegrationProvider = "resend" | "ayrshare" | "posthog";
export interface IntegrationSetting {
  company_id: string;
  provider: IntegrationProvider;
  enabled: boolean;
  config: { from_name?: string; reply_to?: string };
}

export interface Subscription {
  company_id: string;
  status: string;
  plan: T.Plan | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

export interface CaptureSettings {
  company_id: string;
  keep_audio_days: number;
  auto_accept_own_notes: boolean;
  /** Recorded minutes a day, notetaker and calls together (Phase 18). */
  daily_minutes_cap?: number;
}

export interface NewCapture {
  companyId: string;
  source: K.CaptureSource;
  /** Notes and debriefs are the founder's own voice; meetings need everyone to have known. */
  consent: "own_voice" | "participants_informed" | "platform_transcript";
  title?: string;
  text?: string;
  audio?: Blob;
  durationSeconds?: number;
  participants?: string[];
}

export interface ItemChanges {
  text?: string;
  owner?: K.Owner;
  owner_id?: string;
  owner_name?: string;
  due_date?: string;
  department?: K.Department;
}

export interface JobType {
  job_type: string;
  label: string;
  estimate_credits: number;
  cap_credits: number;
}

export type NewCompany = Omit<
  T.Company,
  "id" | "slug" | "stage" | "website_live_url" | "website_preview_url" | "plan" | "created_by"
> & { cohort_code?: string | undefined };

export interface ContactRow {
  name: string;
  email: string;
  kind: "customer" | "lead";
  value: string;
  /** Marketing permission from the file: "consent" (needs evidence) or "soft_opt_in". */
  consent?: "consent" | "soft_opt_in";
  consent_evidence?: string;
}

export interface Campaign {
  id: string;
  company_id: string;
  name: string;
  goal: string;
  metric: Metric;
  target: number;
  audience: string;
  channels: string[];
  budget_credits: number;
  budget_gbp: number | null;
  starts_on: string;
  ends_on: string;
  status: "proposed" | "approved" | "drafting" | "ready" | "declined" | "cancelled";
  plan: { rationale?: string; posts?: number; emails?: number; ads?: number };
  created_at: string;
}
export interface CampaignAsset {
  id: string;
  campaign_id: string;
  company_id: string;
  kind: "social_post" | "email" | "ad";
  channel: string;
  title: string;
  body: string;
  scheduled_for: string | null;
  status:
    "draft" | "awaiting_approval" | "scheduled" | "published" | "sent" | "exported" | "declined";
  approval_id: string | null;
}

/** Paid ads (Phase 19). */
export interface AdCampaign {
  id: string;
  company_id: string;
  platform: "meta" | "google";
  name: string;
  creative: string;
  status: "pending" | "active" | "paused" | "ended" | "declined";
  daily_budget: number;
  campaign_asset_id: string | null;
  link_id: string | null;
  spend: number;
  clicks: number;
  paused_reason: string | null;
  created_at: string;
}

/** Capture v2 (Phase 18). */
export interface CalendarConnection {
  id: string;
  company_id: string;
  user_id: string;
  provider: "google" | "microsoft" | "mock";
  account_email: string;
  status: "connected" | "revoked";
  last_synced_at: string | null;
}
export interface CalendarEvent {
  id: string;
  company_id: string;
  connection_id: string;
  series_id: string | null;
  title: string;
  starts_at: string;
  ends_at: string;
  meeting_url: string | null;
  attendees: string[];
  record: boolean;
  bot_status: "none" | "scheduled" | "recording" | "done" | "failed" | "cancelled" | "skipped";
  bot_note: string | null;
  capture_id: string | null;
}
export interface PhoneNumber {
  id: string;
  company_id: string;
  number: string;
  provider: "twilio" | "mock";
  forward_to: string | null;
  recording_notice: string;
}
export interface CallSession {
  id: string;
  company_id: string;
  direction: "inbound" | "outbound";
  from_number: string;
  contact_id: string | null;
  status: "ringing" | "in_progress" | "completed" | "missed" | "failed";
  duration_seconds: number | null;
  recorded: boolean;
  capture_id: string | null;
  started_at: string;
}

/** Process bots (Phase 17). */
export interface BotTemplate {
  key: string;
  name: string;
  description: string;
  trigger: B.BotTrigger;
  conditions: B.BotConditions;
  steps: B.BotStep[];
  needs: string | null;
  sort: number;
}
export interface Bot {
  id: string;
  company_id: string;
  template: string;
  name: string;
  enabled: boolean;
  trigger: B.BotTrigger;
  conditions: B.BotConditions;
  steps: B.BotStep[];
  approval_level: "each" | "approved_wording";
  approved_by: string | null;
  cap_credits_week: number;
  enabled_at: string | null;
}
export interface BotRun {
  id: string;
  bot_id: string;
  company_id: string;
  contact_id: string | null;
  step: number;
  status: "pending" | "done" | "skipped" | "failed";
  due_at: string;
  approval_id: string | null;
  reason: string | null;
  finished_at: string | null;
}

/** Listening (Phase 16). Everything is off until a founder switches it on. */
export interface ListeningSettings {
  company_id: string;
  social_comments: boolean;
  reviews: boolean;
  feedback_requests: boolean;
  feedback_delay_days: number;
  last_synced_at: string | null;
}
export interface Feedback {
  id: string;
  company_id: string;
  contact_id: string | null;
  source: "capture" | "email" | "review" | "social" | "form" | "request";
  body: string;
  rating: number | null;
  sentiment: "positive" | "neutral" | "negative" | null;
  created_at: string;
}
export interface FeedbackRequest {
  id: string;
  company_id: string;
  contact_id: string;
  trigger: "purchase" | "booking" | "manual";
  status: "awaiting_approval" | "sent" | "responded" | "declined";
  created_at: string;
  responded_at: string | null;
  /** The demo only: the live token never leaves the server. */
  token?: string;
}
/** What the public feedback page shows. */
export interface PublicFeedbackRequest {
  company: string;
  name: string;
  done: boolean;
}

/** What a consent-checked import did (Phase 14). */
export interface ImportResult {
  added: number;
  consent: number;
  soft_opt_in: number;
  service_only: number;
}

export interface InboxItem {
  id: string;
  company_id: string;
  thread_id: string;
  channel: string;
  contact_id: string | null;
  status:
    | "new"
    | "waiting_for_budget"
    | "triaging"
    | "drafting"
    | "awaiting_approval"
    | "sent"
    | "escalated"
    | "spam"
    | "closed";
  category: string | null;
  sentiment: string | null;
  urgency: string | null;
  flags: Record<string, boolean>;
  mode: "auto_send" | "draft" | "escalate" | null;
  reason: string | null;
  approval_id: string | null;
  created_at: string;
}

export interface Ctx {
  /** demo: in-memory store; live: Supabase. */
  mode: "demo" | "live";
  /** Live mode only waits for the session; demo is always signed in. */
  auth: "loading" | "signed_out" | "signed_in";
  /** True until the first load of the signed-in user's data finishes. */
  loading: boolean;
  /** "Now" for anything date-relative: the seed's fixed clock in demo mode, the real time live. */
  now: Date;
  db: DB;
  user: T.Profile;
  /** Demo only: switch to another seeded person. */
  setUserId: (id: string) => void;
  companyId: string;
  setCompanyId: (id: string) => void;
  /** Sends a magic link. Resolves to an error message, or null when sent. */
  signIn: (email: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  solTyping: boolean;
  /** Sol's reply while it streams in (live chat). */
  chatDraft: { companyId: string; text: string } | null;
  /** Each action resolves to true when it happened; on failure it has already told the user why. */
  decideApproval: (id: string, status: "approved" | "declined") => Promise<boolean>;
  editApproval: (id: string, changes: Record<string, string>) => Promise<boolean>;
  askWhy: (id: string) => Promise<void>;
  sendChat: (companyId: string, text: string) => Promise<void>;
  approveGate: (gateId: string) => Promise<boolean>;
  addComment: (companyId: string, text: string) => Promise<boolean>;
  moveInvestor: (id: string, stage: T.InvestorStage) => Promise<boolean>;
  /** Resolves to the new company's id, or null if it couldn't be created. */
  createCompany: (c: NewCompany) => Promise<string | null>;
  /** The theme on screen, resolved from the preference. */
  theme: Theme;
  /** Light (default), dark, or match the system. */
  themePref: ThemePref;
  setThemePref: (pref: ThemePref) => void;
  /** Switches to the opposite of what's on screen (an explicit light or dark). */
  toggleTheme: () => void;
  work: (
    cid: string,
    title: string,
    cost: number,
    kind?: string,
    target?: string,
  ) => Promise<boolean>;
  saveLayout: (layout: LayoutItem[]) => void;
  updatePreferences: (patch: Partial<Preferences>) => void;
  updateSharing: (patch: Partial<Sharing>) => void;
  addRoutine: (title: string, cadence: Routine["cadence"], credits: number) => Promise<boolean>;
  toggleRoutine: (id: string) => Promise<boolean>;
  proposeBudget: (budget: number, cap: number) => Promise<boolean>;
  draftOutreach: (body: string, recipients: string) => Promise<boolean>;
  invite: (email: string, role: T.CompanyMember["role"]) => Promise<boolean>;
  markDone: (id: string) => Promise<boolean>;
  stopAuto: () => void;
  /**
   * Adds contacts from a CSV, skipping emails already known, and records each one's marketing
   * permission (no evidence means service only). softOptIn: the founder confirmed the PECR
   * soft opt-in conditions for existing customers.
   */
  importContacts: (
    companyId: string,
    rows: ContactRow[],
    softOptIn?: boolean,
  ) => Promise<ImportResult | null>;
  /** Campaigns (Phase 15): Sol plans one towards a goal; a founder can cancel one. */
  planCampaign: (companyId: string, goal: string) => Promise<boolean>;
  cancelCampaign: (id: string) => Promise<boolean>;
  /** Listening (Phase 16): founders choose what Sol listens to. */
  updateListening: (
    companyId: string,
    patch: Partial<Omit<ListeningSettings, "company_id" | "last_synced_at">>,
  ) => Promise<boolean>;
  /** Asks a customer who opted in for feedback; the email waits for a GO. */
  requestFeedback: (contactId: string) => Promise<boolean>;
  /** The public feedback page (anyone with the link). */
  fetchFeedbackRequest: (token: string) => Promise<PublicFeedbackRequest | null>;
  submitFeedback: (token: string, rating: number, comment: string) => Promise<boolean>;
  /** Process bots (Phase 17): founders add, change and remove them. */
  createBot: (companyId: string, template: string) => Promise<boolean>;
  updateBot: (
    id: string,
    patch: {
      enabled?: boolean;
      approval_level?: Bot["approval_level"];
      cap_credits_week?: number;
      steps?: B.BotStep[];
    },
  ) => Promise<boolean>;
  deleteBot: (id: string) => Promise<boolean>;
  /** The crew (Phase 21): founders set a member's caps, or pause and resume them. */
  updateAgentSettings: (
    agentId: string,
    changes: {
      budget_per_run_credits?: number;
      budget_per_month_credits?: number | null;
      paused?: boolean;
    },
  ) => Promise<boolean>;
  /**
   * The cap table (Phase 25), founders only. Events start as drafts; recording checks that
   * nobody holds fewer than zero shares, and a recorded event is only ever reversed.
   */
  createShareClass: (companyId: string, c: E.NewShareClass) => Promise<string | null>;
  saveStakeholder: (companyId: string, s: E.StakeholderInput) => Promise<string | null>;
  addEquityDraft: (companyId: string, e: E.NewEquityEvent) => Promise<boolean>;
  deleteEquityDraft: (id: string) => Promise<boolean>;
  recordEquityEvents: (companyId: string, ids: string[]) => Promise<boolean>;
  reverseEquityEvent: (id: string, reason: string) => Promise<boolean>;
  /** Resolves to how many drafts were added, or null. */
  importCapTable: (companyId: string, rows: E.CapTableRow[]) => Promise<number | null>;
  /**
   * Options and convertibles (Phase 26), founders only. Exercises and conversions add allotment
   * drafts linked to the grant or instrument; they change the cap table once recorded.
   */
  createOptionScheme: (
    companyId: string,
    s: { kind: EM.SchemeKind; name: string; share_class_id: string; pool_size: number },
  ) => Promise<string | null>;
  resizeOptionPool: (schemeId: string, size: number) => Promise<boolean>;
  grantOptions: (g: EM.NewGrant) => Promise<boolean>;
  lapseOptions: (
    grantId: string,
    quantity: number,
    date: string,
    reason: string,
  ) => Promise<boolean>;
  exerciseOptions: (grantId: string, quantity: number, date: string) => Promise<boolean>;
  addInstrument: (companyId: string, i: EM.NewInstrument) => Promise<boolean>;
  convertInstrument: (
    id: string,
    quantity: number,
    date: string,
    classId: string | null,
  ) => Promise<boolean>;
  endInstrument: (id: string, status: EM.Instrument["status"]) => Promise<boolean>;
  saveRoundScenario: (companyId: string, name: string, inputs: EM.RoundInputs) => Promise<boolean>;
  deleteRoundScenario: (id: string) => Promise<boolean>;
  /** Investor readiness (Phase 29), founders only. */
  updateTaxRelief: (companyId: string, r: Omit<R.TaxRelief, "company_id">) => Promise<boolean>;
  markEmiNotified: (grantId: string, date: string) => Promise<boolean>;
  /** Drafts board minutes for the day's recorded allotments into Documents. */
  draftBoardMinutes: (companyId: string, date: string) => Promise<boolean>;
  /** Spinouts (Phase 30): founders record terms and ask for consent; the TTO decides. */
  saveSpinoutTerms: (companyId: string, t: SP.TermsInput) => Promise<boolean>;
  requestSpinoutConsent: (companyId: string, matter: string, detail: string) => Promise<boolean>;
  decideSpinoutConsent: (
    id: string,
    decision: "given" | "refused" | "withdrawn",
    note?: string,
  ) => Promise<boolean>;
  setInstitutionSharing: (
    companyId: string,
    institutionId: string,
    share: boolean,
  ) => Promise<boolean>;
  /** Aggregates for founders and institution staff (never the cap table itself). */
  loadSpinoutSummary: (companyId: string) => Promise<SP.SpinoutSummary | null>;
  loadPortfolio: (institutionId: string) => Promise<SP.PortfolioRow[] | null>;
  /** Founder vesting and the co-founder agreement (Phase 31), founders only. */
  saveFounderVesting: (
    companyId: string,
    v: Omit<NW.FounderVesting, "id" | "company_id">,
  ) => Promise<boolean>;
  deleteFounderVesting: (stakeholderId: string) => Promise<boolean>;
  draftFounderAgreement: (companyId: string) => Promise<boolean>;
  /** co-fndr (Phase 31): drafts by founders and teammates; consent and sending by founders. */
  saveNetworkRequest: (companyId: string, r: NW.RequestInput) => Promise<string | null>;
  deleteNetworkRequest: (id: string) => Promise<boolean>;
  connectNetwork: (companyId: string, fields: NW.NetworkField[]) => Promise<boolean>;
  disconnectNetwork: (companyId: string) => Promise<boolean>;
  submitNetworkRequest: (id: string) => Promise<boolean>;
  closeNetworkRequest: (id: string) => Promise<boolean>;
  /** The notetaker (Phase 18): calendars, and which meetings Sol joins. */
  connectCalendar: (
    companyId: string,
    provider: CalendarConnection["provider"],
  ) => Promise<boolean>;
  disconnectCalendar: (id: string) => Promise<boolean>;
  setMeetingRecording: (eventId: string, record: boolean, series?: boolean) => Promise<boolean>;
  updateMinutesCap: (companyId: string, cap: number) => Promise<boolean>;
  /** Calls (Phase 18). A real number is set up by the platform; the demo one never rings. */
  addDemoPhoneNumber: (companyId: string) => Promise<boolean>;
  /** Paid ads (Phase 19): a founder proposes a launch (it waits for a GO), pauses, caps. */
  proposeAdLaunch: (
    assetId: string,
    platform: AdCampaign["platform"],
    dailyBudget: number,
  ) => Promise<boolean>;
  pauseAd: (id: string) => Promise<boolean>;
  updateAdsMonthlyCap: (companyId: string, cap: number) => Promise<boolean>;
  updatePhoneSettings: (
    companyId: string,
    patch: { forward_to?: string; recording_notice?: string },
  ) => Promise<boolean>;
  /** The inbox pipeline (Phase 14): ask Sol to deal with a message now, or close it. */
  processInboxItem: (id: string) => Promise<boolean>;
  closeInboxItem: (id: string, status?: "closed" | "spam") => Promise<boolean>;
  /** Saves website copy or past emails for the voice analysis. */
  addVoiceSource: (
    companyId: string,
    kind: "website" | "email" | "post" | "other",
    content: string,
  ) => Promise<boolean>;
  /** Asks Sol to propose a voice from the company's writing (an update_voice approval). */
  learnVoice: (companyId: string) => Promise<boolean>;
  /** A founder's direct change to the voice: a new approved version. */
  saveVoiceProfile: (companyId: string, edit: V.VoiceEdit) => Promise<boolean>;
  addVoiceExample: (companyId: string, situation: V.Situation, body: string) => Promise<boolean>;
  removeVoiceExample: (id: string) => Promise<boolean>;
  setResponsePolicy: (
    companyId: string,
    category: V.PolicyCategory,
    mode: V.ResponseMode,
  ) => Promise<boolean>;
  updateResponseSettings: (
    companyId: string,
    patch: {
      disclosure_text?: string;
      disclosure_on_approved?: boolean;
      mark_reviewed?: boolean;
      inbox_daily_cap?: number;
    },
  ) => Promise<boolean>;
  /** Resolves to the new capture's id, or null. */
  createCapture: (c: NewCapture) => Promise<string | null>;
  decideItem: (
    id: string,
    decision: "accept" | "dismiss",
    changes?: ItemChanges,
    fileSensitive?: boolean,
  ) => Promise<boolean>;
  /** Resolves to how many were accepted, or null. */
  acceptAllItems: (captureId: string) => Promise<number | null>;
  shareItem: (id: string, shared: boolean) => Promise<boolean>;
  updateCaptureSettings: (
    companyId: string,
    patch: { keep_audio_days?: number; auto_accept_own_notes?: boolean },
  ) => Promise<boolean>;
  setIdeaStatus: (id: string, status: K.Idea["status"]) => Promise<boolean>;
  completeCommitment: (id: string, status?: "done" | "cancelled") => Promise<boolean>;
  /** Credits a capture will cost: extraction plus transcription by the started minute. */
  estimateCapture: (durationSeconds?: number) => Promise<number>;
  /** Resolves to the new link, or null. */
  createLink: (companyId: string, link: L.NewLink) => Promise<L.TrackedLink | null>;
  updateLink: (
    id: string,
    patch: { label?: string; spend_gbp?: number; archived?: boolean },
  ) => Promise<boolean>;
  /** Publishing the hub page is public, so only founders can. */
  saveHubPage: (
    companyId: string,
    patch: Partial<Omit<L.HubPage, "company_id">>,
  ) => Promise<boolean>;
  saveForm: (id: string, patch: Partial<Omit<L.LeadForm, "id" | "company_id">>) => Promise<boolean>;
  setLeadStatus: (id: string, status: L.Lead["status"]) => Promise<boolean>;
  /** Records that someone opted out of marketing. */
  withdrawMarketing: (contactId: string) => Promise<boolean>;
  /** Public pages (anyone, signed in or not). */
  fetchHub: (slug: string) => Promise<L.PublicHub | null>;
  fetchForm: (id: string) => Promise<L.PublicForm | null>;
  submitLead: (s: L.LeadSubmission) => Promise<boolean>;
  /** Logs a short-link click and resolves to where it goes. */
  followLink: (code: string) => Promise<string | null>;
  /** Starts a time-boxed Auto Mode session with a credit cap. */
  startAutoMode: (companyId: string, hours: number, capCredits: number) => Promise<boolean>;
  stopAutoMode: (companyId: string) => Promise<boolean>;
  updateAutomation: (
    companyId: string,
    patch: Partial<Omit<Automation, "company_id">>,
  ) => Promise<boolean>;
  /** A founder switches a provider on or off for their company. */
  setIntegration: (
    companyId: string,
    provider: IntegrationProvider,
    enabled: boolean,
    config?: IntegrationSetting["config"],
  ) => Promise<boolean>;
  /** Where short links are served. */
  shortLinkBase: string;
  /** Platform admins: recent errors and the cost reconciliation (Phase 9). */
  loadPlatformHealth: () => Promise<PlatformHealth | null>;
  /** The transcript of a capture (founders and teammates only). */
  loadTranscript: (captureId: string) => Promise<string | null>;
}

export const StoreCtx = createContext<Ctx | null>(null);

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}

/** The company with this id, or the selected one. Undefined only before any company exists. */
export function useMaybeCompany(id?: string) {
  const { db, companyId } = useStore();
  const cid = id ?? companyId;
  return db.companies.find((c) => c.id === cid) ?? db.companies[0];
}

export function useCompany(id?: string) {
  const c = useMaybeCompany(id);
  if (!c) throw new Error("No companies");
  return c;
}

/** Companies the user is a member of (not ones they only oversee as a cohort mentor). */
export function useMyCompanies() {
  const { db, user } = useStore();
  const ids = new Set(
    db.company_members.filter((m) => m.user_id === user.id).map((m) => m.company_id),
  );
  return db.companies.filter((c) => ids.has(c.id));
}

/** The user's role in a company: their membership, or mentor for a cohort they mentor. */
export function useCompanyRole(id?: string): T.CompanyMember["role"] | "admin" | null {
  const { db, user, companyId } = useStore();
  const cid = id ?? companyId;
  const member = db.company_members.find((m) => m.company_id === cid && m.user_id === user.id);
  if (member) return member.role;
  const cohort = db.cohort_companies.find((c) => c.company_id === cid)?.cohort_id;
  if (cohort && db.cohort_mentors.some((m) => m.cohort_id === cohort && m.user_id === user.id))
    return "mentor";
  return user.role === "admin" ? "admin" : null;
}

export function useBalance(id?: string) {
  const { db, companyId } = useStore();
  return creditBalance(db.credit_ledger, id ?? companyId);
}

export function useSolStatus(id?: string) {
  const { db, companyId, solTyping } = useStore();
  return solStatus({
    companyId: id ?? companyId,
    runs: db.agent_runs,
    approvals: db.approvals,
    events: db.activity_events,
    solTyping,
  });
}

export function labelFor(a: T.Approval) {
  switch (a.action_type) {
    case "publish_post":
      return `${a.payload.channel} post`;
    case "send_email":
      return `email "${a.payload.subject}"`;
    case "ad_spend":
      return `£${a.payload.amount_gbp} ${a.payload.platform} ad spend`;
    case "file_document":
      return `filing: ${a.payload.document}`;
    case "publish_site":
      return `site change: ${a.payload.change}`;
    case "update_voice":
      return `brand voice v${a.payload.version}`;
    case "update_memory":
      return `memory: ${a.payload.fact}`;
    case "approve_campaign":
      return `campaign plan: ${a.payload.name}`;
    case "reply_public":
      return `reply to a ${a.payload.platform} ${a.payload.kind}`;
    case "launch_ad":
      return `${a.payload.platform === "meta" ? "Meta" : "Google"} ad at £${a.payload.daily_budget} a day`;
  }
}

/**
 * The claims check for a company's public text: its sector's rules plus the features on its
 * roadmap that aren't built yet. Always pass the company the text belongs to (bug B4).
 */
export function useClaimsCheck(companyId?: string) {
  const { db, companyId: selected } = useStore();
  const cid = companyId ?? selected;
  const sector = db.companies.find((c) => c.id === cid)?.sector;
  const unbuilt = unbuiltFeatures(db.documents, cid);
  return (text: string) => checkClaims(text, sector, unbuilt);
}

/** What the UI calls each kind of work, and the job type that does it. */
export const WORK_KINDS = {
  chat: "chat",
  social: "social_post",
  email: "email_reply",
  image: "media_image",
  video: "media_video",
  document: "document_update",
  task: "task",
  autoHour: "auto_mode",
  voice: "voice_analysis",
  capture: "capture_process",
  compliance: "compliance_review",
  investor: "investor_update",
  evidence: "evidence_plan",
  campaign: "campaign_plan",
  readiness: "investor_readiness",
} as const;
export type WorkKind = keyof typeof WORK_KINDS;

/** The demo's job estimates, from the same constants the demo has always used. */
export function demoJobTypes(): JobType[] {
  const est: Record<WorkKind, number> = {
    chat: ACTION_COSTS.chat,
    social: ACTION_COSTS.social,
    email: ACTION_COSTS.email,
    image: ACTION_COSTS.image,
    video: ACTION_COSTS.video,
    document: ACTION_COSTS.document,
    task: 150,
    autoHour: ACTION_COSTS.autoHour,
    voice: 150,
    capture: 40,
    compliance: 20,
    investor: 60,
    evidence: 40,
    campaign: 80,
    readiness: 60,
  };
  return (Object.keys(WORK_KINDS) as WorkKind[]).map((k) => ({
    job_type: WORK_KINDS[k],
    label: k,
    estimate_credits: est[k],
    cap_credits: est[k] * 3,
  }));
}

/** "≈ N credits" for a kind of work, before it runs (SPEC B4). */
export function useEstimate(kind: WorkKind): number {
  const { db } = useStore();
  const jt = db.job_types.find((j) => j.job_type === WORK_KINDS[kind]);
  return (
    jt?.estimate_credits ??
    demoJobTypes().find((j) => j.job_type === WORK_KINDS[kind])!.estimate_credits
  );
}

/** A person's name from their id, for "decided by" and comments. */
export function personName(db: Pick<DB, "profiles">, id: string | null | undefined) {
  if (!id) return "";
  return db.profiles.find((p) => p.id === id)?.full_name ?? "Someone";
}

export const DEFAULT_LISTENING: Omit<ListeningSettings, "company_id"> = {
  social_comments: false,
  reviews: false,
  feedback_requests: false,
  feedback_delay_days: 2,
  last_synced_at: null,
};
