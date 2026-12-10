# Cap table and data room: gap analysis and build plan

Status: **approved by the owner on 10 Dec 2026, with the data room (Phases 27 and 28, and the data-room parts of 29) paused until further notice.** Build order: 25, 26, 29 (equity parts), 30, 31, then the social and ads hub. Phases are numbered 25 onwards so they follow the Crew phases (20–24). Progress is in `docs/STATUS.md`.

Scope: make founderOS the system of record for a venture's equity and investor diligence. That means a cap table, a data room, and the work around them: SEIS/EIS, options, filings, spinout terms. It also links to the co-fndr network.

---

## 1. Gap analysis

Checked against `docs/SPEC.md`, `docs/STATUS.md`, `supabase/migrations/` and `src/routes/_app/` as of 10 Dec 2026.

| Area | What exists today | Gap |
|---|---|---|
| **Cap table** | Nothing. `/ownership` covers *account* ownership and data export, not equity. | Everything: share classes, holders, allotments, transfers, options, convertibles, fully diluted view, "as at" history. Also a naming clash: equity can't live under "Ownership". |
| **Data room** | `documents` + `document_versions` hold text only (AI-written, versioned). The only storage bucket is `captures` (audio). The **Ada** crew agent is catalogued ("pitch deck, financial model, data room and SEIS/EIS pack") but isn't built (`engine: false`, no job types). | File uploads, folders, templates, external sharing, NDA, permissions, watermarking, access log, Q&A, readiness checks. |
| **Investors** | `/raise` kanban: `investors` has name, firm, stage and notes. `InvestorUpdateButton` drafts updates. | Contact details, cheque size, instrument, SEIS/EIS eligibility, link to the data room (who opened what), link to cap table events when committed money closes. |
| **Grants** | `grants`: name, amount as text, deadline, status as free text. | Structured amounts and status, a funder catalogue (Innovate UK, Scottish Enterprise, SMART:SCOTLAND, Converge), match-funding rules. |
| **Compliance** | `compliance_items` (title, category, due date, statutory flag) on `/legal`, with `CheckDeadlinesButton`. | No link to equity events. An allotment should create its SH01 deadline (one month). An EMI grant should create its HMRC notification deadline. The confirmation statement should use the shareholder list from the cap table. |
| **Roles and access** | `member_role`: founder, teammate, mentor, viewer. Helpers: `can_read_company`, `can_edit_company`, `is_company_founder`, `can_oversee_company`, cohort mentor access. | No role for **external parties** (investors, a TTO, lawyers) who see only a slice. They mustn't become `company_members`, or they'd inherit everything that role can read. |
| **Institutions / spinouts** | `cohorts.institution` is a text field; mentors oversee cohorts. | No institution entity, no spinout terms (university equity, IP licence or assignment, consent rights, anti-dilution), no TTO view, no portfolio reporting for the CfE or partner universities. |
| **Team / co-founders** | Team invites. The co-fndr spec (`docs/claude-code-prompt-founder-network.md`) has matching, a roles board, an expert register and optional "Import from founderOS". | No founder agreement, vesting or leaver terms. No route from a co-fndr match → agreed equity split → cap table. No student project brokerage in the app. |
| **Regulatory guard** | The network spec forbids investment promotions and wants FCA advice recorded before any change. | The data room shares financial information with investors, so it needs the same guard. It must be private, named-recipient only, never public, with no "round open" messaging. |

**Reusable building blocks:** RLS helpers and the pgTAP read-access matrix; the insert-only ledger pattern (D15); approvals plus the deterministic executor (anything external goes through a GO); the demo/live store with both providers (D5); `documents` versioning; the crew model (Ada already has a slot, pillar `raise`, `min_plan: founder`); the ZIP export on `/ownership`.

---

## 2. Design principles for this work

1. **Equity history is insert-only**, like the credit ledger. Recorded events are never updated or deleted. Corrections are reversing events. The cap table is computed from events, so "as at any date" comes for free.
2. **Integers and exact numbers.** Share counts are `bigint`. Money is pence in `numeric`. No floats anywhere in equity maths. Rounding rules live in one function with tests.
3. **Statutory figures live in config, not code**, as credits already do (rule 5): SEIS/EIS limits, EMI limits, filing deadlines. Each carries a "last verified" date.
4. **Records and models, not advice.** Every generated legal document and every scenario has a "get this reviewed" banner. Templates come from the Legal Collaborative or a partner firm (`TODO-LEGAL`).
5. **External sharing is an approval.** Inviting a data room guest sends email and discloses information, so Ada or the founder proposes it and the executor acts after a GO (rule 4).
6. **Guests are not members.** External access uses its own tables and signed, expiring tokens checked in an Edge Function. `anon` and `authenticated` never get direct table access to guest data.
7. **Founder owns everything:** full export of the cap table (CSV plus a Carta- and Vestd-compatible layout) and of the data room (ZIP with an index).

---

## 3. Data model (proposed; exact SQL at the Phase 25 review stop)

### Cap table

```
share_classes        id, company_id, name, nominal_value_pence numeric, votes_per_share numeric,
                     liquidation_pref_multiple numeric default 1, participating bool, seniority int,
                     converts_to_class_id, rights jsonb, created_at
stakeholders         id, company_id, kind (person | entity | university | option_pool | trust),
                     name, email, profile_id null, is_founder, is_employee, created_at
equity_events        id, company_id, kind, effective_date, share_class_id, from_stakeholder_id,
  (insert-only)      to_stakeholder_id, quantity bigint, price_per_share_pence numeric,
                     consideration_pence numeric, instrument_id, grant_id, tax_relief
                     (seis | eis | none | pending), resolution_document_id, reverses_event_id,
                     status (draft | recorded), recorded_by, recorded_at, created_at
     kind ∈ incorporation, allotment, transfer, buyback, cancellation, subdivision,
            consolidation, redesignation, conversion, reversal
instruments          id, company_id, kind (asa | cln | warrant), holder_id, principal_pence,
                     discount_pct, valuation_cap_pence, interest_pct, longstop_date,
                     status (outstanding | converted | repaid | lapsed), converted_event_id
option_schemes       id, company_id, kind (emi | csop | unapproved), pool_stakeholder_id,
                     share_class_id, pool_size bigint, hmrc_ref
option_grants        id, scheme_id, company_id, holder_id, quantity, exercise_price_pence,
                     grant_date, vesting_schedule_id, hmrc_notified_on, status
vesting_schedules    id, company_id, start_date, cliff_months, total_months, frequency,
                     acceleration (none | single | double), leaver_terms jsonb
round_scenarios      id, company_id, name, inputs jsonb, created_by, created_at
  (saved models only; never turned into events without a founder GO)
spinout_terms        id, company_id, institution_id, university_stakeholder_id, ip_document_id,
                     anti_dilution_until_pence, consent_matters jsonb, tto_contact
```

Draft events can be edited and deleted by founders. Once `status = recorded`, a trigger blocks update and delete (same approach as `agent_autonomy_events`, D106). Postgres functions:

- `cap_table_as_at(company, date)` → holdings by stakeholder and class
- `fully_diluted_as_at(company, date)` → adds granted and unallocated options, warrants, and an *estimate* of convertibles at a stated price
- `record_equity_event(...)` → checks no over-allotment from the pool, no transfer of more than is held, the class exists, and the date isn't before incorporation. It also writes the linked `compliance_items` (SH01 within one month of an allotment, and similar).

### Data room

```
storage bucket       'data-room', private, path {company_id}/{room_id}/{item_id}/{version}
data_rooms           id, company_id, name, template (pre_seed | seed | spinout | grant | custom),
                     status (draft | open | closed), nda_required, nda_document_id,
                     watermark bool, downloads_allowed bool, closes_at
data_room_folders    id, room_id, company_id, parent_id, name, sort
data_room_items      id, room_id, company_id, folder_id, title, source (upload | document |
                     generated), storage_path, document_version_id, generated_kind
                     (cap_table | shareholder_register | ...), checksum, version,
                     superseded_by, uploaded_by, created_at
data_room_guests     id, room_id, company_id, email, name, investor_id, status (proposed |
                     invited | active | revoked | expired), expires_at, nda_version,
                     nda_accepted_at, approval_id
data_room_grants     guest_id, folder_id | item_id, permission (view | download)
data_room_access_log id, room_id, company_id, guest_id, item_id, action (open | view |
  (insert-only)      download | nda_accept), seconds, ip_hash, at
data_room_questions  id, room_id, company_id, item_id, guest_id, question, answer,
                     answered_by, status, created_at
readiness_checks     key, template, title, rule (sql function name or item tag), severity,
  (config)           why (plain-English "Why?")
```

Guest flow: a founder or Ada proposes a guest → approval → the executor creates the guest, mints a token and sends the invite through Resend. The guest opens `/dr/$token`. The `data-room` Edge Function checks the token, expiry, NDA and grant, logs the action and returns a short-lived signed URL. With watermarking on, PDFs are stamped with the guest's email and the date in the agent service before the URL is issued. View-only means no download link and short URL expiry. The UI says plainly that this can't stop screenshots.

### Institutions

```
institutions         id, name, kind (university | incubator | funder), tto_email
institution_members  institution_id, user_id, role (tto | programme_lead | viewer)
cohorts.institution_id   (backfilled from the text field)
```

A TTO sees only the ventures that have `spinout_terms` with their institution: the cap table summary, spinout terms and data room items explicitly shared with them. They never see the inbox, captures or customers. A programme lead sees the portfolio dashboard (aggregates only, consent-based).

---

## 4. Phases

Each phase runs on its own branch, is proposed first, and is checked with `scripts/dev/check-all.sh` plus new pgTAP files. All phases work in both the demo and live providers.

| # | Phase | Branch | Delivers |
|---|---|---|---|
| 25 | **Cap table core** | `phase-25-cap-table` | Share classes, stakeholders, insert-only events, `cap_table_as_at`, an **Equity** tab under Raise (table, ownership donut, event history, "as at" date picker). Import from a spreadsheet template. CSV and Carta-layout export. Allotments create SH01 compliance items. Seed StudyBuddy with a realistic history. |
| 26 | **Options, convertibles and modelling** | `phase-26-equity-modelling` | Option schemes, grants and vesting; ASAs, CLNs and warrants; fully diluted view; round modeller (pre-money, raise, pool top-up → dilution, with convertibles converting); exit waterfall; saved scenarios. EMI grants create HMRC notification items. |
| 27 | **Data room core** | `phase-27-data-room` | Storage bucket and RLS, rooms, folders and items from templates, uploads with versions, live cap table and shareholder register items (generated, always current), internal view, ZIP export. |
| 28 | **Data room sharing** | `phase-28-data-room-sharing` | Guests through approvals and the executor, NDA click-through, per-folder grants, expiring tokens, the `data-room` Edge Function, watermarking, insert-only access log, Q&A, per-investor engagement on the `/raise` cards. |
| 29 | **Readiness, SEIS/EIS and Ada** | `phase-29-readiness` | Readiness score per template, with deterministic checks (e.g. "no IP assignment from co-founder", "allotment on 3 Mar 2026 has no resolution", "SEIS allotment after EIS in the same round"). SEIS/EIS tracking and an advance assurance checklist. Board resolutions and written resolutions drafted from equity events. Ada switched on (job types, skill, prompts, autonomy ceiling at "propose"). |
| 30 | **Spinout mode and institutions** | `phase-30-spinouts` | Institutions, TTO role, spinout terms, benchmarks against the USIT guide shown as context (not advice), TTO consent requests through approvals, the programme lead's portfolio dashboard (ventures by stage, money raised, jobs), cohort backfill. |
| 31 | **co-fndr links** | `phase-31-cofndr-links` | Co-founder match → founder agreement draft → vesting schedule → cap table. Roles board and student project brokerage feed from co-fndr. Expert register requests from inside founderOS. The "Import from founderOS" flow on co-fndr goes live. |

**Order:** 25 → 27 → 26 → 28 → 29 → 30 → 31 also works if you want a visible data room sooner. 25 and 27 don't depend on each other; 28 needs 27; 29 needs 25 and 27; 30 needs 25.

**Where this sits next to Crew:** STATUS has Phase 21 in progress, with a review stop after 23. Phase 25 doesn't touch crew tables, so it could start after Phase 23's review stop, or straight after 21 if Crew is paused. That's the owner's call (CLAUDE.md: one phase at a time).

---

## 5. Tests that must exist (money and permissions rule)

- pgTAP: recorded events can't be updated or deleted; reversals net to zero; no over-allotment or over-transfer; `cap_table_as_at` totals equal the sum of allotments minus cancellations at every date in the seed; option pool never goes negative.
- pgTAP read matrix extended to every new table for founder, teammate, mentor, viewer, TTO, programme lead and an outside user. Guests have no direct table access at all.
- Vitest: round modeller and waterfall against worked examples, including rounding to whole shares and ASA conversion at the cap versus the discount.
- Integration: the guest token lifecycle (invite → NDA → view → revoke → refused); an expired token is refused; every file access is logged.
- e2e: founder records a round, opens a seed room, proposes a guest, approves, and the guest views a watermarked file.

---

## 6. Decisions needed from the owner

1. **Legal partner.** Who supplies and reviews templates (founder agreement, resolutions, NDA, ASA)? The Legal Collaborative, or a Scottish firm with a startup package?
2. **FCA position.** Sharing a private data room with named investors is normally different from a financial promotion, but get advice before launch and record it in `DECISIONS.md`, as the co-fndr spec already requires. Until then: invite-only, no public room pages, no "round open" messaging anywhere.
3. **Accounts for investors and TTOs.** Guests through a token only (proposed for investors), or full sign-in (proposed for TTOs, through `institution_members`)?
4. **Data residency.** Data room files in the London Supabase project's storage. Confirm the plan's storage limits and costs.
5. **Plan gating.** Cap table on every plan (it brings people in); data room sharing, the modeller and Ada on Founder and above, matching Ada's `min_plan`.
6. **Naming.** Rename `/ownership` to "Your data" so that "Equity" or "Cap table" is unambiguous.
7. **Companies House import.** Optional and read-only, through the free Companies House API (officers, PSCs, filing history) to pre-fill a new company's cap table. Worth it in Phase 25, or later?

---

## 7. Figures to verify before launch (keep in config)

SEIS company limit and gross-asset and age tests; EIS limits; EMI company and employee limits and the notification deadline (6 July after the tax year of grant); the SH01 deadline (one month after allotment); confirmation statement timing. These are from memory as of mid-2026. Check each against GOV.UK and HMRC and record the date checked.
