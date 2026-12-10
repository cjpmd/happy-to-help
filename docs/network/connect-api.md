# Network Connect: the contract between founderOS and co-fndr

Phase 31 (D125). co-fndr is a separate app with its own database and works without founderOS. This is the one-way link a founder can switch on. Nothing here is live yet: the sync is a mock until both sides agree this contract and the owner sets up the keys (HANDOFF).

## Consent
- A founder connects their company (`connect_network`) and ticks the fields that may be sent: `request_text` (needed), `company_name`, `company_description`, `stage`, `contact_email`.
- Only a founder can send a request (`submit_network_request`). Teammates can draft.
- Disconnecting (`disconnect_network`) withdraws every sent request. The sync then deletes them on co-fndr.

## What founderOS sends
The sync (agent service or Edge Function, service role) reads `public.network_outbox()` and, for each row:

- `action: "upsert"`: POST `{payload}` to co-fndr `/api/connect/requests`, signed with HMAC-SHA256 over the body (header `X-Founderos-Signature`). The payload has only the consented fields:

```json
{
  "request_id": "uuid",
  "kind": "cofounder | role | student_project | expert_help",
  "status": "submitted | closed",
  "title": "…", "description": "…",
  "skills": ["…"], "commitment": "…", "pay": "paid | unpaid | equity | credit_only",
  "academic_credit": true, "pillar": "legal_ip | …", "closes_on": "2026-12-31",
  "company_name": "…", "company_description": "…", "stage": "build", "contact_email": "…",
  "notice": "This is not an offer or invitation to invest."
}
```

- `action: "delete"`: DELETE `/api/connect/requests/{external_ref}`, signed the same way.

co-fndr answers with its own id and status (it moderates every post), and the sync records it with `public.record_network_sync(request_id, status, external_ref)`, where status is `live`, `matched`, `closed`, `rejected` or `withdrawn`.

## Rules both sides keep
- No investment promotion: founderOS refuses the phrases co-fndr's own guard blocks (`private.network_text_problem`), and co-fndr checks again.
- Equity roles carry co-fndr's "take independent advice" note; unpaid roles carry the minimum wage notice.
- co-fndr shows no founderOS branding or sign-up prompts.
