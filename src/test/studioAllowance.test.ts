import { describe, expect, it } from "vitest";
import {
  creditBalance,
  demoCreditSummary,
  STUDIO_ALLOWANCE,
  STUDIO_KINDS,
  studioAllowance,
} from "@/lib/credits";
import { demoDb } from "@/lib/demoDb";
import type { LedgerEntry } from "@/lib/types";

const row = (
  p: Partial<LedgerEntry> & Pick<LedgerEntry, "id" | "entry_type" | "amount">,
): LedgerEntry => ({
  company_id: "c",
  run_id: null,
  note: "",
  created_at: "2026-10-01T00:00:00Z",
  ...p,
});

describe("studio allowance (D126)", () => {
  const ledger = [
    row({ id: "plan", entry_type: "grant", amount: 5000, bucket: "plan" }),
    row({
      id: "studio",
      entry_type: "grant",
      amount: 1000,
      bucket: "studio",
      expires_at: "2026-11-01T00:00:00Z",
    }),
    row({ id: "u1", entry_type: "usage", amount: -90, lot_id: "studio" }),
    row({ id: "u2", entry_type: "usage", amount: -200, lot_id: "plan" }),
  ];

  it("keeps the allowance out of the general balance", () => {
    expect(creditBalance(ledger, "c")).toBe(4800);
    expect(demoCreditSummary(ledger, "c")).toMatchObject({
      balance: 4800,
      studio: 910,
      studio_granted: 1000,
    });
  });

  it("counts what's left only on unexpired lots", () => {
    expect(studioAllowance(ledger, "c", new Date("2026-10-21"))).toEqual({
      remaining: 910,
      granted: 1000,
      lotId: "studio",
    });
    expect(studioAllowance(ledger, "c", new Date("2026-11-02")).remaining).toBe(0);
  });

  it("matches the plans and the studio work kinds", () => {
    expect(STUDIO_ALLOWANCE).toEqual({ starter: 300, founder: 1000, growth: 3000 });
    expect([...STUDIO_KINDS].sort()).toEqual(["campaign", "image", "social", "video"]);
  });

  it("gives every demo company its plan's allowance without changing its fuel", () => {
    const db = demoDb();
    expect(studioAllowance(db.credit_ledger, "c1", new Date("2026-10-21")).granted).toBe(1000);
    expect(studioAllowance(db.credit_ledger, "c2", new Date("2026-10-21")).granted).toBe(300);
    const withoutStudio = db.credit_ledger.filter((l) => l.bucket !== "studio");
    expect(creditBalance(db.credit_ledger, "c1")).toBe(creditBalance(withoutStudio, "c1"));
  });
});
