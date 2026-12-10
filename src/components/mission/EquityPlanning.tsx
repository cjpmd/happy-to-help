// Raise → Options and Raise → Modeller (Phase 26), founders only. Options: schemes and pools,
// grants with vesting, exercises and lapses, convertibles and warrants, and the fully diluted
// view. Modeller: a priced round on the fully diluted cap table, saved scenarios, and an exit
// waterfall. Exercises and conversions become allotment drafts on the Equity tab.
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCompanyRole, useStore } from "@/lib/store";
import { fmtPct, fmtPricePence, fmtShares } from "@/lib/equity";
import {
  converted,
  exercised,
  fullyDiluted,
  INSTRUMENT_LABELS,
  outstanding,
  poolAvailable,
  roundModel,
  SCHEME_LABELS,
  vestedAsAt,
  waterfall,
  type Instrument,
  type InstrumentKind,
  type ModelTables,
  type NewGrant,
  type OptionGrant,
  type RoundInputs,
  type SchemeKind,
} from "@/lib/equityModel";
import { fmtDate, gbp } from "@/lib/format";
import { founderVestedAsAt, LEAVER_LABELS, type FounderVesting } from "@/lib/network";
import { equityDeltas } from "@/lib/equity";
import { Panel, Pill, Readout } from "./primitives";

const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const pounds = (s: string) => {
  const v = Number(s.replace(/[£,\s]/g, ""));
  return s.trim() && v >= 0 ? v : null;
};
const toPence = (gbpValue: number) => Math.round(gbpValue * 100 * 1e6) / 1e6;

function useModelTables(): ModelTables {
  const { db } = useStore();
  return useMemo(
    () => ({
      share_classes: db.share_classes,
      stakeholders: db.stakeholders,
      equity_events: db.equity_events,
      compliance_items: db.compliance_items,
      option_schemes: db.option_schemes,
      option_grants: db.option_grants,
      instruments: db.instruments,
      round_scenarios: db.round_scenarios,
    }),
    [db],
  );
}

function FoundersOnly({ children }: { children: React.ReactNode }) {
  const { companyId } = useStore();
  if (useCompanyRole(companyId) !== "founder")
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">
          Only founders can see options and models: they show what everyone owns.
        </p>
      </Panel>
    );
  return <>{children}</>;
}

// Options --------------------------------------------------------------------------------------

export function OptionsPage() {
  return (
    <FoundersOnly>
      <Options />
    </FoundersOnly>
  );
}

function Options() {
  const { db, companyId, now, resizeOptionPool, endInstrument } = useStore();
  const t = useModelTables();
  const today = isoDay(now);
  const fd = fullyDiluted(t, companyId, today);
  const schemes = db.option_schemes.filter((s) => s.company_id === companyId);
  const grants = db.option_grants.filter((g) => g.company_id === companyId);
  const instruments = db.instruments.filter((i) => i.company_id === companyId);
  const name = (id: string) => db.stakeholders.find((s) => s.id === id)?.name ?? "Holder";
  const [dialog, setDialog] = useState<null | "scheme" | "grant" | "instrument">(null);
  const [acting, setActing] = useState<{ kind: "exercise" | "lapse"; grant: OptionGrant } | null>(
    null,
  );
  const [converting, setConverting] = useState<Instrument | null>(null);
  const hasClass = db.share_classes.some((c) => c.company_id === companyId);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Panel>
          <Readout label="Issued" value={fmtShares(fd.issued)} />
        </Panel>
        <Panel>
          <Readout label="Options held" value={fmtShares(fd.optionsOutstanding)} />
        </Panel>
        <Panel>
          <Readout label="Unallocated pool" value={fmtShares(fd.poolAvailable)} />
        </Panel>
        <Panel>
          <Readout label="Warrants" value={fmtShares(fd.warrants)} />
        </Panel>
        <Panel>
          <Readout
            label="Fully diluted"
            value={fmtShares(fd.total)}
            note="Convertibles not included"
          />
        </Panel>
      </div>

      <Panel
        title="Option schemes"
        action={
          <Button
            size="sm"
            variant="outline"
            disabled={!hasClass}
            onClick={() => setDialog("scheme")}
          >
            <Plus className="h-4 w-4" /> New scheme
          </Button>
        }
      >
        {!schemes.length ? (
          <p className="text-sm text-muted-foreground">
            {hasClass
              ? "No scheme yet. An EMI scheme is the usual choice for UK startups with qualifying staff."
              : "Add a share class on the Equity tab first."}
          </p>
        ) : (
          <ul className="space-y-2">
            {schemes.map((s) => {
              const left = poolAvailable(s, db.option_grants);
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="font-medium">{s.name}</span>
                  <Pill tone="info">{SCHEME_LABELS[s.kind]}</Pill>
                  <span className="tabular text-muted-foreground">
                    {fmtShares(s.pool_size - left)} of {fmtShares(s.pool_size)} granted ·{" "}
                    {fmtShares(left)} free
                  </span>
                  <ResizePool size={s.pool_size} onSave={(n) => resizeOptionPool(s.id, n)} />
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel
        title="Grants"
        action={
          <Button size="sm" disabled={!schemes.length} onClick={() => setDialog("grant")}>
            <Plus className="h-4 w-4" /> Grant options
          </Button>
        }
        bodyClassName="px-0"
      >
        {!grants.length ? (
          <p className="px-3.5 text-sm text-muted-foreground">No options granted yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Holder</TableHead>
                <TableHead className="text-right">Granted</TableHead>
                <TableHead className="text-right">Vested today</TableHead>
                <TableHead className="text-right">Exercised</TableHead>
                <TableHead className="text-right">Lapsed</TableHead>
                <TableHead className="text-right">Held</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {grants.map((g) => {
                const s = schemes.find((x) => x.id === g.scheme_id);
                const held = outstanding(g, db.equity_events);
                return (
                  <TableRow key={g.id}>
                    <TableCell>
                      <p className="font-medium">{name(g.holder_id)}</p>
                      <p className="text-xs text-muted-foreground">
                        {s?.name} · granted {fmtDate(g.grant_date)} at{" "}
                        {fmtPricePence(g.exercise_price_pence)} ·{" "}
                        {g.total_months
                          ? `${g.cliff_months}-month cliff, ${g.total_months} months, ${g.vest_every_months === 1 ? "monthly" : g.vest_every_months === 3 ? "quarterly" : "yearly"}`
                          : "vested on grant"}
                        {g.acceleration !== "none" && ` · ${g.acceleration}-trigger acceleration`}
                      </p>
                    </TableCell>
                    <TableCell className="tabular text-right">{fmtShares(g.quantity)}</TableCell>
                    <TableCell className="tabular text-right">
                      {fmtShares(vestedAsAt(g, today))}
                    </TableCell>
                    <TableCell className="tabular text-right">
                      {fmtShares(exercised(db.equity_events, g.id))}
                    </TableCell>
                    <TableCell className="tabular text-right">
                      {fmtShares(g.lapsed_quantity)}
                    </TableCell>
                    <TableCell className="tabular text-right">{fmtShares(held)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={held <= 0}
                        onClick={() => setActing({ kind: "exercise", grant: g })}
                      >
                        Exercise
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={held <= 0}
                        onClick={() => setActing({ kind: "lapse", grant: g })}
                      >
                        Lapse
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Panel
        title="Convertibles and warrants"
        action={
          <Button size="sm" variant="outline" onClick={() => setDialog("instrument")}>
            <Plus className="h-4 w-4" /> Add
          </Button>
        }
      >
        {!instruments.length ? (
          <p className="text-sm text-muted-foreground">
            No ASAs, loan notes or warrants. Add them so the round modeller can convert them.
          </p>
        ) : (
          <ul className="divide-y">
            {instruments.map((i) => {
              const done = converted(i, db.equity_events);
              const overdue =
                !done && i.status === "outstanding" && i.longstop_date && i.longstop_date < today;
              return (
                <li key={i.id} className="flex flex-wrap items-start gap-3 py-2.5 first:pt-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{INSTRUMENT_LABELS[i.kind]}</span>
                      <span className="text-sm">· {name(i.holder_id)}</span>
                      <Pill
                        tone={done ? "success" : i.status === "outstanding" ? "info" : "neutral"}
                      >
                        {done ? "Converted" : i.status}
                      </Pill>
                      {overdue && <Pill tone="warning">Past longstop</Pill>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {i.kind === "warrant"
                        ? `${fmtShares(i.warrant_shares ?? 0)} shares at ${fmtPricePence(i.warrant_price_pence)}`
                        : `${gbp(i.principal_pence / 100)}${i.discount_pct ? ` · ${i.discount_pct}% discount` : ""}${i.valuation_cap_pence ? ` · ${gbp(i.valuation_cap_pence / 100)} cap` : ""}${i.interest_pct ? ` · ${i.interest_pct}% interest` : ""}`}{" "}
                      · issued {fmtDate(i.issue_date)}
                      {i.longstop_date && ` · longstop ${fmtDate(i.longstop_date)}`}
                    </p>
                  </div>
                  {!done && i.status === "outstanding" && (
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setConverting(i)}>
                        {i.kind === "warrant" ? "Exercise" : "Convert"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void endInstrument(i.id, i.kind === "warrant" ? "lapsed" : "repaid")
                        }
                      >
                        {i.kind === "warrant" ? "Lapsed" : "Repaid"}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <FounderVestingPanel />

      {fd.holders.length > 0 && (
        <Panel title="Fully diluted by holder" bodyClassName="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Holder</TableHead>
                <TableHead className="text-right">Shares</TableHead>
                <TableHead className="text-right">Options</TableHead>
                <TableHead className="text-right">Warrants</TableHead>
                <TableHead className="text-right">Fully diluted %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fd.holders.map((h) => (
                <TableRow key={h.holder_id}>
                  <TableCell>{name(h.holder_id)}</TableCell>
                  <TableCell className="tabular text-right">{fmtShares(h.issued)}</TableCell>
                  <TableCell className="tabular text-right">
                    {h.options ? fmtShares(h.options) : "—"}
                  </TableCell>
                  <TableCell className="tabular text-right">
                    {h.warrants ? fmtShares(h.warrants) : "—"}
                  </TableCell>
                  <TableCell className="tabular text-right">
                    {fmtPct((h.total / fd.total) * 100)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell className="text-muted-foreground">Unallocated pool</TableCell>
                <TableCell />
                <TableCell className="tabular text-right">{fmtShares(fd.poolAvailable)}</TableCell>
                <TableCell />
                <TableCell className="tabular text-right">
                  {fmtPct(fd.total ? (fd.poolAvailable / fd.total) * 100 : 0)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Panel>
      )}

      <p className="text-xs text-muted-foreground">
        A record, not tax or legal advice. EMI grants need a valid agreement, an agreed market value
        and HMRC notification; the deadline goes on Stay legal when you grant.
      </p>

      <SchemeDialog open={dialog === "scheme"} onClose={() => setDialog(null)} />
      <GrantDialog open={dialog === "grant"} onClose={() => setDialog(null)} />
      <InstrumentDialog open={dialog === "instrument"} onClose={() => setDialog(null)} />
      <GrantActionDialog acting={acting} onClose={() => setActing(null)} />
      <ConvertDialog instrument={converting} onClose={() => setConverting(null)} />
    </div>
  );
}

// Founders' own shares, vesting (Phase 31). Unvested shares are what a leaver may give back.
function FounderVestingPanel() {
  const { db, companyId, now, saveFounderVesting, deleteFounderVesting, draftFounderAgreement } =
    useStore();
  const today = isoDay(now);
  const founders = db.stakeholders.filter((s) => s.company_id === companyId && s.is_founder);
  const held = new Map<string, number>();
  for (const d of equityDeltas(db.equity_events, companyId))
    held.set(d.stakeholder_id, (held.get(d.stakeholder_id) ?? 0) + d.delta);
  const [editing, setEditing] = useState<Omit<FounderVesting, "id" | "company_id"> | null>(null);
  if (!founders.length) return null;
  return (
    <Panel
      title="Founder vesting"
      action={
        <Button size="sm" variant="outline" onClick={() => void draftFounderAgreement(companyId)}>
          Draft co-founder agreement
        </Button>
      }
    >
      <p className="mb-2 text-sm text-muted-foreground">
        Investors expect founders' shares to vest, so a co-founder who leaves early doesn't keep
        everything. The agreement is drafted into Documents from what's here.
      </p>
      <ul className="divide-y">
        {founders.map((f) => {
          const v = db.founder_vesting.find((x) => x.stakeholder_id === f.id);
          return (
            <li key={f.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
              <span className="min-w-40 font-medium">{f.name}</span>
              {v ? (
                <span className="flex-1 text-muted-foreground">
                  {fmtShares(founderVestedAsAt(v, today))} of {fmtShares(v.shares)} vested ·{" "}
                  {v.total_months} months from {fmtDate(v.vesting_start)}, {v.cliff_months}-month
                  cliff · {LEAVER_LABELS[v.leaver_terms]}
                </span>
              ) : (
                <span className="flex-1 text-muted-foreground">No vesting</span>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  setEditing(
                    v
                      ? {
                          stakeholder_id: v.stakeholder_id,
                          shares: v.shares,
                          vesting_start: v.vesting_start,
                          cliff_months: v.cliff_months,
                          total_months: v.total_months,
                          leaver_terms: v.leaver_terms,
                          note: v.note,
                        }
                      : {
                          stakeholder_id: f.id,
                          shares: held.get(f.id) ?? 0,
                          vesting_start: today,
                          cliff_months: 12,
                          total_months: 48,
                          leaver_terms: "good_bad",
                          note: "",
                        },
                  )
                }
              >
                {v ? "Change" : "Add vesting"}
              </Button>
              {v && (
                <Button size="sm" variant="ghost" onClick={() => void deleteFounderVesting(f.id)}>
                  Remove
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {editing && (
        <div className="mt-2 grid gap-3 rounded-card border p-3 sm:grid-cols-5">
          <Field id="fv-shares" label="Shares vesting">
            <Input
              id="fv-shares"
              inputMode="numeric"
              value={String(editing.shares)}
              onChange={(e) =>
                setEditing({ ...editing, shares: Number(e.target.value.replace(/[^\d]/g, "")) })
              }
            />
          </Field>
          <Field id="fv-start" label="From">
            <Input
              id="fv-start"
              type="date"
              value={editing.vesting_start}
              onChange={(e) => setEditing({ ...editing, vesting_start: e.target.value })}
            />
          </Field>
          <Field id="fv-cliff" label="Cliff (months)">
            <Input
              id="fv-cliff"
              inputMode="numeric"
              value={String(editing.cliff_months)}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  cliff_months: Number(e.target.value.replace(/[^\d]/g, "")),
                })
              }
            />
          </Field>
          <Field id="fv-total" label="Over (months)">
            <Input
              id="fv-total"
              inputMode="numeric"
              value={String(editing.total_months)}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  total_months: Number(e.target.value.replace(/[^\d]/g, "")),
                })
              }
            />
          </Field>
          <Field id="fv-leaver" label="Leaver terms">
            <Select
              value={editing.leaver_terms}
              onValueChange={(v) =>
                setEditing({ ...editing, leaver_terms: v as FounderVesting["leaver_terms"] })
              }
            >
              <SelectTrigger id="fv-leaver">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(LEAVER_LABELS) as FounderVesting["leaver_terms"][]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {LEAVER_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="flex gap-2 sm:col-span-5">
            <Button
              size="sm"
              onClick={() =>
                void saveFounderVesting(companyId, editing).then((ok) => ok && setEditing(null))
              }
            >
              Save vesting
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}

function ResizePool({ size, onSave }: { size: number; onSave: (n: number) => Promise<boolean> }) {
  const [value, setValue] = useState<string | null>(null);
  if (value === null)
    return (
      <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setValue(String(size))}>
        Resize pool
      </Button>
    );
  return (
    <span className="ml-auto flex items-center gap-1">
      <Input
        aria-label="New pool size"
        inputMode="numeric"
        className="h-8 w-28"
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))}
      />
      <Button
        size="sm"
        onClick={() => void onSave(Number(value)).then((ok) => ok && setValue(null))}
      >
        Save
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setValue(null)}>
        Cancel
      </Button>
    </span>
  );
}

function Field({
  id,
  label,
  children,
  className,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1 ${className ?? ""}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function SchemeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, companyId, createOptionScheme } = useStore();
  const classes = db.share_classes.filter((c) => c.company_id === companyId);
  const [s, setS] = useState({ kind: "emi" as SchemeKind, name: "Staff EMI", cls: "", pool: "" });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New option scheme</DialogTitle>
          <DialogDescription>
            Set aside a pool of shares for options. You can grow it later.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="os-name" label="Name">
            <Input
              id="os-name"
              value={s.name}
              onChange={(e) => setS({ ...s, name: e.target.value })}
            />
          </Field>
          <Field id="os-kind" label="Type">
            <Select value={s.kind} onValueChange={(v) => setS({ ...s, kind: v as SchemeKind })}>
              <SelectTrigger id="os-kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(SCHEME_LABELS) as SchemeKind[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {SCHEME_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="os-class" label="Share class">
            <Select
              value={s.cls || classes[0]?.id || ""}
              onValueChange={(v) => setS({ ...s, cls: v })}
            >
              <SelectTrigger id="os-class">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="os-pool" label="Pool (shares)">
            <Input
              id="os-pool"
              inputMode="numeric"
              value={s.pool}
              onChange={(e) => setS({ ...s, pool: e.target.value.replace(/[^\d]/g, "") })}
            />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!s.pool}
            onClick={() =>
              void createOptionScheme(companyId, {
                kind: s.kind,
                name: s.name,
                share_class_id: s.cls || classes[0]?.id || "",
                pool_size: Number(s.pool),
              }).then((id) => id && onClose())
            }
          >
            Create scheme
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function GrantDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, companyId, now, grantOptions } = useStore();
  const schemes = db.option_schemes.filter((s) => s.company_id === companyId);
  const holders = db.stakeholders.filter((s) => s.company_id === companyId);
  const blank = (): NewGrant & { price: string } => ({
    scheme_id: schemes[0]?.id ?? "",
    holder_id: "",
    quantity: 0,
    exercise_price_pence: 0,
    grant_date: isoDay(now),
    vesting_start: null,
    cliff_months: 12,
    total_months: 48,
    vest_every_months: 1,
    acceleration: "none",
    note: "",
    price: "",
  });
  const [g, setG] = useState(blank);
  const set = (p: Partial<typeof g>) => setG((x) => ({ ...x, ...p }));
  async function save() {
    const price = pounds(g.price);
    if (price === null) return void toast.error("Set an exercise price in pounds (it can be 0)");
    const { price: _price, ...rest } = g;
    const ok = await grantOptions({
      ...rest,
      scheme_id: g.scheme_id || schemes[0]?.id || "",
      exercise_price_pence: toPence(price),
    });
    if (ok) {
      toast.success("Options granted.");
      setG(blank());
      onClose();
    }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Grant options</DialogTitle>
          <DialogDescription>
            Granting doesn't issue shares: an exercise does, later. EMI grants add their HMRC
            deadline to Stay legal.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="g-scheme" label="Scheme">
            <Select
              value={g.scheme_id || schemes[0]?.id || ""}
              onValueChange={(v) => set({ scheme_id: v })}
            >
              <SelectTrigger id="g-scheme">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {schemes.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} ({fmtShares(poolAvailable(s, db.option_grants))} free)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="g-holder" label="To">
            <Select value={g.holder_id} onValueChange={(v) => set({ holder_id: v })}>
              <SelectTrigger id="g-holder">
                <SelectValue placeholder="Choose a holder" />
              </SelectTrigger>
              <SelectContent>
                {holders.map((h) => (
                  <SelectItem key={h.id} value={h.id}>
                    {h.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="g-qty" label="Options">
            <Input
              id="g-qty"
              inputMode="numeric"
              value={g.quantity ? String(g.quantity) : ""}
              onChange={(e) => set({ quantity: Number(e.target.value.replace(/[^\d]/g, "")) })}
            />
          </Field>
          <Field id="g-price" label="Exercise price per share (£)">
            <Input
              id="g-price"
              inputMode="decimal"
              value={g.price}
              onChange={(e) => set({ price: e.target.value })}
            />
          </Field>
          <Field id="g-date" label="Grant date">
            <Input
              id="g-date"
              type="date"
              max={isoDay(now)}
              value={g.grant_date}
              onChange={(e) => set({ grant_date: e.target.value })}
            />
          </Field>
          <Field id="g-start" label="Vesting from">
            <Input
              id="g-start"
              type="date"
              value={g.vesting_start ?? g.grant_date}
              onChange={(e) => set({ vesting_start: e.target.value })}
            />
          </Field>
          <Field id="g-cliff" label="Cliff (months)">
            <Input
              id="g-cliff"
              inputMode="numeric"
              value={String(g.cliff_months)}
              onChange={(e) => set({ cliff_months: Number(e.target.value.replace(/[^\d]/g, "")) })}
            />
          </Field>
          <Field id="g-total" label="Vesting period (months)">
            <Input
              id="g-total"
              inputMode="numeric"
              value={String(g.total_months)}
              onChange={(e) => set({ total_months: Number(e.target.value.replace(/[^\d]/g, "")) })}
            />
          </Field>
          <Field id="g-every" label="Vests every">
            <Select
              value={String(g.vest_every_months)}
              onValueChange={(v) => set({ vest_every_months: Number(v) as 1 | 3 | 12 })}
            >
              <SelectTrigger id="g-every">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Month</SelectItem>
                <SelectItem value="3">Quarter</SelectItem>
                <SelectItem value="12">Year</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field id="g-acc" label="Acceleration on a sale">
            <Select
              value={g.acceleration}
              onValueChange={(v) => set({ acceleration: v as NewGrant["acceleration"] })}
            >
              <SelectTrigger id="g-acc">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="single">Single trigger</SelectItem>
                <SelectItem value="double">Double trigger</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!g.quantity || !g.holder_id} onClick={() => void save()}>
            Grant
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function GrantActionDialog({
  acting,
  onClose,
}: {
  acting: { kind: "exercise" | "lapse"; grant: OptionGrant } | null;
  onClose: () => void;
}) {
  const { db, now, exerciseOptions, lapseOptions } = useStore();
  const [qty, setQty] = useState("");
  const [date, setDate] = useState(isoDay(now));
  const [reason, setReason] = useState("");
  if (!acting) return null;
  const g = acting.grant;
  const held = outstanding(g, db.equity_events);
  const holder = db.stakeholders.find((s) => s.id === g.holder_id)?.name ?? "the holder";
  const exercise = acting.kind === "exercise";
  async function go() {
    const n = Number(qty.replace(/,/g, ""));
    const ok = exercise
      ? await exerciseOptions(g.id, n, date)
      : await lapseOptions(g.id, n, date, reason);
    if (ok) {
      toast.success(
        exercise ? "Added as an allotment draft on the Equity tab." : "Options lapsed.",
      );
      setQty("");
      setReason("");
      onClose();
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {exercise ? `Exercise ${holder}'s options` : `Lapse ${holder}'s options`}
          </DialogTitle>
          <DialogDescription>
            {exercise
              ? `Issues shares at ${fmtPricePence(g.exercise_price_pence)} each, as an allotment draft you record on the Equity tab. ${fmtShares(vestedAsAt(g, date))} have vested by this date.`
              : "Lapsed options go back into the pool."}{" "}
            Up to {fmtShares(held)}.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="ga-qty" label="Options">
            <Input
              id="ga-qty"
              inputMode="numeric"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </Field>
          <Field id="ga-date" label="Date">
            <Input
              id="ga-date"
              type="date"
              max={isoDay(now)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          {!exercise && (
            <Field id="ga-reason" label="Why" className="sm:col-span-2">
              <Input
                id="ga-reason"
                placeholder="e.g. Left before the cliff"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!qty} onClick={() => void go()}>
            {exercise ? "Add draft" : "Lapse"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function InstrumentDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, companyId, now, addInstrument } = useStore();
  const holders = db.stakeholders.filter((s) => s.company_id === companyId);
  const classes = db.share_classes.filter((c) => c.company_id === companyId);
  const blank = {
    kind: "asa" as InstrumentKind,
    holder: "",
    amount: "",
    discount: "20",
    cap: "",
    interest: "0",
    issue: isoDay(now),
    longstop: "",
    shares: "",
    price: "",
    cls: "",
  };
  const [f, setF] = useState(blank);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const warrant = f.kind === "warrant";
  async function save() {
    const amount = pounds(f.amount) ?? 0;
    const cap = pounds(f.cap);
    const price = pounds(f.price);
    const ok = await addInstrument(companyId, {
      kind: f.kind,
      holder_id: f.holder,
      principal_pence: toPence(amount),
      issue_date: f.issue,
      discount_pct: Number(f.discount) || 0,
      valuation_cap_pence: cap ? toPence(cap) : null,
      interest_pct: Number(f.interest) || 0,
      longstop_date: f.longstop || null,
      warrant_shares: warrant ? Number(f.shares.replace(/,/g, "")) || null : null,
      warrant_price_pence: warrant && price !== null ? toPence(price) : null,
      share_class_id: f.cls || classes[0]?.id || null,
      note: "",
    });
    if (ok) {
      toast.success(`${INSTRUMENT_LABELS[f.kind]} added.`);
      setF(blank);
      onClose();
    }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a convertible or warrant</DialogTitle>
          <DialogDescription>
            Advance subscription agreements and loan notes convert at the next priced round; a
            warrant is a right to buy shares at a set price.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="in-kind" label="Type">
            <Select value={f.kind} onValueChange={(v) => set({ kind: v as InstrumentKind })}>
              <SelectTrigger id="in-kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(INSTRUMENT_LABELS) as InstrumentKind[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {INSTRUMENT_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="in-holder" label="Holder">
            <Select value={f.holder} onValueChange={(v) => set({ holder: v })}>
              <SelectTrigger id="in-holder">
                <SelectValue placeholder="Choose a holder" />
              </SelectTrigger>
              <SelectContent>
                {holders.map((h) => (
                  <SelectItem key={h.id} value={h.id}>
                    {h.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {warrant ? (
            <>
              <Field id="in-shares" label="Shares">
                <Input
                  id="in-shares"
                  inputMode="numeric"
                  value={f.shares}
                  onChange={(e) => set({ shares: e.target.value })}
                />
              </Field>
              <Field id="in-wprice" label="Price per share (£)">
                <Input
                  id="in-wprice"
                  inputMode="decimal"
                  value={f.price}
                  onChange={(e) => set({ price: e.target.value })}
                />
              </Field>
            </>
          ) : (
            <>
              <Field id="in-amount" label="Amount invested (£)">
                <Input
                  id="in-amount"
                  inputMode="decimal"
                  value={f.amount}
                  onChange={(e) => set({ amount: e.target.value })}
                />
              </Field>
              <Field id="in-discount" label="Discount (%)">
                <Input
                  id="in-discount"
                  inputMode="decimal"
                  value={f.discount}
                  onChange={(e) => set({ discount: e.target.value })}
                />
              </Field>
              <Field id="in-cap" label="Valuation cap (£, optional)">
                <Input
                  id="in-cap"
                  inputMode="decimal"
                  value={f.cap}
                  onChange={(e) => set({ cap: e.target.value })}
                />
              </Field>
              {f.kind === "cln" && (
                <Field id="in-interest" label="Interest (% a year)">
                  <Input
                    id="in-interest"
                    inputMode="decimal"
                    value={f.interest}
                    onChange={(e) => set({ interest: e.target.value })}
                  />
                </Field>
              )}
            </>
          )}
          <Field id="in-issue" label="Issued">
            <Input
              id="in-issue"
              type="date"
              max={isoDay(now)}
              value={f.issue}
              onChange={(e) => set({ issue: e.target.value })}
            />
          </Field>
          <Field id="in-longstop" label={warrant ? "Expires" : "Longstop date"}>
            <Input
              id="in-longstop"
              type="date"
              value={f.longstop}
              onChange={(e) => set({ longstop: e.target.value })}
            />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!f.holder} onClick={() => void save()}>
            Add
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ConvertDialog({
  instrument,
  onClose,
}: {
  instrument: Instrument | null;
  onClose: () => void;
}) {
  const { db, companyId, now, convertInstrument } = useStore();
  const classes = db.share_classes.filter((c) => c.company_id === companyId);
  const [qty, setQty] = useState("");
  const [date, setDate] = useState(isoDay(now));
  const [cls, setCls] = useState("");
  if (!instrument) return null;
  const n = Number(qty.replace(/,/g, ""));
  const price =
    instrument.kind === "warrant"
      ? instrument.warrant_price_pence
      : n > 0
        ? instrument.principal_pence / n
        : null;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {instrument.kind === "warrant" ? "Exercise the warrant" : "Convert into shares"}
          </DialogTitle>
          <DialogDescription>
            Adds an allotment draft on the Equity tab. Use the round modeller to work out the number
            of shares; your lawyers' completion figures win.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="cv-qty" label="Shares">
            <Input
              id="cv-qty"
              inputMode="numeric"
              value={
                qty ||
                (instrument.kind === "warrant" ? String(instrument.warrant_shares ?? "") : "")
              }
              onChange={(e) => setQty(e.target.value)}
            />
          </Field>
          <Field id="cv-date" label="Date">
            <Input
              id="cv-date"
              type="date"
              max={isoDay(now)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field id="cv-class" label="Share class" className="sm:col-span-2">
            <Select
              value={cls || instrument.share_class_id || classes[0]?.id || ""}
              onValueChange={setCls}
            >
              <SelectTrigger id="cv-class">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        {price !== null && (
          <p className="text-sm text-muted-foreground">
            Works out at {fmtPricePence(price)} a share.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!(qty || instrument.kind === "warrant")}
            onClick={() =>
              void convertInstrument(
                instrument.id,
                qty ? n : (instrument.warrant_shares ?? 0),
                date,
                cls || instrument.share_class_id || classes[0]?.id || null,
              ).then((ok) => {
                if (ok) {
                  toast.success("Added as an allotment draft on the Equity tab.");
                  setQty("");
                  onClose();
                }
              })
            }
          >
            Add draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Modeller -------------------------------------------------------------------------------------

export function ModellerPage() {
  return (
    <FoundersOnly>
      <Modeller />
    </FoundersOnly>
  );
}

const DEFAULT_ROUND: RoundInputs = {
  pre_money_gbp: 2_000_000,
  raise_gbp: 500_000,
  pool_target_pct: 10,
  include_convertibles: true,
  investor_name: "New investors",
};

function Modeller() {
  const { db, companyId, now, saveRoundScenario, deleteRoundScenario } = useStore();
  const t = useModelTables();
  const today = isoDay(now);
  const [inputs, setInputs] = useState<RoundInputs>(DEFAULT_ROUND);
  const [exitGbp, setExitGbp] = useState(5_000_000);
  const [name, setName] = useState("");
  const r = useMemo(() => roundModel(t, companyId, today, inputs), [t, companyId, today, inputs]);
  const w = useMemo(() => waterfall(t, companyId, today, exitGbp), [t, companyId, today, exitGbp]);
  const scenarios = db.round_scenarios.filter((s) => s.company_id === companyId);
  const num = (k: keyof RoundInputs) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setInputs((x) => ({ ...x, [k]: Number(e.target.value.replace(/[£,\s%]/g, "")) || 0 }));
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel title="Round">
          <div className="space-y-3">
            <Field id="m-pre" label="Pre-money valuation (£)">
              <Input
                id="m-pre"
                inputMode="numeric"
                value={String(inputs.pre_money_gbp)}
                onChange={num("pre_money_gbp")}
              />
            </Field>
            <Field id="m-raise" label="Raising (£)">
              <Input
                id="m-raise"
                inputMode="numeric"
                value={String(inputs.raise_gbp)}
                onChange={num("raise_gbp")}
              />
            </Field>
            <Field id="m-pool" label="Unallocated pool after the round (% fully diluted)">
              <Input
                id="m-pool"
                inputMode="decimal"
                value={String(inputs.pool_target_pct)}
                onChange={num("pool_target_pct")}
              />
            </Field>
            <Field id="m-inv" label="Investor name">
              <Input
                id="m-inv"
                value={inputs.investor_name}
                onChange={(e) => setInputs((x) => ({ ...x, investor_name: e.target.value }))}
              />
            </Field>
            <label className="flex items-center justify-between gap-2 text-sm">
              Convert ASAs and loan notes
              <Switch
                checked={inputs.include_convertibles}
                onCheckedChange={(v) => setInputs((x) => ({ ...x, include_convertibles: v }))}
              />
            </label>
            <div className="flex gap-2 border-t pt-3">
              <Input
                aria-label="Scenario name"
                placeholder="Name this scenario"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Button
                size="sm"
                disabled={!name.trim()}
                onClick={() =>
                  void saveRoundScenario(companyId, name, inputs).then((ok) => ok && setName(""))
                }
              >
                Save
              </Button>
            </div>
            {scenarios.length > 0 && (
              <ul className="space-y-1 text-sm">
                {scenarios.map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <button
                      className="flex-1 truncate text-left underline-offset-2 hover:underline"
                      onClick={() => setInputs({ ...DEFAULT_ROUND, ...s.inputs })}
                    >
                      {s.name}
                    </button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void deleteRoundScenario(s.id)}
                    >
                      Delete
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
        <div className="space-y-4">
          {r.error ? (
            <Panel>
              <p className="text-sm text-muted-foreground">{r.error}</p>
            </Panel>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Panel>
                  <Readout label="Price per share" value={fmtPricePence(r.pricePence)} />
                </Panel>
                <Panel>
                  <Readout label="Post-money" value={gbp(Math.round(r.postMoneyGbp))} />
                </Panel>
                <Panel>
                  <Readout label="New shares" value={fmtShares(r.investorShares)} />
                </Panel>
                <Panel>
                  <Readout label="Pool top-up" value={fmtShares(r.poolTopUp)} />
                </Panel>
              </div>
              <Panel title="Before and after (fully diluted)" bodyClassName="px-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Holder</TableHead>
                      <TableHead className="text-right">Before</TableHead>
                      <TableHead className="text-right">%</TableHead>
                      <TableHead className="text-right">After</TableHead>
                      <TableHead className="text-right">%</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {r.rows.map((row) => (
                      <TableRow key={row.name}>
                        <TableCell>{row.name}</TableCell>
                        <TableCell className="tabular text-right">
                          {fmtShares(row.before)}
                        </TableCell>
                        <TableCell className="tabular text-right">
                          {fmtPct(row.beforePct)}
                        </TableCell>
                        <TableCell className="tabular text-right">{fmtShares(row.after)}</TableCell>
                        <TableCell className="tabular text-right">{fmtPct(row.afterPct)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {r.conversions.length > 0 && (
                  <p className="px-3.5 pt-2 text-xs text-muted-foreground">
                    {r.conversions
                      .map(
                        (c) =>
                          `${c.holder} converts into ${fmtShares(c.shares)} shares at ${fmtPricePence(c.pricePence)}`,
                      )
                      .join("; ")}
                    .
                  </p>
                )}
              </Panel>
            </>
          )}
        </div>
      </div>

      <Panel title="Exit waterfall">
        <div className="flex flex-wrap items-end gap-3">
          <Field id="m-exit" label="Sale price (£)">
            <Input
              id="m-exit"
              inputMode="numeric"
              className="w-48"
              value={String(exitGbp)}
              onChange={(e) => setExitGbp(Number(e.target.value.replace(/[£,\s]/g, "")) || 0)}
            />
          </Field>
          <p className="pb-2 text-xs text-muted-foreground">
            On today's issued shares. {fmtPricePence(w.perCommonSharePence)} per ordinary share
            {w.converting.length ? `; ${w.converting.join(", ")} converts to ordinary` : ""}.
          </p>
        </div>
        <Table className="mt-2">
          <TableHeader>
            <TableRow>
              <TableHead>Holder</TableHead>
              <TableHead className="text-right">Preference</TableHead>
              <TableHead className="text-right">Ordinary</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">% of sale</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {w.lines.map((l) => (
              <TableRow key={l.holder_id}>
                <TableCell>{l.name}</TableCell>
                <TableCell className="tabular text-right">
                  {l.preference ? gbp(Math.round(l.preference / 100)) : "—"}
                </TableCell>
                <TableCell className="tabular text-right">
                  {gbp(Math.round(l.common / 100))}
                </TableCell>
                <TableCell className="tabular text-right">
                  {gbp(Math.round(l.total / 100))}
                </TableCell>
                <TableCell className="tabular text-right">
                  {fmtPct(exitGbp ? (l.total / 100 / exitGbp) * 100 : 0)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>

      <p className="text-xs text-muted-foreground">
        Estimates for planning, not advice. Real terms (how the pool is counted, interest, caps,
        participation, fees and tax) change the numbers; your term sheet and lawyers decide them.
        Options and convertibles aren't in the waterfall.
      </p>
    </div>
  );
}
