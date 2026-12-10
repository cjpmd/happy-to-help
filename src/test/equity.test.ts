import { describe, expect, it } from "vitest";
import { demoDb } from "@/lib/demoDb";
import {
  addOneMonth,
  capTableAsAt,
  capTableCsv,
  demoAddDraft,
  demoCreateShareClass,
  demoDeleteDraft,
  demoImport,
  demoRecordEvents,
  demoReverseEvent,
  demoSaveStakeholder,
  firstNegative,
  fmtPricePence,
  holdingsAsAt,
  ledgerCsv,
  parseCapTableCsv,
  raisedPence,
  sh01Title,
  type EquityTables,
  type NewEquityEvent,
} from "@/lib/equity";

let n = 0;
const ctx = { now: new Date("2026-10-21T09:00:00Z"), uid: (p: string) => `${p}_${++n}` };

function empty(): EquityTables {
  return { share_classes: [], stakeholders: [], equity_events: [], compliance_items: [] };
}

function ok<T extends object>(r: T): Exclude<T, { error: string }> {
  if ("error" in r) throw new Error(String(r.error));
  return r as Exclude<T, { error: string }>;
}

/** A company with an Ordinary class and three holders. */
function setup() {
  let t = empty();
  const cls = ok(
    demoCreateShareClass(
      t,
      "c",
      {
        name: "Ordinary",
        nominal_value_pence: 0.01,
        votes_per_share: 1,
        liquidation_pref_multiple: 0,
        participating: false,
        seniority: 0,
      },
      ctx,
    ),
  );
  t = cls.db;
  const ids = { cls: cls.id!, ana: "", ben: "", angel: "" };
  for (const [k, name, founder] of [
    ["ana", "Ana Founder", true],
    ["ben", "Ben Founder", true],
    ["angel", "Ann Angel", false],
  ] as const) {
    const r = ok(
      demoSaveStakeholder(
        t,
        "c",
        { kind: "person", name, email: "", is_founder: founder, is_employee: false },
        ctx,
      ),
    );
    t = r.db;
    ids[k] = r.id!;
  }
  return { t, ids };
}

const allot = (
  cls: string,
  to: string,
  qty: number,
  date: string,
  price: number | null = 0.01,
): NewEquityEvent => ({
  kind: "allotment",
  effective_date: date,
  share_class_id: cls,
  from_stakeholder_id: null,
  to_stakeholder_id: to,
  quantity: qty,
  price_per_share_pence: price,
  tax_relief: "none",
  note: "",
  on_incorporation: false,
});

function addAndRecord(t: EquityTables, events: NewEquityEvent[]) {
  const ids: string[] = [];
  for (const e of events) {
    const r = ok(demoAddDraft(t, "c", e, ctx));
    t = r.db;
    ids.push(r.id!);
  }
  return { t: ok(demoRecordEvents(t, "c", ids, ctx)).db, ids };
}

describe("cap table maths", () => {
  it("computes holdings as at a date from recorded events only", () => {
    const { t: t0, ids } = setup();
    let { t } = addAndRecord(t0, [
      allot(ids.cls, ids.ana, 600000, "2026-02-01"),
      allot(ids.cls, ids.ben, 400000, "2026-02-01"),
    ]);
    t = ok(demoAddDraft(t, "c", { ...allot(ids.cls, ids.angel, 1, "2026-03-01") }, ctx)).db;
    expect(holdingsAsAt(t.equity_events, "c", "2026-01-31")).toEqual([]);
    const s = capTableAsAt(t, "c", "2026-03-31");
    expect(s.total).toBe(1_000_000);
    expect(s.lines.map((l) => [l.stakeholder.name, l.total, l.pct])).toEqual([
      ["Ana Founder", 600000, 60],
      ["Ben Founder", 400000, 40],
    ]);
    expect(s.foundersPct).toBe(100);
  });

  it("refuses to record anything that leaves a holder below zero", () => {
    const { t: t0, ids } = setup();
    const { t } = addAndRecord(t0, [allot(ids.cls, ids.ben, 400000, "2026-02-01")]);
    const tr = ok(
      demoAddDraft(
        t,
        "c",
        {
          ...allot(ids.cls, ids.angel, 500000, "2026-03-01", null),
          kind: "transfer",
          from_stakeholder_id: ids.ben,
        },
        ctx,
      ),
    );
    const r = demoRecordEvents(tr.db, "c", [tr.id!], ctx);
    expect(r).toEqual({
      error:
        "Ben Founder would hold -100000 Ordinary shares on 1 Mar 2026. Record the shares they receive first, or fix the quantity.",
    });
    expect(firstNegative(tr.db.equity_events, "c", [tr.id!])?.shares).toBe(-100000);
  });

  it("puts one SH01 deadline per allotment date on Stay legal, but none for subscriber shares", () => {
    const { t: t0, ids } = setup();
    const { t } = addAndRecord(t0, [
      { ...allot(ids.cls, ids.ana, 100, "2026-01-31"), on_incorporation: true },
      allot(ids.cls, ids.angel, 10, "2026-01-31", 100),
      allot(ids.cls, ids.ben, 10, "2026-01-31", 100),
    ]);
    expect(t.compliance_items).toEqual([
      expect.objectContaining({
        title: "File SH01 (return of allotment) for shares allotted on 31 Jan 2026",
        due_date: "2026-02-28",
        statutory: true,
        status: "overdue",
      }),
    ]);
    const linked = t.equity_events.filter((e) => e.compliance_item_id);
    expect(linked).toHaveLength(2);
  });

  it("corrects a recorded event by reversing it, never by changing it", () => {
    const { t: t0, ids } = setup();
    const { t, ids: ev } = addAndRecord(t0, [allot(ids.cls, ids.ana, 100, "2026-02-01")]);
    expect(demoDeleteDraft(t, ev[0]!)).toEqual({
      error: "A recorded equity event can't be changed. Reverse it instead.",
    });
    expect(demoReverseEvent(t, ev[0]!, " ", ctx)).toEqual({ error: "Say why it's being reversed" });
    const r = ok(demoReverseEvent(t, ev[0]!, "Typo", ctx)).db;
    expect(holdingsAsAt(r.equity_events, "c", "2026-12-31")).toEqual([]);
    expect(r.equity_events).toHaveLength(2);
    expect(demoReverseEvent(r, ev[0]!, "Again", ctx)).toEqual({
      error: "This event is already reversed",
    });
    expect(raisedPence(r.equity_events, "c")).toBe(0);
  });

  it("checks drafts the same way as the database", () => {
    const { t, ids } = setup();
    expect(demoAddDraft(t, "c", allot(ids.cls, ids.ana, 1, "2027-01-01"), ctx)).toEqual({
      error: "The date can't be in the future",
    });
    expect(
      demoAddDraft(
        t,
        "c",
        {
          ...allot(ids.cls, ids.ana, 1, "2026-02-01"),
          kind: "transfer",
          from_stakeholder_id: ids.ana,
        },
        ctx,
      ),
    ).toHaveProperty("error");
    expect(
      demoAddDraft(
        t,
        "c",
        {
          ...allot(ids.cls, null as unknown as string, 1, "2026-02-01"),
          kind: "cancellation",
          to_stakeholder_id: null,
          from_stakeholder_id: ids.ana,
          tax_relief: "seis",
        },
        ctx,
      ),
    ).toEqual({ error: "Only newly allotted shares can qualify for SEIS or EIS" });
    expect(
      demoSaveStakeholder(
        t,
        "c",
        { kind: "person", name: "ana founder", email: "", is_founder: false, is_employee: false },
        ctx,
      ),
    ).toEqual({
      error: "ana founder is already on the cap table",
    });
  });
});

describe("import and export", () => {
  it("parses a spreadsheet, turning pounds into pence and UK dates into ISO", () => {
    const { rows, errors } = parseCapTableCsv(
      'Holder,Email,Class,Shares,Price per share,Date,Tax relief\n"Grant, Aisha",a@x.com,Ordinary,"800,000",0.0001,12/01/2026,\nFiona Lamb,,,50000,£1.20,2026-10-14,SEIS',
    );
    expect(errors).toEqual([]);
    expect(rows).toEqual([
      {
        holder: "Grant, Aisha",
        email: "a@x.com",
        class: "Ordinary",
        shares: 800000,
        price_pence: 0.01,
        date: "2026-01-12",
        kind: undefined,
        tax_relief: undefined,
      },
      {
        holder: "Fiona Lamb",
        email: undefined,
        class: undefined,
        shares: 50000,
        price_pence: 120,
        date: "2026-10-14",
        kind: undefined,
        tax_relief: "seis",
      },
    ]);
    expect(parseCapTableCsv("Name,Shares\nX,1.5").errors).toEqual([
      "Row 2: shares must be a whole number above 0",
    ]);
    expect(parseCapTableCsv("Who,What\n").errors[0]).toMatch(/Holder column/);
  });

  it("imports as drafts, adding holders and classes by name", () => {
    const { t, ids } = setup();
    const r = ok(
      demoImport(
        t,
        "c",
        [
          { holder: "ana founder", shares: 10, date: "2026-04-01" },
          {
            holder: "Tay Angels",
            kind: "entity",
            class: "A Ordinary",
            shares: 2500,
            price_pence: 120,
            date: "2026-04-01",
            tax_relief: "seis",
          },
        ],
        ctx,
      ),
    );
    expect(r.count).toBe(2);
    expect(r.db.equity_events.every((e) => e.status === "draft")).toBe(true);
    expect(r.db.equity_events[0]?.to_stakeholder_id).toBe(ids.ana);
    expect(r.db.stakeholders.find((s) => s.name === "Tay Angels")?.kind).toBe("entity");
    expect(r.db.share_classes.map((c) => c.name)).toEqual(["Ordinary", "A Ordinary"]);
  });

  it("exports the cap table and the ledger, safely", () => {
    const { t: t0, ids } = setup();
    const t = ok(
      demoSaveStakeholder(
        t0,
        "c",
        { kind: "person", name: "=cmd()", email: "", is_founder: false, is_employee: false },
        ctx,
      ),
    );
    const evil = t.id!;
    const { t: t2 } = addAndRecord(t.db, [
      allot(ids.cls, ids.ana, 750, "2026-02-01", 100),
      allot(ids.cls, evil, 250, "2026-02-01", 100),
    ]);
    const csv = capTableCsv(capTableAsAt(t2, "c", "2026-12-31"));
    expect(csv.split("\n")).toEqual([
      "Holder,Email,Kind,Founder,Share class,Shares,% of issued",
      "Ana Founder,,person,Yes,Ordinary,750,75.0000",
      "'=cmd(),,person,,Ordinary,250,25.0000",
    ]);
    expect(ledgerCsv(t2, "c").split("\n")[1]).toBe(
      "2026-02-01,Allotment,Ordinary,,Ana Founder,,750,1,No relief,",
    );
  });
});

describe("helpers and the demo", () => {
  it("adds a month as Postgres does", () => {
    expect(addOneMonth("2026-01-31")).toBe("2026-02-28");
    expect(addOneMonth("2026-12-15")).toBe("2027-01-15");
    expect(sh01Title("2026-10-14")).toBe(
      "File SH01 (return of allotment) for shares allotted on 14 Oct 2026",
    );
  });

  it("formats prices per share", () => {
    expect(fmtPricePence(0.01)).toBe("£0.0001");
    expect(fmtPricePence(120)).toBe("£1.20");
    expect(fmtPricePence(null)).toBe("—");
  });

  it("seeds StudyBuddy with founders, a SEIS angel and a draft", () => {
    const db = demoDb();
    const s = capTableAsAt(db, "c1", "2026-10-21");
    expect(s.total).toBe(1_050_000);
    expect(s.lines.map((l) => l.stakeholder.name)).toEqual([
      "Aisha Grant",
      "Ewan Doig",
      "Fiona Lamb",
    ]);
    expect(db.equity_events.filter((e) => e.status === "draft")).toHaveLength(1);
    expect(db.compliance_items.some((c) => c.title.startsWith("File SH01"))).toBe(true);
    expect(raisedPence(db.equity_events, "c1")).toBe(5_000_000 + 10_000);
  });
});
