import { describe, expect, it } from "vitest";
import { demoDb } from "@/lib/demoDb";
import {
  BENCHMARKS,
  demoDecideConsent,
  demoRequestConsent,
  demoSaveTerms,
  demoSetSharing,
  institutionCompanies,
  portfolio,
  spinoutSummary,
} from "@/lib/spinouts";

let n = 0;
const ctx = { now: new Date("2026-10-21T09:00:00Z"), uid: (p: string) => `${p}_${++n}` };
const TODAY = "2026-10-21";

describe("spinout summary", () => {
  it("shows the university's stake against what was agreed, from the cap table", () => {
    const s = spinoutSummary(demoDb(), "c2", TODAY)!;
    expect(s).toMatchObject({
      issued: 1_000_000,
      university_shares: 100_000,
      university_pct: 10,
      founders_pct: 90,
      others_pct: 0,
      equity_pct_agreed: 10,
      anti_dilution_active: false,
    });
    expect(spinoutSummary(demoDb(), "c1", TODAY)).toBeNull();
  });

  it("knows when anti-dilution is still running", () => {
    const db = demoDb();
    const t = {
      ...db,
      spinout_terms: db.spinout_terms.map((x) => ({ ...x, anti_dilution_until_pence: 50_000_000 })),
    };
    expect(spinoutSummary(t, "c2", TODAY)?.anti_dilution_active).toBe(true);
  });
});

describe("terms and consent", () => {
  it("needs the university's holding to be a university", () => {
    const db = demoDb();
    const base = db.spinout_terms[0]!;
    expect(demoSaveTerms(db, "c2", { ...base, university_stakeholder_id: "sh_ke_callum" })).toEqual(
      {
        error: "Choose the university from your cap table's holders (kind: university)",
      },
    );
    const r = demoSaveTerms(db, "c2", {
      ...base,
      consent_matters: ["  New share classes ", " ", "Selling the IP"],
    });
    if ("error" in r) throw new Error(r.error);
    expect(r.db.spinout_terms.find((x) => x.company_id === "c2")?.consent_matters).toEqual([
      "New share classes",
      "Selling the IP",
    ]);
  });

  it("lets founders ask and only the TTO decide", () => {
    let db = demoDb();
    expect(demoRequestConsent(db, "c1", "Anything", "", "u1", ctx)).toEqual({
      error: "Record your spinout terms first",
    });
    const asked = demoRequestConsent(db, "c2", "New share class", "A Preferred", "u1", ctx);
    if ("error" in asked) throw new Error(asked.error);
    db = { ...db, ...asked.db };
    const id = db.spinout_consents[0]!.id;
    expect(demoDecideConsent(db, id, "given", "", "u1", ctx)).toEqual({
      error: "Only the university's technology transfer office can decide",
    });
    const given = demoDecideConsent(db, id, "given", "Fine", "u2", ctx);
    if ("error" in given) throw new Error(given.error);
    expect(given.db.spinout_consents[0]).toMatchObject({
      status: "given",
      decided_by: "u2",
      note: "Fine",
    });
    expect(demoDecideConsent({ ...db, ...given.db }, id, "withdrawn", "", "u1", ctx)).toEqual({
      error: "This request has already been decided",
    });
  });
});

describe("portfolio", () => {
  it("lists the cohort's companies and the spinouts, with raised only where shared", () => {
    const db = demoDb();
    expect([...institutionCompanies(db, "inst_taybridge")].sort()).toEqual([
      "c1",
      "c2",
      "c3",
      "c4",
    ]);
    const rows = portfolio(db, "inst_taybridge");
    const kelpie = rows.find((r) => r.company_id === "c2")!;
    expect(kelpie).toMatchObject({
      spinout: true,
      cohort: "University Venture Programme",
      pending_consents: 1,
      raised_gbp: 90 + 10,
    });
    expect(rows.find((r) => r.company_id === "c1")?.raised_gbp).toBeNull();
    const shared = demoSetSharing(db, "c1", "inst_taybridge", true);
    if ("error" in shared) throw new Error(shared.error);
    expect(
      portfolio({ ...db, ...shared.db }, "inst_taybridge").find((r) => r.company_id === "c1")
        ?.raised_gbp,
    ).toBe(50_100);
    expect(demoSetSharing(db, "c5", "inst_taybridge", true)).toEqual({
      error: "This company isn't with that institution",
    });
  });

  it("keeps the published benchmarks", () => {
    expect(BENCHMARKS.software).toMatchObject({ low: 5, high: 10 });
  });
});
