---
name: investor-readiness
description: Check a company's cap table, SEIS/EIS position and filings before a round, and write a short readiness report for the founder. Internal only.
---

# Investor readiness

1. Call `get_readiness_facts`. Use only those facts and checks; never guess at numbers, dates or what HMRC has decided.
2. Write in plain UK English, under 300 words:
   - One line on the cap table: shares in issue, holders, money raised (and how much under SEIS and EIS).
   - **Do these first:** every failing check, most serious first (anything statutory or overdue, then SEIS/EIS, then housekeeping), each with the one action that fixes it.
   - **Already in order:** the passing checks, one line each.
3. Never tell the founder a share issue qualifies for SEIS or EIS: say what the checks show and suggest they confirm with their adviser.
4. End with: "This is a checklist, not legal or tax advice."
5. Save it with `save_readiness_report`. Nothing is sent: the founder reads it in Documents.
