# Social and ads hub with an AI assistant: gap analysis and phases

Status: **approved 10 Dec 2026.** Decisions in section 4 are settled: 300 / 1,000 / 3,000 credits a month, paid plans only, no roll-over; video from the media pipeline plus uploads; the Meta and Google developer applications later, most likely by Origin Overthrow. S1 is built; progress in `docs/STATUS.md`.

Owner's choices so far (10 Dec 2026):
- **Billing:** a monthly AI allowance in every plan, just for the social and ads assistant, with top-ups for heavy users. The ledger and cost caps stay intact.
- **Paid ads:** build the real Meta and Google Ads adapters, flagged off until platform approval and real customers.
- **Platforms:** LinkedIn, Instagram and Facebook, TikTok, and X, Threads and YouTube.

## 1. What exists today

| Area | Built | Gap |
|---|---|---|
| Channels | `social_channel` enum: Instagram, TikTok, LinkedIn, X. Ayrshare publishing and post analytics per company profile (mocked until keys). | No Facebook, Threads or YouTube. No per-platform rules (length, media required, video only). No view of which accounts are connected. |
| Posting | Sol and Nova draft `social_post` jobs; every post is a `publish_post` approval; the executor publishes through Ayrshare after a GO; claims and CAP checks. | No calendar, no composer, no "one idea, one version per platform", no bulk scheduling. |
| Campaigns | Grow → Campaigns: plan → GO → assets → GO → schedule → results through tracked links. | Good base; the hub should sit on it, not replace it. |
| Listening | Comments and Google reviews into the inbox, sentiment and themes. | Fine as is; the assistant should read it. |
| Paid ads | Phase 19: `ad_campaigns`, daily hard cap, monthly cap that pauses everything, spend into attribution, `launch_ad` approvals. Providers are **mocks**; `ADS_ENABLED` off. | No real Meta or Google adapters, no account connection (OAuth), no audiences or creative variants, no TikTok or LinkedIn ads. |
| AI | Crew: Nova (social), Lumen (campaigns), Tilly (inbox) and others run as jobs on credits. Sol chat streams through the `chat` Edge Function. | No assistant you can talk to *about* social and ads, and nothing in the subscription earmarked for it. |
| Credits | Insert-only ledger with lots: plan credits each month (Starter 1,500, Founder 5,000, Growth 12,000), cohort pools, top-ups; consumption order plan → cohort → top-up. | No ring-fenced allowance. |

## 2. Design

- **Studio allowance (ring-fenced credits).** A new `studio` credit bucket. Each paid plan grants a studio lot every billing month, expiring at month end like plan credits. Studio job types (marked `job_types.studio = true`) draw from studio lots **first**, then normal credits, so heavy users fall back to their plan credits and top-ups. Other work can't touch studio lots. The fuel gauge keeps showing general credits; the hub shows "Studio allowance: N of M left this month". Reserve → run with `maxBudgetUsd` → settle → refund is unchanged; only the lot order changes for studio jobs. Every ledger rule stays: insert-only, balance = sum of rows, service role only.
- **Channels.** Add Facebook, Threads and YouTube to `social_channel`, map them in the Ayrshare provider, and keep per-platform rules in one table (`channel_rules`: max length, media required, video only, link handling). The composer and the executor both check against it. YouTube and TikTok need a video, so they use the existing media pipeline.
- **Studio (Grow → Studio).**
  - A calendar (week and month) across every channel.
  - A composer: one idea becomes a version per platform in the brand voice, with a preview per platform and the claims check as you type.
  - Bulk scheduling.
  - Unified post analytics.
  - Publishing still goes through `publish_post` approvals and the executor.
- **Studio assistant (Claude).** A side panel you can talk to about social and ads ("plan next week around the open day", "why did LinkedIn do better than Instagram?", "suggest a £10/day test"). It runs as studio jobs on the existing crew (Nova for posts, Lumen for plans and ads), with read tools (performance, comments, calendar, brand voice) and propose-only write tools. Drafts land as approvals; nothing is published or spent without a GO. It's charged to the studio allowance.
- **Ads manager.**
  - Real adapters behind `ADS_ENABLED`: Meta Marketing API (campaign → ad set → ad, daily budget, spend sync) and Google Ads API (Performance Max or Search for local businesses).
  - Per-company OAuth connections with tokens in `integration_secrets`.
  - Creative variants and audience suggestions from the assistant.
  - All of Phase 19's caps and approvals still apply.
  - TikTok Ads and LinkedIn Ads come after, through the same provider interface.

## 3. Phases

| # | Phase | Branch | Delivers |
|---|---|---|---|
| S1 | Studio allowance | `phase-s1-studio-allowance` | `studio` bucket (enum migration on its own), `job_types.studio`, monthly studio grant per plan from `billing_products.studio_credits`, studio-first consumption for studio jobs, expiry, `credit_summary` with the studio line, hub readout. Tests across the credit ledger and engine suites, including a run that spills from studio to plan credits and a refund that returns to the right lots. |
| S2 | Channels and rules | `phase-s2-channels` | Facebook, Threads and YouTube; `channel_rules`; Ayrshare mapping; connected-account status per company (mocked); per-platform checks in the executor. |
| S3 | Studio | `phase-s3-studio` | Grow → Studio: calendar, composer with per-platform versions and previews, bulk scheduling, unified analytics. Uses the existing approvals and executor. |
| S4 | Studio assistant | `phase-s4-assistant` | The side panel and its studio job types, tools and skills (`studio-plan`, `studio-repurpose`, `studio-review`, `ads-test`), streaming through the chat Edge Function, charged to the allowance. |
| S5 | Ads adapters | `phase-s5-ads-adapters` | Meta and Google Ads adapters and OAuth connect, flagged off; creative variants and audiences; spend sync into `record_ad_spend`. Built and tested against recorded fixtures; switched on only after platform approval (HANDOFF 12). |

## 4. Decisions for the owner

1. **Allowance sizes.** Proposed: Starter 300, Founder 1,000 and Growth 3,000 studio credits a month. At 1 credit = £0.01 and a 3× markup, that's roughly £1, £3.30 and £10 of model cost.
2. **Who gets it.** Proposed: paid plans only. Cohort companies draw from their cohort pool as now, unless you want programmes to include it.
3. **Unused allowance.** Proposed: it expires at month end, like plan credits.
4. **Ads platform access.** Meta app review for `ads_management` and a Google Ads developer token both need a company account and a privacy policy. Who applies, and under which company name?
5. **YouTube and TikTok** need video. Use the existing media pipeline for short clips, or upload-only to start?

## 5. Risks

- **The credits engine is money.** S1 changes the lot order for one kind of job only, and is tested against every existing ledger test before anything else lands.
- **Ayrshare coverage.** Threads, YouTube and Facebook support and analytics fields need confirming on our plan before S2 (HANDOFF 6 and 8).
- **Ads APIs.** Approval can take weeks. S5 is built on recorded fixtures and stays off until approval and real customers, as PHASES already says.
