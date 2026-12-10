// Raise → Readiness (Phase 29), founders only: the readiness checks with a fix for each, SEIS/EIS
// against the limits, advance assurance, EMI notifications, board minutes drafted from the cap
// table, and Ada's report on request.
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, CircleAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCompanyRole, useEstimate, useStore } from "@/lib/store";
import {
  limitOf,
  minutesTitle,
  readinessChecks,
  type ReadinessCheck,
  type TaxRelief,
} from "@/lib/readiness";
import { fmtDate, gbp } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CostButton } from "./WorkControls";
import { Panel, Pill } from "./primitives";

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

export function ReadinessPage() {
  const { companyId } = useStore();
  if (useCompanyRole(companyId) !== "founder")
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">
          Only founders can see investor readiness: it covers the cap table.
        </p>
      </Panel>
    );
  return <Readiness />;
}

function Readiness() {
  const { db, companyId, now, work } = useStore();
  const today = isoDay(now);
  const cost = useEstimate("readiness");
  const checks = useMemo(
    () =>
      readinessChecks(
        {
          share_classes: db.share_classes,
          stakeholders: db.stakeholders,
          equity_events: db.equity_events,
          compliance_items: db.compliance_items,
          option_schemes: db.option_schemes,
          option_grants: db.option_grants,
          instruments: db.instruments,
          documents: db.documents,
          company_tax_relief: db.company_tax_relief,
          relief_limits: db.relief_limits,
        },
        companyId,
        today,
      ),
    [db, companyId, today],
  );
  const passing = checks.filter((c) => c.ok).length;
  const report = db.documents.find(
    (d) => d.company_id === companyId && d.title === "Investor readiness",
  );
  return (
    <div className="space-y-4">
      <Panel>
        <div className="flex flex-wrap items-center gap-4">
          <ShieldCheck className="h-8 w-8" aria-hidden />
          <div className="mr-auto">
            <p className="display-num text-[26px]">
              {passing} of {checks.length}
            </p>
            <p className="text-sm text-muted-foreground">
              readiness checks pass. Investors' lawyers look at all of these in diligence.
            </p>
          </div>
          {report && (
            <Link to="/run" search={{ tab: "documents" }} className="text-sm underline">
              Ada's last report
            </Link>
          )}
          <CostButton
            label="Ask Ada for a report"
            cost={cost}
            onConfirm={() => work(companyId, "Check investor readiness", cost, "readiness")}
          />
        </div>
      </Panel>
      <Panel title="Checks" bodyClassName="p-0">
        <ul>
          {checks.map((c) => (
            <CheckRow key={c.key} c={c} />
          ))}
        </ul>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <ReliefPanel />
        <AssurancePanel />
      </div>
      <p className="text-xs text-muted-foreground">
        A checklist, not legal or tax advice. Limits are stored with where they came from and when
        they were last checked; confirm anything that matters with your adviser.
      </p>
    </div>
  );
}

function CheckRow({ c }: { c: ReadinessCheck }) {
  return (
    <li className="flex items-start gap-3 border-t px-3.5 py-3 first:border-t-0">
      <span
        className={cn(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
          c.ok ? "bg-go-bg text-go" : "bg-hold-bg text-hold",
        )}
        aria-label={c.ok ? "Passes" : "Needs doing"}
      >
        {c.ok ? <Check className="h-3 w-3" strokeWidth={3} /> : <CircleAlert className="h-3 w-3" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{c.title}</p>
        <p className="text-sm text-muted-foreground">{c.detail}</p>
        {!c.ok && <Fix k={c.key} />}
      </div>
    </li>
  );
}

/** The action that fixes a failing check, where there is one in the app. */
function Fix({ k }: { k: string }) {
  const { db, companyId, now, draftBoardMinutes, markEmiNotified } = useStore();
  const [dates, setDates] = useState<Record<string, string>>({});
  if (k === "board_minutes") {
    const reversed = new Set(db.equity_events.map((e) => e.reverses_event_id).filter(Boolean));
    const titles = new Set(
      db.documents.filter((d) => d.company_id === companyId).map((d) => d.title),
    );
    const missing = [
      ...new Set(
        db.equity_events
          .filter(
            (e) =>
              e.company_id === companyId &&
              e.kind === "allotment" &&
              e.status === "recorded" &&
              !e.on_incorporation &&
              !reversed.has(e.id) &&
              !titles.has(minutesTitle(e.effective_date)),
          )
          .map((e) => e.effective_date),
      ),
    ].sort();
    return (
      <div className="mt-2 flex flex-wrap gap-2">
        {missing.map((d) => (
          <Button
            key={d}
            size="sm"
            variant="outline"
            onClick={() => void draftBoardMinutes(companyId, d)}
          >
            Draft minutes for {fmtDate(d)}
          </Button>
        ))}
      </div>
    );
  }
  if (k === "sh01_filed")
    return (
      <Link to="/legal" className="mt-1 inline-block text-sm underline">
        Open Stay legal
      </Link>
    );
  if (k === "holder_emails")
    return (
      <Link to="/raise" search={{ tab: "equity" }} className="mt-1 inline-block text-sm underline">
        Add them under Holders and classes
      </Link>
    );
  if (k === "longstops")
    return (
      <Link to="/raise" search={{ tab: "options" }} className="mt-1 inline-block text-sm underline">
        See convertibles
      </Link>
    );
  if (k === "emi_notified") {
    const emi = new Set(db.option_schemes.filter((s) => s.kind === "emi").map((s) => s.id));
    const grants = db.option_grants.filter(
      (g) => g.company_id === companyId && emi.has(g.scheme_id) && !g.hmrc_notified_on,
    );
    return (
      <ul className="mt-2 space-y-2">
        {grants.map((g) => {
          const name = db.stakeholders.find((s) => s.id === g.holder_id)?.name ?? "Holder";
          return (
            <li key={g.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span>
                {name}, granted {fmtDate(g.grant_date)}. Notified on
              </span>
              <Input
                type="date"
                aria-label={`Date ${name}'s grant was notified`}
                className="h-8 w-[160px]"
                max={isoDay(now)}
                min={g.grant_date}
                value={dates[g.id] ?? isoDay(now)}
                onChange={(e) => setDates((x) => ({ ...x, [g.id]: e.target.value }))}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void markEmiNotified(g.id, dates[g.id] ?? isoDay(now)).then(
                    (ok) => ok && toast.success("Marked as notified."),
                  )
                }
              >
                Mark notified
              </Button>
            </li>
          );
        })}
      </ul>
    );
  }
  return null;
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = limit ? Math.min(100, (used / limit) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="tabular text-muted-foreground">
          {gbp(Math.round(used))} of {gbp(limit)}
        </span>
      </div>
      <div
        className="mt-1 h-2 overflow-hidden rounded-pill bg-muted"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.round(used)}
      >
        <div
          className={cn("h-full", used > limit ? "bg-destructive" : "bg-ink")}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function ReliefPanel() {
  const { db, companyId, now } = useStore();
  const today = isoDay(now);
  const relief = db.company_tax_relief.find((r) => r.company_id === companyId);
  const reversed = new Set(db.equity_events.map((e) => e.reverses_event_id).filter(Boolean));
  const live = db.equity_events.filter(
    (e) =>
      e.company_id === companyId &&
      e.kind === "allotment" &&
      e.status === "recorded" &&
      !reversed.has(e.id),
  );
  const raised = (f: (e: (typeof live)[number]) => boolean) =>
    live.filter(f).reduce((s, e) => s + e.quantity * (e.price_per_share_pence ?? 0), 0) / 100;
  const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
  const seis = raised((e) => e.tax_relief === "seis");
  const eis12 = raised((e) => e.tax_relief === "eis" && e.effective_date > yearAgo);
  const eisAll = raised((e) => e.tax_relief === "eis") + seis;
  const kic = relief?.knowledge_intensive ?? false;
  const limits = db.relief_limits;
  return (
    <Panel title="SEIS and EIS">
      <div className="space-y-3">
        <Meter
          label="SEIS raised (company limit)"
          used={seis}
          limit={limitOf(limits, "seis_company_limit")}
        />
        <Meter
          label="EIS raised in the last 12 months"
          used={eis12}
          limit={limitOf(limits, kic ? "eis_annual_limit_kic" : "eis_annual_limit")}
        />
        <Meter
          label="Risk finance in the company's lifetime"
          used={eisAll}
          limit={limitOf(limits, kic ? "eis_lifetime_limit_kic" : "eis_lifetime_limit")}
        />
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            The limits we check against
          </summary>
          <ul className="mt-2 space-y-1">
            {limits.map((l) => (
              <li key={l.key} className="flex flex-wrap justify-between gap-2">
                <span>{l.label}</span>
                <span className="tabular text-muted-foreground">
                  {l.unit === "gbp" ? gbp(l.value) : l.value}
                  {l.verified_on ? ` · checked ${fmtDate(l.verified_on)}` : " · not yet checked"}
                </span>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </Panel>
  );
}

function AssurancePanel() {
  const { db, companyId, updateTaxRelief } = useStore();
  const current = db.company_tax_relief.find((r) => r.company_id === companyId);
  const [f, setF] = useState<Omit<TaxRelief, "company_id">>(() => ({
    advance_assurance: current?.advance_assurance ?? "not_started",
    scheme: current?.scheme ?? "seis",
    reference: current?.reference ?? "",
    applied_on: current?.applied_on ?? null,
    decided_on: current?.decided_on ?? null,
    trade_started_on: current?.trade_started_on ?? null,
    knowledge_intensive: current?.knowledge_intensive ?? false,
  }));
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  return (
    <Panel
      title="Advance assurance"
      action={
        current?.advance_assurance ? (
          <Pill
            tone={
              current.advance_assurance === "received"
                ? "success"
                : current.advance_assurance === "refused"
                  ? "destructive"
                  : "neutral"
            }
          >
            {current.advance_assurance.replace("_", " ")}
          </Pill>
        ) : undefined
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="aa-status">Status</Label>
          <Select
            value={f.advance_assurance}
            onValueChange={(v) => set({ advance_assurance: v as TaxRelief["advance_assurance"] })}
          >
            <SelectTrigger id="aa-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="not_started">Not applied</SelectItem>
              <SelectItem value="applied">Applied</SelectItem>
              <SelectItem value="received">Received</SelectItem>
              <SelectItem value="refused">Refused</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="aa-scheme">Scheme</Label>
          <Select value={f.scheme} onValueChange={(v) => set({ scheme: v as TaxRelief["scheme"] })}>
            <SelectTrigger id="aa-scheme">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="seis">SEIS</SelectItem>
              <SelectItem value="eis">EIS</SelectItem>
              <SelectItem value="both">SEIS and EIS</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="aa-applied">Applied on</Label>
          <Input
            id="aa-applied"
            type="date"
            value={f.applied_on ?? ""}
            onChange={(e) => set({ applied_on: e.target.value || null })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="aa-decided">HMRC replied on</Label>
          <Input
            id="aa-decided"
            type="date"
            value={f.decided_on ?? ""}
            onChange={(e) => set({ decided_on: e.target.value || null })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="aa-ref">HMRC reference</Label>
          <Input
            id="aa-ref"
            value={f.reference}
            onChange={(e) => set({ reference: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="aa-trade">Trading since</Label>
          <Input
            id="aa-trade"
            type="date"
            value={f.trade_started_on ?? ""}
            onChange={(e) => set({ trade_started_on: e.target.value || null })}
          />
        </div>
        <label className="flex items-center justify-between gap-2 text-sm sm:col-span-2">
          Knowledge-intensive company (higher EIS limits)
          <Switch
            checked={f.knowledge_intensive}
            onCheckedChange={(v) => set({ knowledge_intensive: v })}
          />
        </label>
      </div>
      <Button
        size="sm"
        className="mt-3"
        onClick={() =>
          void updateTaxRelief(companyId, f).then((ok) => ok && toast.success("Saved."))
        }
      >
        Save
      </Button>
    </Panel>
  );
}
