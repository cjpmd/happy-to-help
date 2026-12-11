# Decisions

Non-trivial decisions made during the autonomous build run (`docs/AUTONOMOUS-RUN.md`). Each says what the question was, what was chosen, why, and how to change it. Precedence used: SPEC (v2 parts win) → DESIGN → CLAUDE.md → existing code → simplest reversible option.

## D1. Branches and pushing
- **Question:** AUTONOMOUS-RUN asks for `phase-N-*` branches merged into `develop`; this session may only push to `claude/great-babbage-kzczde`.
- **Chosen:** phase branches and `develop` exist locally; every phase is merged into `develop` with `--no-ff`, and `claude/great-babbage-kzczde` is kept identical to `develop` and pushed. The merge commits preserve the phase structure.
- **Change it:** `git push origin claude/great-babbage-kzczde:develop` creates `develop` on GitHub from the pushed branch.

## D2. Local Supabase ports
- **Question:** `supabase start` failed because ports 54322 and 54324 are taken in the build sandbox.
- **Chosen:** `supabase/config.toml` uses 54332 for the database and 54334 for the mail catcher. API (54321) is unchanged.
- **Change it:** set them back to 54322 / 54324 in `config.toml`; nothing else depends on them.

## D3. Merging the SPEC and PHASES additions
- **Question:** the additions reuse letters A–L, which clash with SPEC parts A–E.
- **Chosen:** the additions' section A replaces "Product in one line"; sections B–L became parts F–P under a "v2 scope" heading, with cross-references renumbered (e.g. "section L" → "section P"). The SPEC says F–P win on conflict. The two additions files were removed so there is one source of truth (they're in git history at `b48bee0`).
- **Change it:** restore the files from `b48bee0`.

## D4. Build order
- **Chosen:** 1 → 2 → 3 → 4 → 5 → 10 → 11 → 12 → 13 → 6 → 7 → 8 → 9 → 14 → 15 → 16 → 17 → 18 → 19. See STATUS.md for the reasons.

## D5. Demo store and live store side by side
- **Question:** the app was a demo on an in-memory store; Phase 1 needs Supabase, but the Lovable preview has no backend until the owner connects one.
- **Chosen:** one store API (`src/lib/storeContext.ts`) with two providers. With `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` set, `LiveStoreProvider` uses Supabase; otherwise `DemoStoreProvider` runs the seeded demo. Components don't know which. New features get a simple demo version and a real live version.
- **Change it:** to drop the demo, make `StoreProvider` always render the live provider and delete `src/lib/store.tsx`'s demo half and `src/lib/demoDb.ts`.

## D6. How the live store reads
- **Chosen:** on sign-in it loads every row RLS returns for the user (newest 500 runs, events and chat messages; 90 days of metrics), and reloads one group of tables shortly after Realtime reports a change. Simple and correct at early-stage data sizes.
- **Change it:** when a company's data outgrows this, page the long tables in `src/lib/live/load.ts` and fetch on demand.

## D7. How the app writes
- **Chosen:** any write with a rule behind it goes through a SECURITY DEFINER RPC (`*_app_rpcs.sql`) that raises a plain-English message with SQLSTATE P0001 and a short HINT code; the app shows the message as the error toast. Plain edits RLS already allows (evidence, investors, routines, comments, preferences, sharing, invites) go straight to the table.
- **Change it:** add a new RPC per rule; keep messages written for people.

## D8. No free credits at sign-up (live)
- **Question:** the demo gave new companies 1,500 credits. The ledger is service-role only and money rules need care.
- **Chosen:** live companies start with no credits; they come from billing (Phase 6) or the cohort pool (Phase 2). The demo keeps its 1,500 so the flows can be tried.
- **Change it:** grant a trial from `create_company` through `grant_credits` (Phase 2) if you want one.

## D9. Onboarding's stage answer
- **Chosen:** kept as `companies.starting_stage`; every company still starts at Idea, because stages only change through gates. Phase 10 adds the Keep going path that imports gates before Grow.

## D10. Claims check: roadmap-driven "not built yet"
- **Question:** the "Feature not built yet" rule listed StudyBuddy's phrases for every company.
- **Chosen:** the rule now flags the company's unfinished Product roadmap outcomes. The same rules run in SQL (`private.claims_flags`), which is what blocks approval; `src/test/integration/claims-parity.test.ts` checks the two agree. StudyBuddy's roadmap gained "Weak-spots report" so its seeded email stays flagged for the edit flow.
- **Change it:** edit both `checkClaims` and `private.claims_flags`; the parity test fails until they match.

## D11. Proof of done for founder tasks
- **Chosen:** Sol's tasks (`actor = 'sol'`) need full proof before they're done. Founder and mentor tasks can be marked done without it and show as Unverified.

## D12. Gate approval
- **Chosen:** founders and mentors approve a gate when it's ready, or in progress with every criterion met. Approval moves the company to the next stage and opens the next gate. The button lives on the Flight plan's stage bar and the mentor's company view (it had no home after the HQ rebuild).

## D13. Approving doesn't spend or act yet (live)
- **Chosen:** in live mode `decide_approval` only checks and records the decision. Charging credits and carrying out the action is the executor's job (Phases 2 and 5). The demo still deducts the estimate on GO.

## D14. Local env and magic-link redirects
- **Chosen:** local values go in `.env.local` (ignored by git); `.env.example` documents them. `config.toml` allows magic-link redirects to localhost dev ports.

## D15. Credit lots inside the insert-only ledger
- **Question:** consumption order, expiry and refunds need to know which credits a debit used, but the ledger can't be updated.
- **Chosen:** every grant or top-up row is a lot; every other row carries `lot_id`, the lot it draws from or gives back to. A lot's remaining credits are its amount plus the rows pointing at it. Balance is still the sum of all rows. A constraint makes every debit point at a lot of the same company.
- **Change it:** the model is in `20261026110000_credits_engine.sql`; `private.company_lots()` is the one place that orders lots.

## D16. Consumption order with cohort pools
- **Chosen:** plan credits first, then credits already drawn from the cohort pool, then top-ups and the Launch Pack. A cohort company draws from its pool only when its own credits run out, and only the shortfall, at reserve time, up to the smaller of its cap and what's left in the pool. Drawn credits stay with the company if the hold is released.
- **Why:** SPEC D says plan first, then top-ups; drawing the pool just in time keeps the institution's credits unspent until needed.
- **Change it:** reorder the `case` in `private.company_lots()`, or draw the pool earlier in `reserve_credits`.

## D17. The Launch Pack is a top-up
- **Chosen:** its 10,000 build credits are a `topup` lot that lasts 12 months, not a separate "build only" bucket.
- **Change it:** add a `launch` bucket if build credits must only pay for build work.

## D18. Settling caps at the reservation
- **Chosen:** a run is charged `min(credits for its actual cost, what it held)`, rounded up to whole credits; `maxBudgetUsd` is set from the hold so this rarely bites. Settling twice is refused. Refunds return exactly what was charged, to the lots it came from.

## D19. Conversion constants live in the database
- **Chosen:** `credit_config` (one row: fx 0.75, markup 3, £0.01 a credit, plan expiry 1 month, top-up expiry 12 months), readable by signed-in users and changeable only by the service role. `credits_for_usd()` and `usd_for_credits()` use it, so the agent service and the database never disagree.

## D20. The agent service defaults to a mock runtime
- **Question:** real runs call the Anthropic API, which spends money and needs a key this run can't create.
- **Chosen:** `AGENT_RUNTIME=mock` is the default. The mock follows each job's playbook through the same tools, gate, audit hook and credit flow, so everything but the model is exercised. `AGENT_RUNTIME=claude` with `ANTHROPIC_API_KEY` switches to the Agent SDK. See HANDOFF.md.

## D21. The worker talks to Supabase through the API with the service role
- **Chosen:** `@supabase/supabase-js` with the service-role key, and RPCs for anything that must be atomic (claiming with `FOR UPDATE SKIP LOCKED`, credits, step appends). Works the same against hosted Supabase as locally, with no direct database connection to manage.

## D22. How much a run reserves
- **Chosen:** each job type has an estimate (shown before running) and a cap. A run reserves `max(estimate, min(cap, balance + cohort headroom))`; `maxBudgetUsd` is the reservation in USD (and never more than `MAX_RUN_USD`, default $5). If the available credits are below the estimate, no run is created and Sol says why in chat.

## D23. What an approval's credits mean now
- **Chosen:** approvals the agent proposes carry the executor's cost of carrying the action out (`ACTION_CREDITS` in `agent-service/src/tools.ts`: e.g. 5 for a post). The drafting was already paid for when the run settled. Seeded approvals keep their old figures.

## D24. Internal document updates need no approval
- **Chosen:** `propose_document_update` saves a new document version directly (it's internal and every version is kept), so it isn't an approval. Publishing a document externally (`file_document`) still is.

## D25. Chat runs through the worker until Phase 4
- **Chosen:** in live mode a chat message queues a `chat` job; the worker writes Sol's reply as a chat message. Phase 4 adds the streaming endpoint.

## D26. One catalogue for job estimates
- **Question:** credit estimates lived in three places that disagreed (`ACTION_COSTS`, `agentClient.TASK_CREDITS`, literals in components).
- **Chosen:** the `job_types` table holds each job's estimate and cap. `enqueue_job` uses it (a caller can't lower an estimate), the agent service reserves from it, and the app shows it through `useEstimate()`. The demo uses `ACTION_COSTS`. Approval fees for founder-made approvals (30 outreach, 90 ad budget) stay in their RPCs.
- **Change it:** update rows in `job_types` with the service role; the app picks them up through Realtime.

## D27. Streaming chat in an Edge Function, mocked without a key
- **Chosen:** `supabase/functions/chat` streams Sol's reply as server-sent events and runs the full credit flow per turn (reserve, settle from token usage and `model_prices`, refund on failure). Haiku by default; Sonnet when the message asks for planning. Without `ANTHROPIC_API_KEY` (or with `CHAT_MOCK=1`) it streams the demo's replies and charges the estimate, so the flow is testable at no cost.

## D28. Local Edge Functions behind a TLS-re-signing proxy
- **Question:** the local edge runtime couldn't download npm packages in the build sandbox ("invalid peer certificate").
- **Chosen:** `scripts/dev/warm-functions-cache.sh` fills the runtime's cache from a Deno 2.1.4 container that trusts the proxy's CA. Not needed on a normal machine or on hosted Supabase.

## D29. Where and how approved actions are carried out
- **Chosen:** the executor is a deterministic module in the agent service (`agent-service/src/executor/`), polled by the same worker loop (approvals first). `decide_approval` queues approved actions (`execution_status = 'queued'`); the executor claims them with `FOR UPDATE SKIP LOCKED`, re-checks the rules, charges the approval's credits through its own run (reserve → `settle_run_credits`), calls the provider, and records the result on the approval and in activity. Provider failures are refunded and retried once; rule failures are blocked with no charge and explained in chat.

## D30. Executor rules
- **Chosen:** checked again at execution time, whatever was approved: the claims check; ad budgets never over their hard cap or the platform maximum (£100/day); outreach batches never over 50 recipients; and the founders' own settings as escalation rules: an ad budget over the "Ad change alert (£)", an outreach batch over the "Outreach volume alert", or any publishing when "Ask before publishing" is on must have been approved by a founder, not a mentor. Where founders differ, the strictest setting wins.
- **Why:** the settings existed but nothing read them (STATUS B13). Using them to decide who may approve keeps every action approved while letting mentors handle routine work.
- **Change it:** limits in `DEFAULT_LIMITS` (`agent-service/src/executor/rules.ts`); the founder rules in `checkRules`.

## D31. Cohort headroom counts when approving
- **Chosen:** `decide_approval` now accepts an approval the balance plus the cohort pool's headroom can cover, matching what `reserve_credits` will actually allow.

## D32. NO-GO notes
- **Chosen:** `decide_approval` takes an optional note; it's stored on the approval and shown in the agent's company memory under "Recently declined", so Sol doesn't propose the same thing again unchanged. The app doesn't ask for a note yet.

## D33. Keep going companies
- **Chosen:** `companies.entry_path` (start_up | keep_going). Keep going companies are created at Grow with the four earlier gates marked `imported` (a new gate status), their website as the live URL, and their socials and Google Business link stored on the company. Their safety approvals (voice, response policy) come in Phase 11.
- **Onboarding** asks the path first. Keep going adds: website and socials, a contacts CSV (imported with `import_contacts`, deduplicated by email) and pasted past emails (saved as `voice_sources`, readable only by founders and teammates) with Sol's first read of the voice (`src/lib/voice.ts`, rule-based until the Phase 11 skill runs).

## D34. Stage-aware HQ
- **Chosen:** `dashboardCards()` picks the six HQ cards: Start up at Idea or Evidence sees Evidence instead of Vehicle; Start up from Build sees the original six; Keep going sees GO / NO-GO, Leads, Inbox, Response times, Campaigns (the Channels card until Phase 15) and Telemetry, and no flight plan arc. A saved layout is used only when it has the same cards as the company's dashboard.

## D35. Customers department
- **Chosen:** `/customers` with Inbox (conversations waiting for a reply), Contacts (moved from Run, with CSV import) and Feedback (empty until Phase 16). Run links to it.

## D36. Voice and policy model
- **Chosen:** voice profiles are versioned rows (never edited in place) with one `approved` per company enforced by a partial unique index; proposals sit as `proposed` until decided. The response policy is one row per message category with `auto_send | draft | escalate`. Every company starts with a default voice, `draft` for everything, and `escalate` for refunds and legal threats (a check constraint, so no RPC or service-role bug can loosen it). The disclosure can be reworded but not removed.
- **Why:** SPEC G: the voice never changes silently, auto-send is off by default, and money and legal always reach the founder.

## D37. Reply rules live in the executor
- **Chosen:** the executor (not the prompt) blocks auto-sending for always-escalate categories and for triage flags (money, legal, safety, vulnerable, data request, unverified claim); allows auto-send only when the category is set to `auto_send`, the voice has been approved beyond the default and the policy has been reviewed; and appends the disclosure to Sol-sent replies (and to approved ones while "also add it to replies I approve" is on). Phase 14 feeds it.

## D38. Adopting a voice is an approval
- **Chosen:** the agent's voice proposals become an `update_voice` approval (0 credits) shown on the GO / NO-GO card and the Voice tab. GO runs through the executor, which calls `adopt_voice_profile`; NO-GO declines the proposal (a trigger). A founder's own edit is saved directly as a new approved version, since it's their decision.

## D39. Capture schema
- **Chosen:** one `captures` row per note, debrief, transcript or recording, with how participants were told (`own_voice`, `participants_informed`, `platform_transcript`; meetings can't be added without one of the last two). `transcripts` hold text and speaker segments. Sol's findings are `extracted_items` (decision, action, idea, question, commitment, feedback, memory_fact, claim) with owner, due date, department, confidence, sensitivity, quote and timestamp, and they stay `pending` until the founder accepts. Feedback and memory facts got their own small tables now; Phase 16 extends feedback.
- **Why:** SPEC P's pipeline and its rule that nothing is created until accepted.

## D40. Routing accepted items in the database
- **Chosen:** `private.route_item` does the routing in one transaction for the RPCs and for auto-accept, so a half-routed item can't happen. Sol actions become a Sol task and a queued job only if credits allow (otherwise the task waits); actions with no owner or date can't be accepted until the founder fills them in; sensitive items need an explicit "file it anyway"; facts become an approval, never a silent memory write; and for Start up companies an idea becomes an untested assumption with a standard evidence plan.

## D41. Matching against what exists
- **Chosen:** in `propose_extraction`, before saving: an action matches an open task when the Jaccard similarity of their meaningful words is at least 0.5 (it then updates that task's due date instead of creating one); a named person links to a contact only on an exact full-name match or a first name that only one contact has. The skill also asks the model to word matches like the existing task. Pure functions in `src/lib/capture.ts`, shared with the demo.
- **Why:** cheap, predictable and testable; it errs towards creating a new item over merging two different ones.

## D42. Transcription is part of the run
- **Chosen:** a recording's transcription happens inside its `capture_process` run, so the estimate (extraction plus the started minutes at `credit_config.transcription_usd_per_minute`) is reserved up front, the provider's cost is settled with the model cost, and a failure refunds both. Audio is deleted from storage as soon as it's transcribed unless the founder keeps it (up to 90 days; the worker purges expired audio every minute).

## D43. Who sees captures
- **Chosen:** captures, transcripts, items, ideas, promises and feedback are readable by founders and teammates only. Mentors see an item only when it's an accepted action or decision a founder has shared; viewers and admins see none of it. Memory facts are readable like other company documents. Memory approvals must be given by a founder.

## D44. The mic records a voice note
- **Chosen:** holding the mic on the Ask Sol bar records a voice note that goes through the capture pipeline (transcribed by the configured provider, then a "From your note" card), rather than dictating into the chat box with the browser's speech recognition.
- **Why:** browser speech recognition sends audio to the browser vendor, outside our UK/EU provider and consent records (SPEC M), and doesn't work in every browser. In the demo, and where recording isn't available, the mic opens Debrief to type.

## D45. Short links and their domain
- **Chosen:** codes are 8 characters from an unambiguous alphabet, made from `gen_random_uuid()` bytes. The canonical short link is the public `link` Edge Function (a real 302, works without the app loaded); the app's `/l/<code>` route does the same for the demo. A branded short domain is a purchase, so it's in HANDOFF 4 behind `VITE_SHORT_LINK_BASE`.
- **Why:** no cost or DNS needed now, and moving to a short domain later is a proxy rule and one setting, with old links still working.

## D46. Attribution without cookies
- **Chosen:** a link to one of our hub pages or forms carries `l=<code>` with its UTM tags; the form sends that code with the submission, so the lead is tied to the link, its channel and campaign. Leads without one count as "direct". Cost per lead uses the spend the founder enters on a link (pounds and credits) until campaigns (Phase 15) carry spend.

## D47. What anonymous visitors can call
- **Chosen:** exactly five functions: the progress page, `get_hub`, `get_form`, `follow_link` and `submit_lead`. They return only what the founder published and never read back personal data; submissions are validated, rate-limited per person and per form, and a hidden field catches simple bots. The coverage test pins the list.

## D48. Cookie consent on public pages
- **Chosen:** hub pages set no cookies. A small banner asks before any analytics; the choice is kept in local storage (strictly necessary), and `analyticsAllowed()` is what Phase 7's PostHog must check before loading.

## D49. Consents as a history
- **Chosen:** each change is a new `consents` row (updates refused by a trigger; deletes allowed so erasure requests work), and `current_consents` shows the latest per contact, channel and purpose. A form records a service consent on legitimate interests (to reply) and the marketing opt-in separately; leaving the box unticked never cancels an earlier opt-in, and the team can record an opt-out but not an opt-in (PECR: it must come from the person, or a confirmed soft opt-in in Phase 14).

## D50. Stripe stays in test mode
- **Chosen:** the billing functions refuse `sk_live_` keys and `livemode` events unless `STRIPE_ALLOW_LIVE=1`, and the app hides payments unless `VITE_BILLING_ENABLED=true`. Without a key, `BILLING_MOCK=1` applies purchases directly so the whole flow can be tested locally.
- **Why:** AUTONOMOUS-RUN's hard limit on real money; switching to live is a deliberate owner step.

## D51. No Stripe SDK in the Edge Functions
- **Chosen:** Checkout and Portal sessions are two form-encoded `fetch` calls, and webhook signatures are verified with WebCrypto (HMAC-SHA256 over `t.payload`, 5-minute tolerance, constant-time compare, any `v1` matches). The event-to-action mapping is pure TypeScript shared with vitest.
- **Why:** the edge runtime's npm downloads are fragile here (D28), the surface we use is small, and pure functions are easy to test.

## D52. Idempotency in two layers
- **Chosen:** `stripe_events` records each event id and `apply_billing_event` refuses to apply one twice; each grant also carries `stripe:<checkout session or invoice id>` as its ledger idempotency key, so even two different events for the same payment grant once. Failures are recorded and answered with a 500 so Stripe retries.

## D53. When credits are granted
- **Chosen:** subscriptions are granted on `invoice.paid` (each month, plan bucket, expiring at that period's end), not on the checkout, so renewals and the first month work the same way; one-off products on `checkout.session.completed` when `payment_status` is `paid`. Subscription changes update `subscriptions` and the company's plan.

## D54. Real providers need two keys turned
- **Chosen:** a provider is real for a company only when the platform has its key (agent-service env) and the company's founder has switched it on (`integration_settings`). Otherwise the mock is used. Per-company secrets (Ayrshare profile keys) live in `integration_secrets`, readable only by the service role. The worker reports which platform keys exist so the app can say "Not set up yet".
- **Why:** PHASES asks for per-company flags so each company can stay mocked; this also means deploying keys can't switch anything on by itself.

## D55. Marketing email and PECR
- **Chosen:** outreach is sent one recipient at a time so each email carries its own unsubscribe link (an HMAC of company and address) and `List-Unsubscribe` / one-click headers; the unsubscribe function records a withdrawn consent at once; the executor skips anyone whose current marketing consent is withdrawn and refuses real marketing email if the signing secret isn't configured. Consent checks before campaigns (who may be emailed at all) come with Phase 14 imports and Phase 15 campaigns.

## D56. One PostHog project, tagged by company
- **Chosen:** the platform has one PostHog project (EU); hub pages send `$pageview` and `signed_up` with `company_slug`, only after the visitor allows analytics, using PostHog's capture API (no SDK or cookies). The worker queries each company's daily numbers with HogQL. Platform keys are used rather than per-company PostHog accounts.

## D57. The scheduler lives in the agent worker
- **Chosen:** every minute the worker computes what's due and claims each firing with `claim_schedule` (a unique index on kind, company, item and period) before queueing the job, so restarts and extra workers never double-fire. No pg_cron.
- **Why:** the worker already holds the service role and runs continuously; one clock in TypeScript is easier to test than SQL schedules, and the unique index gives the same guarantee.

## D58. UK time for schedules
- **Chosen:** schedules are computed in Europe/London with `Intl` (so 07:00 stays 07:00 across BST), by a pure module (`src/lib/schedule.ts`) shared by the worker and the app. A routine that was missed (worker down) runs when the worker is back, the same day (or the same week for weekly ones).

## D59. Auto Mode is a capped run of steps
- **Chosen:** a session (1 to 8 hours, a cap the balance can cover, one at a time) is advanced by the scheduler one `auto_mode` job at a time; each step may reserve only what's left of the cap; the session ends when time or cap runs out, and Sol posts what it did. Stopping prevents new steps; the current one finishes. The cost shown before starting is the cap.

## D60. The nightly loop
- **Chosen:** opt-in per company with a nightly credit cap (default 300 when switched on). The scheduler picks the task deterministically (Sol's open tasks; key tasks for the current stage, then overdue, then soonest due) and the run works on it, proposing anything external for the morning.

## D61. No Batch API for now
- **Chosen:** overnight work runs as normal agent runs. The Claude Agent SDK runs multi-turn tool loops, which the Message Batches API can't serve; batching only fits single-call jobs (e.g. a brief written from precomputed facts), which can move to batches later without changing the scheduler.

## D62. Credit expiry uses the database clock
- **Chosen:** the scheduler only decides that expiry is due; `expire_credits` always runs with the database's `now()`. Found when a test clock in the future expired real credits.

## D63. Error monitoring in our own database
- **Chosen:** an `error_events` table fed by every part of the system and read by platform admins in the app, rather than an external service now. Recording never throws. Sentry or similar can be added later without changing callers.
- **Why:** no new account or data processor needed (HANDOFF rules), and errors sit next to the runs and companies they concern.

## D64. What "reconciliation" compares
- **Chosen:** each run's SDK-reported cost (`agent_runs.cost_usd`) against Anthropic's own usage report for the organisation, priced with `model_prices`, per day and model; mock runs excluded. A gap means token accounting or prices drifted; the invoice itself is the final check.

## D65. Rate limits as insert triggers
- **Chosen:** fixed-window counters keyed by person and action, enforced by `before insert` triggers on the tables behind costly or abusable actions (agent jobs, chat, recordings, links, examples), so every path is covered whichever RPC or function inserts. The service role is exempt. Limits are generous for real use and documented in SECURITY-REVIEW.md.

## D66. The inbox pipeline is two jobs
- **Chosen:** triage (smallest model) and drafting (mid-tier) are separate jobs, because a run uses one model and SPEC M routes them differently. The policy decision is code (`decideMode`, mirroring the executor's hard rules), not the model's choice; the model only classifies. Processing starts only within a daily budget the founder sets (default 0, so nothing spends credits until they choose), with a "do it now" button per message.

## D67. A refused automatic reply becomes a draft
- **Chosen:** when the executor's `checkAutoSend` refuses an automatic reply (voice not approved, policy not reviewed, a hard rule), the approval goes back to pending with the reason and the founder is told, rather than ending as "blocked".
- **Why:** the customer still needs an answer; the rules decide who sends it, not whether there's a reply.

## D68. Imports and PECR
- **Chosen:** a contact imported with an opt-in needs evidence (a date or source) to count as consent; a soft opt-in counts only for customers and only when the founder confirms the conditions; everyone else is recorded as "not given" (service only), and a Stay legal task explains what to do. Never inferred from a "subscribed" column alone without evidence.

## D69. CAP Code checks on campaign copy
- **Chosen:** a small rule set on top of the claims check for promotional copy: "free" only with no catch (CAP 3.23), urgency and discounts need a stated end (CAP 8.17), comparisons must be verifiable (CAP 3.33). A flagged asset is refused at proposal, so Sol rewrites it before it reaches the founder. Deliberately conservative: false positives cost a rewrite, false negatives cost a complaint.

## D70. Campaign email is consent-only
- **Chosen:** a campaign email is addressed only to contacts whose current marketing permission is "granted" (consent or soft opt-in, D68). With none, no email asset is drafted and Sol says why. PECR.

## D71. Ads in campaigns are exported, not launched
- **Chosen:** Sol drafts ad copy with its tracked link and marks it "exported" for the founder to paste into the ad platform. Direct ad control is Phase 19, flagged and off (AUTONOMOUS-RUN hard limit on spending money).

## D72. Only a founder approves a campaign plan
- **Chosen:** the plan approval (`approve_campaign`) is founder-only in the executor, like budgets, because it commits the credit budget and starts outward-facing work. Each asset is then approved as usual.

## D73. Feedback requests are opt-in on both sides
- **Chosen:** the founder switches automatic requests on (off by default), and a request goes only to a contact whose current marketing permission is "granted", at most once every 90 days, as a marketing email (unsubscribe link, opt-outs skipped) that waits for a GO. Triggers: a lead marked won, or a booking enquiry answered, a set number of days before (default 2).
- **Why:** SPEC says "opt-in"; ICO guidance treats customer-satisfaction emails as direct marketing when they promote anything, and the safe reading is to treat them as marketing. A manual request from a contact's timeline follows the same rules.

## D74. Themes are computed, not stored
- **Chosen:** themes come from a small keyword list (`themesFor` in `src/lib/listening.ts`) applied wherever the text is read (Grow, the brief), rather than a column filled at triage. Sentiment uses triage where it ran, otherwise the stars or the triage rules.
- **Why:** anonymous feedback can't run TypeScript at insert time, a SQL copy would need parity tests, and recomputing lets the list improve without a backfill. A model-written summary can replace it later.

## D75. Public replies always wait for a GO
- **Chosen:** replies to comments and reviews are a separate action (`reply_public`) that is never sent automatically, whatever the response policy says. The executor treats an undecided one as blocked.
- **Why:** a public reply can't be unsent from people's view and carries more reputational risk than a private email; the policy's auto-send was designed and tested for email.

## D76. Listening uses the company's own Ayrshare profile
- **Chosen:** comments are read only for posts Sol published through Ayrshare (their ids are known), and reviews from the linked Google Business Profile. No broad keyword listening, mentions or DMs (SPEC K, and their APIs need separate access and costs).

## D77. Bot emails: a GO each time, or wording approved once
- **Chosen:** two approval levels. "Ask me before every email" (the default) makes each email a pending approval. "Send with the wording I approve now" lets the executor send the bot's emails as already approved by the founder who approved that wording, after it passed the claims check; any change to the wording returns the bot to a GO for every email. Tasks and summaries are internal and need no GO.
- **Why:** SPEC L asks for an approval level per bot, and rule 4 (agents propose, the executor acts) still holds: the founder approves the exact text, the deterministic executor sends it, and it re-checks claims, consent and its rules each time.

## D78. Bots are deterministic and capped per week
- **Chosen:** the engine fills templates rather than asking a model to write, so a bot costs only its actions (5 credits an email, through the usual reserve and settle at execution). Each bot has a weekly credit cap (default 50); a step that would go over is skipped with the reason and tried again by the next enrolment.
- **Why:** predictable cost and behaviour for routine follow-ups. Sol-written personalisation can be added as a step kind later, with its own estimate.

## D79. Which emails need consent
- **Chosen:** each email step is marked service or marketing in its template, and that can't be edited. Service steps (replying to an enquiry, welcoming a new customer, an invoice reminder) go to the contact; marketing steps (a second follow-up, tips, win-backs) only to contacts with recorded marketing permission. Opt-outs are always respected by the executor.
- **Why:** PECR; replying to someone's own enquiry and transactional messages aren't direct marketing, follow-ups and promotions are.

## D80. Invoice reminders wait for Stripe Connect
- **Chosen:** the template is listed with "Needs Stripe" and `update_bot` refuses to switch it on. Reading a company's invoices needs Stripe Connect (or the company's own key), which is an account and onboarding decision for the owner (HANDOFF 9).

## D81. How the notetaker asks and announces
- **Chosen:** every meeting is off until the calendar's owner or a founder switches it on, for that meeting or its whole series (future meetings in the series are opted in as they sync). Sol joins only meetings with a video link, under the name "Sol (notetaker for {company})", and posts in the meeting chat that it is recording and that anyone can ask the host for it to leave. The consent record on the capture is `bot_announced`.
- **Why:** SPEC P (no silent recording; default off; per meeting or per series) and UK GDPR transparency. Mentors still never see raw transcripts (Phase 12 rules apply to these captures).

## D82. Provider minutes go through the normal credit conversion
- **Chosen:** notetaker and call minutes are priced in USD in `credit_config` (from Recall.ai's pay-as-you-go rate and an estimate for Twilio UK) and added to the capture run's cost, so credits = cost × fx × markup ÷ credit value like everything else (rule 5), reserved and settled with the extraction. The job estimate shown includes them. A daily recorded-minutes cap (default 120, notetaker and calls together) stops the bot joining, or a call being recorded, past it.
- **Why:** one pricing rule, values in config, and refunds work as for any run if the platform fails.

## D83. A call past the daily cap isn't recorded
- **Chosen:** the caller is still put through (or told nobody can answer), but hears no recording notice and nothing is recorded.
- **Why:** the business shouldn't miss customers because of a cost cap; recording without the notice is never allowed.

## D84. Call recordings don't stay at Twilio
- **Chosen:** the agent service fetches the recording with the account's credentials only from Twilio's own host, transcribes it, then deletes it at Twilio unless the company keeps audio for a while. Only `mock:` recordings are accepted otherwise (local and tests).

## D85. Calendars are read-only, tokens server-side
- **Chosen:** Google `calendar.events.readonly` and Microsoft `Calendars.Read`; refresh tokens in `calendar_tokens`, which only the service role can read; the OAuth state is signed and expires in ten minutes so a callback can't attach a calendar to someone else's company.

## D86. Phase 19 is built switched off, on a mock
- **Chosen:** build the data model, approvals, caps, spend sync and UI for paid ads, behind two switches that default off, with a mock provider; don't build the Meta and Google adapters.
- **Why:** the run's instructions are to build through the final phase, PHASES says not to start until there are real customers and platform approval is confirmed, and AUTONOMOUS-RUN forbids spending money. A switched-off foundation satisfies all three; the adapters need developer access only the owner can apply for (HANDOFF 12).

## D87. Two caps, and pausing needs no GO
- **Chosen:** a launch must be within the account's daily hard cap (and the platform's £100 a day limit); every ad pauses automatically when the month's spend reaches the monthly cap, and the founder is told. A founder can pause an ad at once without an approval, because pausing only reduces spend; the agent service tells the platform on its next sync.
- **Why:** SPEC "every budget change needs founder approval; hard spend caps per company", with the safe direction kept frictionless.

## D88. Ad spend lives on the ad's tracked link
- **Chosen:** spend synced from the platform is written to the tracked link the ad uses (`tracked_links.spend_gbp`), so the existing attribution (Phase 13) shows cost per lead and per customer for ads without a separate report.

# Crew planning (9 Nov 2026)

Decisions taken while writing `docs/CREW-PHASES.md` from `docs/CREW.md`. Approved by the owner on 9 Nov 2026 with the answers recorded in CREW-PHASES ("Owner's answers"); D95–D98 are revised below to match and D99–D104 are new.

## D89. Crew members are job owners, not SDK subagents
- **Question:** CREW.md describes "Sol's pillar subagents", but the worker runs one agent per job and `agent_runs.pillar` is only a label.
- **Chosen:** each job is run by one crew member (`agent_runs.agent_id`), whose identity, style, skills and caps shape that run's workspace. No Agent SDK subagents.
- **Why:** keeps one run = one reservation = one settlement (CLAUDE.md rule 3) and the existing gate and audit hooks unchanged. Pillar leads (Growth) can use subagents later.
- **Change it:** add subagent definitions to the runtime in `agent-service/src/runtime/claude.ts`; the data model doesn't change.

## D90. A separate enum for crew grouping
- **Question:** the `pillar` enum has no Customers, Sol (HQ) or the meta crew, and is used by tasks, job types and capture routing.
- **Chosen:** a new `crew_pillar` enum (`hq`, `build`, `grow`, `customers`, `run`, `legal`, `raise`, `meta`) for agents only; `pillar` is untouched.
- **Why:** adding `customers` to `pillar` would change department routing for tasks and extracted items, which is outside this work.
- **Change it:** add `customers` to `pillar` later and map; the crew enum can stay.

## D91. How existing runs are attributed
- **Chosen:** backfill `agent_runs.agent_id` from the job's type through `job_types.default_agent`; if the company doesn't have that agent, a named fallback (e.g. campaigns → Nova), else Sol. Executor charging runs go to the agent that proposed the approval. History isn't re-attributed when a plan later unlocks the "right" agent.
- **Why:** every run gets an owner without inventing work for agents the company never had; Sol did that work before the crew existed.
- **Change it:** the mapping table in CREW-PHASES Phase 20; re-running the backfill is a one-line update per job type.

## D92. A global catalogue and a per-company copy
- **Chosen:** `agent_catalogue` (global, like `bot_templates`) holds the built-in crew; `agents` holds each company's copy, which the founder can adjust within the catalogue's limits.
- **Why:** the same pattern as bots (Phase 17); custom agents and plan changes are rows, not code.

## D93. Agents with no engine say so
- **Chosen:** catalogue agents whose work doesn't exist yet (e.g. Penn without accounting software) have status `standing_by` and show what they need. They show no outcome numbers and do no runs.
- **Why:** CREW.md's first rule is "outcome, not activity"; a card with invented numbers would break the trust the crew is meant to build.

## D94. Outcomes are counted from activity events
- **Chosen:** `activity_events` gains `agent_id` and `outcome`; the code that causes an outcome (the executor, tools, `submit_lead`, voice adoption) writes the event, and `crew_stats` counts them. Outcome keys are a fixed list, so no metric definition runs dynamic SQL.
- **Why:** one audited source for the card, the briefing and the equivalent-cost estimate, and outcomes that happen without a run (a lead form) still count.

- **Superseded by D111** (outcomes are computed from the records themselves, not written as events).

## D95. Briefing headline and equivalent hiring cost
- **Chosen:** the headline uses the current gate's headline metric, the countdown and the 90-day goal text (the goal isn't numeric today). Spend comes from `credit_ledger`. The equivalent hiring cost is outcomes × `minutes_per_outcome` (catalogue) × `crew_config.hiring_rate_gbp_per_hour` (default £15.00, a placeholder), shown as an estimate with its workings, founder-only.
- **Change it:** the rate in `crew_config`; minutes per outcome in the catalogue, from pilot measurements.

## D96. Start levels
- **Question:** CREW.md says new agents start in draft mode, but its tables give many agents L2 or L3; SPEC G says auto-send is off until the founder turns it on.
- **Chosen:** a new agent's level per action type is the lowest of CREW.md's start level, the action type's ceiling, and L2 for any external action. L3 at the start only for internal actions (scoring, tagging, flagging). On migration, existing companies keep today's behaviour: external actions at L2, and reply categories the founder already set to auto-send at L3.
- **Why:** nothing that works today changes; nothing external becomes automatic without the founder; L0 stays available as a choice rather than slowing every new company's first week. Confirmed by the owner (customer-facing actions start at L2); CREW.md now states the rule.
- **One-time exception (owner, 9 Nov 2026):** existing companies that had already switched a reply category to auto-send keep Tilly's `reply_inbox` at L3 without the 7-day L0 period D101 otherwise requires before a first L3. It's done once by the Phase 20 migration (`private.keep_auto_replies`) and logged in `agent_autonomy_events` with the reason "one-time exception to the 7-day simulation rule". New companies never get it.
- **Change it:** the seeding rule in `private.seed_crew` and `sync_crew`.

## D97. A changed prompt or skill version means 7 days of L0 simulation (revised)
- **Chosen (owner's answer):** when an agent's `prompt_version` or `skills_version` changes, each of its action types at L1 or above runs a 7-day L0 simulation. To keep the work flowing, simulation runs *alongside* the normal path: L3 drops to L2 for the week, and each real proposal gets a shadow simulated item showing what the new version would have done unsupervised. After a clean week Sol proposes restoring the previous level.
- **Why:** the owner wants L0 whenever the prompt or skill changes; running it in shadow means a week of review without a week of nothing happening. The original proposal (drop to L2 only) is superseded.
- **Change it:** `SIMULATION_DAYS` in `crew_config` and the logic in `agent-service/src/autonomy.ts`.

## D98. Mentor holds can only be lifted by a mentor
- **Chosen:** a cohort mentor can hold an agent (one action type or all) at L2 or below; the founder can't promote above it or lift it; a mentor of that cohort or an admin can.
- **Why:** a hold the founder can undo isn't oversight. Confirmed by the owner, who added: every hold carries a reason the founder can see; the founder has a "Request release" action that notifies the cohort's mentors; and holds end automatically when the company leaves the cohort (a trigger on `cohort_companies`).

## D99. Per-pillar hiring rates, all £15.00, labelled estimate
- **Chosen (owner's answer):** `crew_config.hiring_rates` holds an hourly rate per crew pillar, all £15.00 for now. The equivalent hiring cost sums each pillar's outcomes × `minutes_per_outcome` × its rate and is labelled ESTIMATE wherever it appears. `minutes_per_outcome` uses the low end of a plausible range, so the figure understates rather than flatters.
- **Change it:** the rates in `crew_config`; minutes in `agent_catalogue`, replaced with pilot measurements.

## D100. Crisis hold
- **Chosen (owner's answer):** `company_automation.crisis_hold`, a founder switch. Sol can propose it (a `crisis_hold` approval) on a spike in negative mentions, reviews or complaints, or a legal threat. While on: scheduled public posts pause (still scheduled, not published), every reply drops to an L1 draft, and the founder gets a reminder in the briefing and chat each day. It never expires; only a founder turns it off.
- **Why:** CREW.md caps public statements in a crisis but didn't define one; a switch the founder owns is simple and auditable.

## D101. 7 days of L0 before a first L3
- **Chosen (owner's answer):** an action type can only be promoted to L3 for the first time after 7 days of L0 simulation without a "Wrong". When the L2 → L3 thresholds are met, the shadow simulation starts; the promotion is offered when the week is clean. Later promotions back to L3 (after a demotion) follow D97 if the version changed, otherwise the normal thresholds.

## D102. The Crew card replaces Overnight burn on HQ
- **Chosen (owner's answer):** the HQ grid's Overnight burn card is replaced by a Crew card (Phase 21); saved layouts get Crew in its place; overnight and month-to-date spend move into the morning briefing (Phase 22). The low-balance banner stays.

## D103. Standing-by agents show a call to action
- **Chosen (owner's answer):** `agent_catalogue.needs` is structured (`label`, `action`, `route`) so a standing-by card says what to connect and has a button to where it's connected. It never shows numbers, not even zeros.

## D104. Branches for the crew phases
- **Question:** CLAUDE.md asks for `phase-N-short-name` branches; this session may only push to `claude/stoic-ptolemy-j5zxw1`, and PR #4 (the first plan) is already merged into `main`.
- **Chosen:** as in D1, phase branches exist locally and the designated branch is restarted from `main` for each piece of work that goes up as its own PR. The revised plan goes to `main` by PR before Phase 20 starts.

## D105. Agent budget caps never shrink existing work
- **Question:** CREW.md's credits per run are lower than some job caps already in use (Nova 50 against `social_post`'s 120; Sol runs Auto Mode at 1,200), and it gives a monthly cap for only one agent.
- **Chosen:** an agent's per-run cap is the higher of CREW.md's upper figure and the largest cap of any job type it runs, so attaching jobs to agents can't lower a reservation. Monthly caps start empty for every agent (no agent cap; the balance still limits spending); founders set them from Phase 21. CREW.md's Zara example (2,000 a month) was illustrative and isn't used (owner, 9 Nov 2026). Caps are enforced in the worker: a run reserves at most `min(job cap, agent per-run cap, agent month cap − credits this month)`.
- **Why:** an invented monthly cap could quietly stop a busy company's inbox or content; leaving it to the founder keeps behaviour unchanged until they choose.
- **Change it:** `budget_per_month_credits` in `agent_catalogue` (new companies) or `agents` (one company).

## D106. Autonomy history is insert-only by privileges, and cascades with its company
- **Chosen (revised with the owner):** `agent_autonomy_events` is protected by privileges, not a trigger: no role (service role included) is granted UPDATE, DELETE or TRUNCATE; the service role may only SELECT and INSERT. A foreign-key cascade doesn't check the caller's privileges, so deleting a whole company still removes its history. Tested both ways in `24_agents.test.sql`.
- **Why:** a trigger would also fire on the cascade and block deleting a company, and every company has seed history from day one. The credit ledger keeps its trigger and `on delete restrict`, because money history must outlive a deleted company.

## D107. Shield runs updates to policy documents
- **Chosen:** `document_update` jobs go to Sol, except when the target document's title mentions privacy, terms or cookies, which go to Shield (`public.agent_for_job`). Shield is therefore an active Starter agent rather than standing by.
- **Change it:** the pattern in `agent_for_job`.

## D108. Which agents are "active" today
- **Chosen:** `agent_catalogue.engine` is true only where the platform already does the agent's work: Sol, Iris, Eve, Nova, Echo (the executor publishing approved posts), Penny (lead forms), Tilly, Clara, Shield, Mira, Lumen, Rhea, Dex (from failed runs and errors, Phase 21) and Mo (approved memory facts). Everyone else is `standing_by` with a `needs` call to action.
- **Open:** for many standing-by agents there is nothing the founder can connect yet (accounting, GitHub, web research, a deals pipeline). Their `needs` says so plainly with no button; where a manual alternative exists (Settings integrations, Routines, Raise) the button goes there.

## D109. agent_runs.agent_id: nullable while writers changed, then required
- **Chosen:** the Phase 20 migration adds the column nullable and backfills it. Once the agent service, the chat function and the executor record it (all three in Phase 20), `20261110100200_agent_runs_agent_required.sql` makes it NOT NULL. A before-insert trigger fills it for any writer that still leaves it out (an older worker during a rollout, seed data, tests) by the backfill's own rules, and refuses an agent from another company. The foreign key becomes NO ACTION (checked at the end of the statement), so deleting a company, which removes its runs and its agents together, still works.
- **Deploy order:** apply all three Phase 20 migrations, then deploy the chat function and the worker. The trigger covers the gap.
- **Change it:** drop the trigger once every writer has been live for a while; NOT NULL then catches any new writer that forgets.

## D110. Local testing without Docker
- **Question:** this build sandbox has no Docker, so `supabase start`, `supabase gen types` and the agent service's integration tests (which talk to the local Supabase API) can't run.
- **Chosen:** the database is tested on plain Postgres 16 with `scripts/db/test-local.sh`, which already stubs Supabase's `auth` schema (`auth.uid()`, `auth.jwt()`, `auth.role()` from `request.jwt.claims`) and the `anon`, `authenticated` and `service_role` roles with Supabase's default grants, so the RLS tests act as real users. Types for new tables are written by `scripts/db/gen-table-types.py` from that database in the generated format (checked byte-for-byte against existing blocks). The demo catalogue is generated by `scripts/db/gen-crew-catalogue.sh`. Agent-service logic that needs no database is unit-tested here; the database-backed tests (`agent-service/test/crewRuns.test.ts` and the existing suite) are written but **not run in this sandbox**.
- **Before production:** re-run every RLS and agent-service test on a Supabase dev branch (or `supabase start` locally), and regenerate types with `npm run db:types`, before applying to the London project.

## D111. Outcomes are counted from the records they describe (replaces D94)
- **Chosen:** `private.agent_outcomes` counts each agent's outcome from the table it describes (published posts from executed approvals, leads from `leads`, facts from `memory_facts`, and so on), by a fixed list of outcome keys, so no metric runs dynamic SQL. Agents without a specific source count their finished runs. `crew_stats` returns all-time and this month (from the 1st, UK time).
- **Why:** writing outcome events from a dozen writers (the executor, tools, public RPCs) would be easy to miss in one place and would start every count at zero; counting the records themselves covers history and can't drift.
- **Change it:** add a `when` branch in `agent_outcomes` (and the demo's `demoCrewStats`) for a new outcome key.

## D112. Mentors and viewers see the crew's figures
- **Chosen:** `crew_stats` is readable by anyone who can read the company (members, cohort mentors, admins). It returns counts only (e.g. "12 leads captured"), never the records, so mentors don't see leads, messages or memory that are founder/teammate-only (D43). Only founders change caps or pause agents (`update_agent_settings`).
- **Why:** CREW.md: "mentors see each company's crew roster, stage, health and credit use".

## D113. A crew card's level badge
- **Chosen:** the badge shows the highest level among the agent's external or customer-facing actions; only an agent with no external actions shows its internal level. Tilly shows L2 (her replies), not L3 (her triage). The sheet lists every action type.
- **Why:** the founder's question is "does this agent act outside the company on its own?"; an internal L3 shouldn't suggest it does.

## D114. "Waiting for you" on the roster counts approvals
- **Chosen:** Sol's line counts the pending approvals from the crew's runs, the same unit as each card's "Waiting for you · 3", not the number of agents waiting.

## D115. Equity history is insert-only once recorded (Phase 25)
- **Chosen:** `equity_events` start as drafts, which founders can delete. `record_equity_events` records a batch at once after checking that nobody would hold fewer than zero shares of any class at the end of any day. A trigger refuses any update or delete of a recorded row unless it arrives from a foreign-key cascade (deleting the company), so even the table owner can't edit history. A mistake is corrected with a reversal that takes the original's date: the error vanishes from every "as at" view and both rows stay in the history. The cap table is always computed from events (`cap_table_as_at`; `src/lib/equity.ts` in the app), never stored.
- **Why:** the same reasoning as the credit ledger (D15): an auditable history, and "as at any date" for free. A cap table that can be silently edited is worthless in diligence.
- **Change it:** never allow updates; add new event kinds (subdivision, conversion) in Phase 26 by extending `private.equity_deltas` and `equityDeltas` together.

## D116. Only founders see the cap table
- **Chosen:** share classes, stakeholders and equity events are readable and writable by the company's founders only. Teammates, viewers, mentors and admins can't read them, and `cap_table_as_at` refuses them (the service role may call it, for agents later). The Equity tab tells non-founders why it's empty.
- **Why:** holdings are personal and commercially sensitive. Mentors and university TTOs get scoped views in Phase 30, not the raw table.

## D117. SH01 deadlines come from recorded allotments
- **Chosen:** recording an allotment adds a statutory "File SH01 (return of allotment) …" item to Stay legal, due one calendar month after the allotment date (clamped to the month's end), one per date for that company. Subscriber shares taken on incorporation (`on_incorporation`) get none: they're in the IN01 statement of capital. The deadline is from memory of the Companies Act 2006 s555 rule as of mid-2026; verify before launch (docs/CAP-TABLE-DATA-ROOM.md section 7).

## D118. Numbers in equity
- **Chosen:** share counts are `bigint` (numbers in the app, safe to 2^53); prices and nominal values are pence in `numeric(24, 8)`, so a £0.0001 nominal is 0.01. The app enters prices in pounds per share and converts. Percentages are display-only.

## D119. Options and convertibles never change ownership on their own (Phase 26)
- **Chosen:** schemes, grants and instruments are records beside the cap table. Exercising options or converting an ASA, loan note or warrant adds an allotment draft linked to its grant or instrument (`equity_events.option_grant_id`, `instrument_id`); only recording it changes who owns shares (D115). "Exercised" and "converted" are worked out from those linked allotments, never stored, so a reversal undoes them too. Lapses are recorded on the grant and return options to the pool; a pool can grow but never shrink below what's granted. An EMI grant adds a statutory "Notify HMRC …" item due 6 July after the end of the tax year (5 April) of the grant (from memory as of mid-2026; verify before launch).

## D120. How the round modeller and waterfall count
- **Chosen:** the modeller works on the fully diluted total (issued, options held, the unallocated pool and warrants). The pool top-up and converting ASAs and loan notes come out of the pre-money, so new investors get exactly their raise at the round price; a convertible converts at the lower of its discounted round price and its cap price (cap ÷ pre-round fully diluted shares), with simple interest for loan notes. The waterfall is on issued shares only: preference classes get their multiple of what was paid for their shares, most senior first and pro rata within a tier; non-participating classes convert when that pays more. Both are labelled estimates. Saved scenarios keep inputs only, so they re-run on today's cap table.
- **Why:** this is the usual UK seed term-sheet treatment, and keeping the maths in the app (one tested module) means the demo and live show the same numbers.

## D121. Statutory figures live in a table with their source and the date they were checked (Phase 29)
- **Chosen:** SEIS, EIS and EMI limits are rows in `relief_limits` (key, label, value, unit, source, `verified_on`), readable by everyone signed in and changed only by a migration. The demo's copy is `RELIEF_LIMITS` in `src/lib/readiness.ts`. The EIS and EMI figures are the ones in force from 6 Apr 2026 (Budget 2025: EIS £10m a year, £24m lifetime, £30m/£35m gross assets; EMI £6m company options, £120m gross assets, 500 employees), checked against GOV.UK on 10 Dec 2026. The SEIS figures and the EMI £250k employee limit are marked not yet checked.
- **Why:** rule 5's reasoning for credit constants: figures change at Budgets, and a page that shows when a number was last checked is honest about it.

## D122. Readiness is a fixed list of checks, the same in SQL and the app
- **Chosen:** nine checks (board minutes for every allotment after incorporation, SH01s not overdue, SEIS within the company limit, SEIS issued before EIS, advance assurance when relief is planned, EIS within the 12-month limit, EMI grants notified, no convertible past its longstop, an email for every shareholder). `public.equity_readiness` serves the live app and Ada; `readinessChecks` in `src/lib/readiness.ts` is the demo's copy with the same keys and words. A recorded SEIS or EIS allotment adds a non-statutory reminder about the SEIS1/EIS1 compliance statement four months on.
- **Board minutes:** drafted from the day's recorded allotments into Documents (`save_equity_document`), with the usual resolutions and a TODO-LEGAL placeholder until the legal partner supplies wording.

## D123. Ada is switched on with one internal job
- **Chosen:** Ada runs `investor_readiness`: she reads `equity_readiness` and the cap table (`get_readiness_facts`) and saves a report to the "Investor readiness" document (`save_readiness_report`). Internal only, so no approvals; she never says shares qualify for relief. The pitch deck, financial model and data room parts of her catalogue summary wait for the data room phases.

## D124. University staff see terms and aggregates, never the cap table (Phase 30)
- **Chosen:** `institutions` and `institution_members` (roles `tto`, `programme_lead`, `viewer`), set up by platform admins (`create_institution`, `add_institution_member` by sign-up email). Cohorts link to an institution (`cohorts.institution_id`, backfilled by name). An institution's staff can read its companies' `spinout_terms`, `spinout_consents` and `institution_sharing`, and call `spinout_cap_summary` (the university's stake now and as agreed, founders' and others' shares, money raised, whether anti-dilution is still running) and `institution_portfolio` (stage, cohort, team size, pending consents, last activity). They never read `share_classes`, `stakeholders` or `equity_events` (D116 still holds). Fundraising totals appear in the portfolio only when the founders switch `institution_sharing.share_raised` on.
- **Consent:** founders request (`request_spinout_consent`) and can withdraw; only staff with the `tto` role give or refuse (`decide_spinout_consent`), with a note. Programme leads and cohort mentors can't decide.
- **Benchmarks:** Raise → Spinout compares the agreed stake with published guidance: 5–10% for software (USIT for Software, TenU, May 2024) and about 10–25% with no anti-dilution for other sectors (USIT guide 2023 and university policies such as Oxford's 20% and Southampton's 10%), labelled as context, not advice.

## D125. co-fndr links are optional, founder-controlled and off by default (Phase 31)
- **Chosen:** following the network brief's governance rule (the network must work without founderOS), founderOS only drafts requests and pushes them one way. A founder connects (`connect_network`) and picks exactly which fields go; only founders send (`submit_network_request`); disconnecting withdraws everything sent. The sync reads `network_outbox()` (service role only), which carries only the consented fields plus "This is not an offer or invitation to invest", and records co-fndr's answer (`record_network_sync`). The contract is in `docs/network/connect-api.md`; the sync itself is a mock until the owner sets up keys. The nav entry shows only when `VITE_NETWORK_ENABLED` is true, or in the demo.
- **FCA:** request text that advertises an investment (the phrases the network site blocks) is refused on save, in SQL and in the app.
- **Founder vesting and the co-founder agreement** aren't flag-gated: they're cap table features. Vesting covers at most a founder's recorded shares; the agreement is drafted into Documents with a TODO-LEGAL placeholder.

## D126. The studio allowance is ring-fenced, spent first by studio work and never rolls over (Phase S1)
- **Owner's decisions (10 Dec 2026):** Starter 300, Founder 1,000 and Growth 3,000 studio credits a month; paid plans only; unused allowance expires at the end of the month.
- **Chosen:** a `studio` credit bucket. A Stripe plan payment grants the plan's `billing_products.studio_credits` as a studio lot alongside the plan credits, expiring with them (idempotency key `…:studio`). `job_types.studio` marks studio work (social posts, campaign plans and assets, images and video; the Studio assistant's jobs later). `private.debit` takes a studio run's holds and usage from studio lots first, then the usual order; `private.company_lots` leaves studio lots out, so nothing else can spend them; `reserve_credits` counts the allowance only for studio runs. Release, settle, refund and expiry work per lot as before, so every lot gets back exactly what it gave.
- **Balances:** the general balance (`credit_summary.balance`, `company_credit_balance.balance`, the fuel gauge) leaves out rows on studio lots; the allowance shows as its own figure (`studio`, `studio_granted`, `studio_balance`). The ledger is still insert-only and each figure is still a sum of rows. The runner counts the allowance as available only for studio jobs.
- **Change it:** amounts in `billing_products.studio_credits` (and `STUDIO_ALLOWANCE` for the demo); which work counts in `job_types.studio` (and `STUDIO_KINDS`).

## D127. Product renamed from Gumption to cofounderOS
- **Question:** the owner asked for the "Gumption" name to go (11 Dec 2026).
- **Chosen:** `PRODUCT_NAME` is "cofounderOS", and every user-facing string, package name and the main docs follow it. Internal identifiers keep the old word: `localStorage`/`sessionStorage` keys (`gumption-theme`, `gumption-hq-layouts`, `gumption-company`, `gumption-cookie-choice`, `gumption-visitor`), the agent's MCP server name (`mcp__gumption__*`), the local Supabase `project_id`, test database names and the `in.gumption.test` test domain. Renaming those would reset saved settings and cookie choices and break tool allow-lists, for no visible gain. Applied migrations and history entries in STATUS are left as written. The founder network website's docs still say "founderOS"; that repo is separate.
- **Change it:** rename the storage keys with a read-old-then-write-new step (as `dawn-hq-layouts` was in Phase 1a) and rename the MCP server and every `mcp__gumption__` reference together.

## D128. Mission HQ restyled in co-fndr's Grove look
- **Question:** the owner found the design harsh and messy; they wanted it calmer, more elegant and easy to follow, while keeping the mission language and the existing cards, and pointed at co-fndr for fonts and style.
- **Chosen:** the tokens, type and shared components change; page layouts and wording don't. Warm paper, hairlines, 2–3px corners, no card shadows; Archivo text, Newsreader headings and numbers, IBM Plex Mono for times and dates; co-fndr green as the single action colour, amber for holds. `label-caps` keeps its name but becomes a sentence-case label, so every existing label calms down without touching each file. The HQ header gains a key-information strip (waiting for your GO, next-gate countdown, key metric, Sol right now). The flight plan's behaviour is unchanged (only its colours). Approved via a design-canvas mockup, 11 Dec 2026. DESIGN.md is rewritten to match.
- **Also:** HQ may now scroll down on a 1440×900 screen (the approved mockup does); `check:fit` now only fails on sideways scrolling or page errors.
- **Change it:** the tokens are in `src/styles.css`; the HQ strip is in `MissionHeader.tsx`.
