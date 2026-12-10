import { describe, expect, it } from "vitest";
import { demoDb } from "@/lib/demoDb";
import {
  demoConnect,
  demoDisconnect,
  demoSaveRequest,
  demoSaveVesting,
  demoSubmit,
  founderAgreementFor,
  founderVestedAsAt,
  networkTextProblem,
  type RequestInput,
} from "@/lib/network";

let n = 0;
const ctx = { now: new Date("2026-10-21T09:00:00Z"), uid: (p: string) => `${p}_${++n}` };
const ok = <T extends object>(r: T): Exclude<T, { error: string }> => {
  if ("error" in r) throw new Error(String(r.error));
  return r as Exclude<T, { error: string }>;
};

const draft: RequestInput = {
  kind: "role",
  title: "Founding engineer",
  description: "React and Supabase",
  skills: ["React", " ", "Postgres"],
  commitment: "Full time",
  pay: "equity",
  academic_credit: false,
  pillar: "legal_ip",
  closes_on: null,
};

describe("founder vesting", () => {
  it("vests nothing before the cliff, then monthly", () => {
    const v = {
      id: "v",
      company_id: "c",
      stakeholder_id: "s",
      shares: 48000,
      vesting_start: "2026-01-15",
      cliff_months: 12,
      total_months: 48,
      leaver_terms: "good_bad" as const,
      note: "",
    };
    expect(founderVestedAsAt(v, "2027-01-14")).toBe(0);
    expect(founderVestedAsAt(v, "2027-01-15")).toBe(12000);
    expect(founderVestedAsAt(v, "2032-01-01")).toBe(48000);
  });

  it("vests only a founder's recorded shares", () => {
    const db = demoDb();
    const base = {
      shares: 900000,
      vesting_start: "2026-09-22",
      cliff_months: 12,
      total_months: 48,
      leaver_terms: "good_bad" as const,
      note: "",
    };
    expect(demoSaveVesting(db, "c1", { ...base, stakeholder_id: "sh_sb_aisha" }, ctx)).toEqual({
      error: "Vest at most the 800000 shares they hold (recorded)",
    });
    expect(
      demoSaveVesting(db, "c1", { ...base, shares: 10, stakeholder_id: "sh_sb_fiona" }, ctx),
    ).toEqual({
      error: "Choose one of the company's founders",
    });
  });

  it("drafts the co-founder agreement from the cap table", () => {
    const doc = founderAgreementFor(demoDb(), "c1", "2026-10-21")!;
    expect(doc.title).toBe("Co-founder agreement");
    expect(doc.content).toContain(
      "**Aisha Grant** (aisha.grant@example.com): 800,000 shares, 76.2% of the shares in issue.",
    );
    expect(doc.content).toContain(
      "Ewan Doig: 200,000 shares vest over 48 months from 22 Sept 2026, with a 12-month cliff.",
    );
    expect(doc.content).toContain("TODO-LEGAL");
  });
});

describe("network requests", () => {
  it("refuses anything that advertises an investment", () => {
    expect(networkTextProblem("Our funding round is open")).toMatch(/can't advertise investment/);
    expect(networkTextProblem("Invest in our seed round")).not.toBeNull();
    expect(networkTextProblem("Looking for a co-founder with sales experience")).toBeNull();
    expect(
      demoSaveRequest(
        demoDb(),
        "c1",
        { ...draft, description: "Equity available to the right person" },
        ctx,
      ),
    ).toHaveProperty("error");
  });

  it("cleans a draft: no blank skills, a pillar only for expert help", () => {
    const r = ok(demoSaveRequest(demoDb(), "c1", draft, ctx));
    const saved = r.db.network_requests.find((x) => x.id === r.id)!;
    expect(saved).toMatchObject({ status: "draft", skills: ["React", "Postgres"], pillar: null });
  });

  it("sends only after connecting, and disconnecting withdraws what was sent", () => {
    let db = demoDb();
    const id = "nr_sb_1";
    expect(demoSubmit(db, id, ctx)).toEqual({
      error: "Connect to co-fndr first, and choose what to share",
    });
    expect(demoConnect(db, "c1", ["company_name"], ctx)).toEqual({
      error: "Requests need their text shared to appear on the network",
    });
    db = { ...db, ...ok(demoConnect(db, "c1", ["request_text", "company_name"], ctx)).db };
    db = { ...db, ...ok(demoSubmit(db, id, ctx)).db };
    expect(db.network_requests.find((r) => r.id === id)?.status).toBe("live");
    expect(demoSubmit(db, id, ctx)).toEqual({ error: "This request has already been sent" });
    const off = ok(demoDisconnect(db, "c1", ctx));
    expect(off.withdrawn).toBe(1);
    expect(off.db.network_requests.find((r) => r.id === id)?.status).toBe("withdrawn");
    expect(off.db.network_connections.find((c) => c.company_id === "c1")?.connected).toBe(false);
  });
});
