import { describe, expect, it } from "vitest";
import { demoDb } from "@/lib/demoDb";
import {
  demoAddDraft,
  demoCreateShareClass,
  demoRecordEvents,
  demoSaveStakeholder,
  type EquityTables,
  type NewEquityEvent,
} from "@/lib/equity";
import {
  demoAddInstrument,
  demoConvertInstrument,
  demoCreateScheme,
  demoExerciseOptions,
  demoGrantOptions,
  demoLapseOptions,
  demoResizePool,
  emiNotifyBy,
  fullyDiluted,
  outstanding,
  poolAvailable,
  roundModel,
  vestedAsAt,
  waterfall,
  type ModelTables,
  type NewGrant,
  type OptionGrant,
} from "@/lib/equityModel";

let n = 0;
const ctx = { now: new Date("2026-10-21T09:00:00Z"), uid: (p: string) => `${p}_${++n}` };

function ok<T extends object>(r: T): Exclude<T, { error: string }> {
  if ("error" in r) throw new Error(String(r.error));
  return r as Exclude<T, { error: string }>;
}

const allot = (cls: string, to: string, qty: number, price: number): NewEquityEvent => ({
  kind: "allotment",
  effective_date: "2026-02-01",
  share_class_id: cls,
  from_stakeholder_id: null,
  to_stakeholder_id: to,
  quantity: qty,
  price_per_share_pence: price,
  tax_relief: "none",
  note: "",
  on_incorporation: false,
});

/** Ana 600k and Ben 400k ordinary, a 100k EMI pool; optionally a 1x preference investor. */
function company(withPref = false) {
  let t: ModelTables = {
    share_classes: [],
    stakeholders: [],
    equity_events: [],
    compliance_items: [],
    option_schemes: [],
    option_grants: [],
    instruments: [],
    round_scenarios: [],
  };
  const cls = (name: string, pref: number, seniority: number) => {
    const r = ok(
      demoCreateShareClass(
        t,
        "c",
        {
          name,
          nominal_value_pence: 0.01,
          votes_per_share: 1,
          liquidation_pref_multiple: pref,
          participating: false,
          seniority,
        },
        ctx,
      ),
    );
    t = { ...t, ...r.db };
    return r.id!;
  };
  const holder = (name: string, founder: boolean) => {
    const r = ok(
      demoSaveStakeholder(
        t,
        "c",
        { kind: "person", name, email: "", is_founder: founder, is_employee: false },
        ctx,
      ),
    );
    t = { ...t, ...r.db };
    return r.id!;
  };
  const ord = cls("Ordinary", 0, 0);
  const ana = holder("Ana", true);
  const ben = holder("Ben", true);
  const vc = holder("VC Fund", false);
  const events: NewEquityEvent[] = [allot(ord, ana, 600000, 0.01), allot(ord, ben, 400000, 0.01)];
  let pref = "";
  if (withPref) {
    pref = cls("A Preferred", 1, 1);
    events.push(allot(pref, vc, 250000, 200));
  }
  const ids: string[] = [];
  for (const e of events) {
    const r = ok(demoAddDraft(t, "c", e, ctx));
    t = { ...t, ...r.db };
    ids.push(r.id!);
  }
  t = { ...t, ...ok(demoRecordEvents(t, "c", ids, ctx)).db };
  const scheme = ok(
    demoCreateScheme(
      t,
      "c",
      { kind: "emi", name: "Staff EMI", share_class_id: ord, pool_size: 100000 },
      ctx,
    ),
  );
  t = scheme.db;
  return { t, ids: { ord, pref, ana, ben, vc, scheme: scheme.id } };
}

const grant = (scheme: string, holder: string, qty: number): NewGrant => ({
  scheme_id: scheme,
  holder_id: holder,
  quantity: qty,
  exercise_price_pence: 100,
  grant_date: "2026-05-01",
  vesting_start: "2026-01-15",
  cliff_months: 12,
  total_months: 48,
  vest_every_months: 1,
  acceleration: "none",
  note: "",
});

describe("options", () => {
  it("vests nothing before the cliff, then monthly to the end", () => {
    const g = { ...grant("s", "h", 48000), lapsed_quantity: 0 } as unknown as OptionGrant;
    expect(vestedAsAt(g, "2027-01-14")).toBe(0);
    expect(vestedAsAt(g, "2027-01-15")).toBe(12000);
    expect(vestedAsAt(g, "2027-02-15")).toBe(13000);
    expect(vestedAsAt(g, "2028-01-15")).toBe(24000);
    expect(vestedAsAt(g, "2031-01-01")).toBe(48000);
    expect(vestedAsAt({ ...g, vest_every_months: 3 }, "2027-03-15")).toBe(12000);
  });

  it("knows the EMI notification deadline", () => {
    expect(emiNotifyBy("2026-04-05")).toBe("2026-07-06");
    expect(emiNotifyBy("2026-04-06")).toBe("2027-07-06");
  });

  it("grants from the pool, lapses back into it, and exercises as linked drafts", () => {
    const { t: t0, ids } = company();
    expect(demoGrantOptions(t0, grant(ids.scheme, ids.ana, 200000), ctx)).toEqual({
      error: "Only 100000 options are left in the Staff EMI pool",
    });
    const g = ok(demoGrantOptions(t0, grant(ids.scheme, ids.ana, 60000), ctx));
    expect(g.db.compliance_items.at(-1)).toMatchObject({
      title: "Notify HMRC of the EMI option grant to Ana on 1 May 2026",
      due_date: "2027-07-06",
      category: "HMRC",
    });
    expect(demoResizePool(g.db, ids.scheme, 50000)).toEqual({
      error: "The pool can't be smaller than the 60000 options already granted",
    });
    let t = ok(demoLapseOptions(g.db, g.id, 10000, "2026-06-01", "Left")).db;
    const sch = t.option_schemes[0]!;
    expect(poolAvailable(sch, t.option_grants)).toBe(50000);
    const ex = ok(demoExerciseOptions(t, g.id, 20000, "2026-06-15", ctx));
    t = ex.db;
    const draft = t.equity_events.find((e) => e.id === ex.id)!;
    expect(draft).toMatchObject({
      status: "draft",
      quantity: 20000,
      price_per_share_pence: 100,
      option_grant_id: g.id,
    });
    expect(outstanding(t.option_grants[0]!, t.equity_events)).toBe(30000);
    expect(demoExerciseOptions(t, g.id, 30001, "2026-06-15", ctx)).toEqual({
      error: "Only 30000 options on this grant can be exercised",
    });
  });

  it("counts the fully diluted total", () => {
    const { t: t0, ids } = company();
    const t = ok(demoGrantOptions(t0, grant(ids.scheme, ids.ben, 30000), ctx)).db;
    const fd = fullyDiluted(t, "c", "2026-10-21");
    expect(fd).toMatchObject({
      issued: 1_000_000,
      optionsOutstanding: 30000,
      poolAvailable: 70000,
      warrants: 0,
      total: 1_100_000,
    });
    expect(fd.holders.find((h) => h.holder_id === ids.ben)).toMatchObject({
      issued: 400000,
      options: 30000,
      total: 430000,
    });
  });
});

describe("round modeller", () => {
  it("prices a round with the pool top-up in the pre-money", () => {
    const { t } = company();
    const r = roundModel(t, "c", "2026-10-21", {
      pre_money_gbp: 2_000_000,
      raise_gbp: 500_000,
      pool_target_pct: 10,
      include_convertibles: false,
      investor_name: "Seed investors",
    });
    expect(r.error).toBeUndefined();
    expect(r.preFd).toBe(1_100_000);
    expect(r.poolTopUp).toBe(42858);
    expect(r.postMoneyGbp).toBeCloseTo(2_500_000, -1);
    const pct = (name: string) => r.rows.find((x) => x.name === name)!.afterPct;
    expect(pct("Seed investors")).toBeCloseTo(20, 2);
    expect(pct("Unallocated pool")).toBeCloseTo(10, 2);
    expect(r.rows.reduce((s, x) => s + x.after, 0)).toBe(r.postFd);
  });

  it("converts an ASA at the better of its discount and its cap", () => {
    const { t: t0, ids } = company();
    const asa = ok(
      demoAddInstrument(
        t0,
        "c",
        {
          kind: "asa",
          holder_id: ids.vc,
          principal_pence: 2_500_000,
          issue_date: "2026-03-01",
          discount_pct: 20,
          valuation_cap_pence: 300_000_000,
          interest_pct: 0,
          longstop_date: null,
          warrant_shares: null,
          warrant_price_pence: null,
          share_class_id: ids.ord,
          note: "",
        },
        ctx,
      ),
    );
    const inputs = {
      pre_money_gbp: 2_000_000,
      raise_gbp: 500_000,
      pool_target_pct: 0,
      include_convertibles: true,
      investor_name: "",
    };
    const r = roundModel(asa.db, "c", "2026-10-21", inputs);
    expect(r.conversions).toHaveLength(1);
    expect(r.conversions[0]!.pricePence / r.pricePence).toBeCloseTo(0.8, 6);
    // A low cap wins over the discount.
    const capped = {
      ...asa.db,
      instruments: asa.db.instruments.map((i) => ({ ...i, valuation_cap_pence: 100_000_000 })),
    };
    const r2 = roundModel(capped, "c", "2026-10-21", inputs);
    expect(r2.conversions[0]!.pricePence).toBeCloseTo(100_000_000 / 1_100_000, 6);
    // Once converted it no longer counts.
    const conv = ok(demoConvertInstrument(asa.db, asa.id, 25000, "2026-10-01", null, ctx));
    expect(conv.db.equity_events.find((e) => e.id === conv.id)).toMatchObject({
      price_per_share_pence: 100,
      instrument_id: asa.id,
    });
    expect(roundModel(conv.db, "c", "2026-10-21", inputs).conversions).toHaveLength(0);
  });

  it("refuses inputs it can't model", () => {
    const { t } = company();
    const base = {
      pre_money_gbp: 1,
      raise_gbp: 1,
      pool_target_pct: 10,
      include_convertibles: false,
      investor_name: "",
    };
    expect(roundModel(t, "c", "2026-10-21", { ...base, raise_gbp: 0 }).error).toMatch(/above £0/);
    expect(roundModel(t, "c", "2026-10-21", { ...base, pool_target_pct: 60 }).error).toMatch(
      /too large/,
    );
  });
});

describe("exit waterfall", () => {
  it("pays a 1x non-participating preference first, until converting is worth more", () => {
    const { t, ids } = company(true);
    const low = waterfall(t, "c", "2026-10-21", 1_000_000);
    const pay = (w: typeof low, id: string) => w.lines.find((l) => l.holder_id === id)!.total / 100;
    expect(pay(low, ids.vc)).toBeCloseTo(500_000, 2);
    expect(pay(low, ids.ana)).toBeCloseTo(300_000, 2);
    expect(low.converting).toEqual([]);
    const high = waterfall(t, "c", "2026-10-21", 10_000_000);
    expect(high.converting).toEqual(["A Preferred"]);
    expect(pay(high, ids.vc)).toBeCloseTo(2_000_000, 2);
    expect(pay(high, ids.ana)).toBeCloseTo(4_800_000, 2);
    // Below the preference, the investor takes everything.
    expect(pay(waterfall(t, "c", "2026-10-21", 300_000), ids.vc)).toBeCloseTo(300_000, 2);
  });
});

describe("the demo", () => {
  it("seeds StudyBuddy with an EMI grant and an ASA", () => {
    const db = demoDb() as unknown as ModelTables & EquityTables;
    expect(db.option_grants).toHaveLength(1);
    expect(db.instruments[0]?.kind).toBe("asa");
    expect(fullyDiluted(db, "c1", "2026-10-21").total).toBe(1_050_000 + 100_000);
  });
});
