import { describe, expect, it } from "vitest";
import { demoDb } from "@/lib/demoDb";
import { demoAddDraft, demoRecordEvents, demoSaveStakeholder } from "@/lib/equity";
import {
  boardMinutes,
  minutesFor,
  minutesTitle,
  readinessChecks,
  readinessReport,
  RELIEF_LIMITS,
  type ReadinessInput,
} from "@/lib/readiness";

const TODAY = "2026-10-21";
let n = 0;
const ctx = { now: new Date("2026-10-21T09:00:00Z"), uid: (p: string) => `${p}_${++n}` };

function input(): ReadinessInput & ReturnType<typeof demoDb> {
  return demoDb();
}

const byKey = (t: ReadinessInput, cid = "c1") =>
  Object.fromEntries(readinessChecks(t, cid, TODAY).map((c) => [c.key, c]));

describe("readiness checks", () => {
  it("runs the same nine checks as the database, in order", () => {
    expect(readinessChecks(input(), "c1", TODAY).map((c) => c.key)).toEqual([
      "board_minutes",
      "sh01_filed",
      "seis_limit",
      "seis_before_eis",
      "advance_assurance",
      "eis_annual",
      "emi_notified",
      "longstops",
      "holder_emails",
    ]);
  });

  it("flags what StudyBuddy's demo needs doing", () => {
    const c = byKey(input());
    expect(c["board_minutes"]?.ok).toBe(false);
    expect(c["board_minutes"]?.detail).toMatch(/^Missing for 14 Oct 2026\./);
    expect(c["advance_assurance"]).toMatchObject({
      ok: false,
      detail: expect.stringMatching(/^Applied; waiting/),
    });
    expect(c["emi_notified"]?.ok).toBe(false);
    expect(c["seis_limit"]).toMatchObject({
      ok: true,
      detail: "£50,000 of £250,000 raised under SEIS.",
    });
    expect(c["holder_emails"]?.ok).toBe(true);
  });

  it("clears the minutes check once they're drafted", () => {
    const db = input();
    const doc = minutesFor(db, "c1", "2026-10-14")!;
    expect(doc.title).toBe(minutesTitle("2026-10-14"));
    expect(doc.content).toContain(
      "50,000 Ordinary shares of £0.0001 each to Fiona Lamb at £1.00 a share (£50,000 in total), intended to qualify for SEIS",
    );
    expect(doc.content).toContain("Present: Aisha Grant");
    const t = {
      ...db,
      documents: [...db.documents, { id: "d", company_id: "c1", title: doc.title, versions: [] }],
    };
    expect(byKey(t)["board_minutes"]?.ok).toBe(true);
    expect(minutesFor(db, "c1", "2026-09-22")).toBeNull(); // subscriber shares need no minutes
  });

  it("flags SEIS over the limit, EIS before SEIS and a missing email", () => {
    let db = input();
    const angel = demoSaveStakeholder(
      db,
      "c1",
      { kind: "person", name: "Big Angel", email: "", is_founder: false, is_employee: false },
      ctx,
    );
    if ("error" in angel) throw new Error(angel.error);
    db = { ...db, ...angel.db };
    const add = (date: string, qty: number, relief: "seis" | "eis") => {
      const r = demoAddDraft(
        db,
        "c1",
        {
          kind: "allotment",
          effective_date: date,
          share_class_id: "sc_sb_ord",
          from_stakeholder_id: null,
          to_stakeholder_id: angel.id!,
          quantity: qty,
          price_per_share_pence: 100,
          tax_relief: relief,
          note: "",
          on_incorporation: false,
        },
        ctx,
      );
      if ("error" in r) throw new Error(r.error);
      const rec = demoRecordEvents({ ...db, ...r.db }, "c1", [r.id!], ctx);
      if ("error" in rec) throw new Error(rec.error);
      db = { ...db, ...rec.db };
    };
    add("2026-10-01", 250000, "seis");
    add("2026-09-30", 10, "eis");
    const c = byKey(db);
    expect(c["seis_limit"]).toMatchObject({
      ok: false,
      detail: "£300,000 of £250,000 raised under SEIS.",
    });
    expect(c["seis_before_eis"]?.ok).toBe(false);
    expect(c["holder_emails"]?.detail).toBe(
      "Missing for Big Angel. You need them for notices and investor updates.",
    );
  });
});

describe("documents", () => {
  it("writes board minutes with the usual resolutions and a legal placeholder", () => {
    const db = input();
    const text = boardMinutes(
      { name: "StudyBuddy" },
      "2026-10-14",
      db.equity_events.filter((e) => e.id === "eq_sb_3"),
      db,
      [],
    );
    expect(text).toMatch(
      /^# StudyBuddy\n## Minutes of a meeting of the board of directors held on 14 Oct 2026/,
    );
    expect(text).toContain("TODO-LEGAL");
    expect(text).toContain("file form SH01 at Companies House within one month");
    expect(text).toContain("Present: [directors]");
  });

  it("puts what needs doing first in Ada's report", () => {
    const checks = readinessChecks(input(), "c1", TODAY);
    const r = readinessReport(
      "StudyBuddy",
      checks,
      { issued: 1_050_000, holders: 3, raised_gbp: 50_100, seis_gbp: 50_000, eis_gbp: 0 },
      TODAY,
    );
    expect(r).toMatch(
      /^# Investor readiness: StudyBuddy\nChecked 21 Oct 2026\. \d of 9 checks pass\./,
    );
    expect(r.indexOf("## Do these first")).toBeLessThan(r.indexOf("## Already in order"));
    expect(r).toContain("£50,100 raised in equity (£50,000 under SEIS, £0 under EIS)");
    expect(r.trim().endsWith("This is a checklist, not legal or tax advice.")).toBe(true);
  });

  it("keeps the limits the database seeds", () => {
    expect(RELIEF_LIMITS.find((l) => l.key === "eis_annual_limit")).toMatchObject({
      value: 10_000_000,
      verified_on: "2026-12-10",
    });
    expect(RELIEF_LIMITS).toHaveLength(14);
  });
});
