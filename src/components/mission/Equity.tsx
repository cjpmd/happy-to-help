// Raise → Equity (Phase 25): the cap table, founders only. Built from an insert-only history of
// equity events; drafts are reviewed and recorded together, and a recorded event is corrected
// by reversing it. Allotments after incorporation put their SH01 deadline on Stay legal.
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Download, Plus, Upload, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCompany, useCompanyRole, useStore } from "@/lib/store";
import {
  capTableAsAt,
  capTableCsv,
  describeEvent,
  EVENT_LABELS,
  fmtPct,
  fmtPricePence,
  fmtShares,
  ledgerCsv,
  parseCapTableCsv,
  raisedPence,
  STAKEHOLDER_KINDS,
  TAX_RELIEF_LABELS,
  type CapTableRow,
  type EquityEvent,
  type NewEquityEvent,
  type Stakeholder,
  type StakeholderKind,
  type TaxRelief,
} from "@/lib/equity";
import { fmtDate, gbp } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Panel, Pill, Readout } from "./primitives";

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

export function EquityPage() {
  const { db, companyId, now, recordEquityEvents, deleteEquityDraft } = useStore();
  const company = useCompany();
  const founder = useCompanyRole(companyId) === "founder";
  const [asAt, setAsAt] = useState(isoDay(now));
  const [dialog, setDialog] = useState<null | "event" | "people" | "import">(null);
  const [reversing, setReversing] = useState<EquityEvent | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  const tables = useMemo(
    () => ({
      share_classes: db.share_classes,
      stakeholders: db.stakeholders,
      equity_events: db.equity_events,
      compliance_items: db.compliance_items,
    }),
    [db.share_classes, db.stakeholders, db.equity_events, db.compliance_items],
  );
  const summary = useMemo(() => capTableAsAt(tables, companyId, asAt), [tables, companyId, asAt]);
  const events = db.equity_events.filter((e) => e.company_id === companyId);
  const drafts = events.filter((e) => e.status === "draft");
  const recorded = events
    .filter((e) => e.status === "recorded")
    .sort(
      (a, b) =>
        b.effective_date.localeCompare(a.effective_date) ||
        (b.recorded_at ?? "").localeCompare(a.recorded_at ?? ""),
    );
  const reversed = new Set(events.map((e) => e.reverses_event_id).filter(Boolean));
  const raised = raisedPence(db.equity_events, companyId) / 100;
  const hasClasses = summary.classes.length > 0;

  if (!founder)
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">
          Only founders can see the cap table: it shows what everyone owns.
        </p>
      </Panel>
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="mr-auto">
          <Label htmlFor="as-at" className="text-xs text-muted-foreground">
            As at
          </Label>
          <Input
            id="as-at"
            type="date"
            className="h-9 w-[170px]"
            value={asAt}
            max={isoDay(now)}
            onChange={(e) => e.target.value && setAsAt(e.target.value)}
          />
        </div>
        <Button size="sm" onClick={() => setDialog("event")} disabled={!hasClasses}>
          <Plus className="h-4 w-4" /> Add event
        </Button>
        <Button size="sm" variant="outline" onClick={() => setDialog("people")}>
          <Users className="h-4 w-4" /> Holders and classes
        </Button>
        <Button size="sm" variant="outline" onClick={() => setDialog("import")}>
          <Upload className="h-4 w-4" /> Import
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!summary.lines.length}
          onClick={() => download(`${company.slug}-cap-table-${asAt}.csv`, capTableCsv(summary))}
        >
          <Download className="h-4 w-4" /> Cap table
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!recorded.length}
          onClick={() => download(`${company.slug}-share-ledger.csv`, ledgerCsv(tables, companyId))}
        >
          <Download className="h-4 w-4" /> Ledger
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Panel>
          <Readout label="Shares in issue" value={fmtShares(summary.total)} />
        </Panel>
        <Panel>
          <Readout label="Holders" value={summary.lines.length} />
        </Panel>
        <Panel>
          <Readout label="Founders hold" value={fmtPct(summary.foundersPct)} />
        </Panel>
        <Panel>
          <Readout label="Raised in equity" value={gbp(raised)} note="Recorded allotments" />
        </Panel>
      </div>

      {!hasClasses ? (
        <Panel title="Start your cap table">
          <p className="text-sm text-muted-foreground">
            Add your share classes and holders, or import a spreadsheet with a Holder and a Shares
            column. Everything starts as a draft you check before recording.
          </p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={() => setDialog("people")}>
              Add a share class
            </Button>
            <Button size="sm" variant="outline" onClick={() => setDialog("import")}>
              Import a spreadsheet
            </Button>
          </div>
        </Panel>
      ) : (
        <Panel title={`Cap table · ${fmtDate(asAt)}`} bodyClassName="px-0">
          <OwnershipBar
            lines={summary.lines.map((l) => ({ name: l.stakeholder.name, pct: l.pct }))}
          />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Holder</TableHead>
                {summary.classes.map((c) => (
                  <TableHead key={c.id} className="text-right">
                    {c.name}
                  </TableHead>
                ))}
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">% issued</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!summary.lines.length && (
                <TableRow>
                  <TableCell
                    colSpan={summary.classes.length + 3}
                    className="text-sm text-muted-foreground"
                  >
                    Nobody held shares on this date.
                  </TableCell>
                </TableRow>
              )}
              {summary.lines.map((l) => (
                <TableRow key={l.stakeholder.id}>
                  <TableCell>
                    <span className="font-medium">{l.stakeholder.name}</span>
                    {l.stakeholder.is_founder && (
                      <Pill className="ml-2" tone="primary">
                        Founder
                      </Pill>
                    )}
                    {l.stakeholder.kind !== "person" && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        {STAKEHOLDER_KINDS.find((k) => k.value === l.stakeholder.kind)?.label}
                      </span>
                    )}
                  </TableCell>
                  {summary.classes.map((c) => (
                    <TableCell key={c.id} className="tabular text-right">
                      {l.byClass[c.id] ? fmtShares(l.byClass[c.id] ?? 0) : "—"}
                    </TableCell>
                  ))}
                  <TableCell className="tabular text-right">{fmtShares(l.total)}</TableCell>
                  <TableCell className="tabular text-right">{fmtPct(l.pct)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            {summary.lines.length > 0 && (
              <TableFooter>
                <TableRow>
                  <TableCell>Total</TableCell>
                  {summary.classes.map((c) => (
                    <TableCell key={c.id} className="tabular text-right">
                      {fmtShares(summary.classTotals[c.id] ?? 0)}
                    </TableCell>
                  ))}
                  <TableCell className="tabular text-right">{fmtShares(summary.total)}</TableCell>
                  <TableCell className="tabular text-right">100%</TableCell>
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </Panel>
      )}

      {drafts.length > 0 && (
        <Panel
          title={`Drafts · ${drafts.length}`}
          action={
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!selected.length}
                onClick={() =>
                  void Promise.all(selected.map((id) => deleteEquityDraft(id))).then(() =>
                    setSelected([]),
                  )
                }
              >
                Delete
              </Button>
              <Button
                size="sm"
                disabled={!selected.length}
                onClick={() =>
                  void recordEquityEvents(companyId, selected).then((ok) => ok && setSelected([]))
                }
              >
                Record {selected.length || ""}
              </Button>
            </div>
          }
          bodyClassName="p-0"
        >
          <p className="px-3.5 pb-2 text-xs text-muted-foreground">
            Recording is permanent: check the dates, quantities and prices first. Record transfers
            together with the allotments they depend on.
          </p>
          <ul>
            {drafts.map((e) => (
              <li key={e.id} className="flex items-start gap-3 border-t px-3.5 py-2.5">
                <Checkbox
                  className="mt-0.5"
                  aria-label={`Select ${describeEvent(e, tables)}`}
                  checked={selected.includes(e.id)}
                  onCheckedChange={(v) =>
                    setSelected((s) => (v ? [...s, e.id] : s.filter((x) => x !== e.id)))
                  }
                />
                <EventLine e={e} tables={tables} />
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {recorded.length > 0 && (
        <Panel title="History" bodyClassName="p-0">
          <ul>
            {recorded.map((e) => (
              <li
                key={e.id}
                className={cn(
                  "flex items-start gap-3 border-t px-3.5 py-2.5 first:border-t-0",
                  (reversed.has(e.id) || e.kind === "reversal") && "text-muted-foreground",
                )}
              >
                <EventLine e={e} tables={tables} reversed={reversed.has(e.id)} />
                {e.kind !== "reversal" && !reversed.has(e.id) && (
                  <Button size="sm" variant="ghost" onClick={() => setReversing(e)}>
                    Reverse
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <p className="text-xs text-muted-foreground">
        A record of your shares, not legal advice. Allotments and transfers need the right board and
        shareholder approvals and Companies House filings; get them checked before you record them.
        SH01 deadlines appear in{" "}
        <Link to="/legal" className="underline">
          Stay legal
        </Link>
        .
      </p>

      <AddEventDialog open={dialog === "event"} onClose={() => setDialog(null)} />
      <PeopleDialog open={dialog === "people"} onClose={() => setDialog(null)} />
      <ImportDialog open={dialog === "import"} onClose={() => setDialog(null)} />
      <ReverseDialog event={reversing} onClose={() => setReversing(null)} />
    </div>
  );
}

function EventLine({
  e,
  tables,
  reversed,
}: {
  e: EquityEvent;
  tables: Parameters<typeof describeEvent>[1];
  reversed?: boolean;
}) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{EVENT_LABELS[e.kind]}</span>
        <span className="text-xs text-muted-foreground">{fmtDate(e.effective_date)}</span>
        {e.tax_relief !== "none" && <Pill tone="info">{TAX_RELIEF_LABELS[e.tax_relief]}</Pill>}
        {e.on_incorporation && <Pill>On incorporation</Pill>}
        {reversed && <Pill>Reversed</Pill>}
      </div>
      <p className="text-sm">{describeEvent(e, tables)}</p>
      <p className="text-xs text-muted-foreground">
        {e.price_per_share_pence !== null && e.kind !== "reversal"
          ? `${fmtPricePence(e.price_per_share_pence)} a share · ${gbp((e.quantity * e.price_per_share_pence) / 100)}`
          : ""}
        {e.note
          ? `${e.price_per_share_pence !== null && e.kind !== "reversal" ? " · " : ""}${e.note}`
          : ""}
      </p>
    </div>
  );
}

// Ownership at a glance: the largest holders, the rest grouped. Shades of ink, labelled below.
function OwnershipBar({ lines }: { lines: { name: string; pct: number }[] }) {
  if (!lines.length) return null;
  const top = lines.slice(0, 5);
  const rest = lines.slice(5).reduce((s, l) => s + l.pct, 0);
  const parts = rest > 0 ? [...top, { name: "Everyone else", pct: rest }] : top;
  const shade = (i: number) => 1 - i * (0.75 / Math.max(parts.length - 1, 1));
  return (
    <div className="px-3.5 pb-3">
      <div
        className="flex h-3 overflow-hidden rounded-pill bg-muted"
        role="img"
        aria-label={parts.map((p) => `${p.name} ${fmtPct(p.pct)}`).join(", ")}
      >
        {parts.map((p, i) => (
          <div
            key={p.name}
            className="h-full bg-ink"
            style={{ width: `${p.pct}%`, opacity: shade(i) }}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {parts.map((p, i) => (
          <li key={p.name} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink" style={{ opacity: shade(i) }} />
            {p.name} <span className="tabular text-muted-foreground">{fmtPct(p.pct)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AddEventDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, companyId, now, addEquityDraft } = useStore();
  const classes = db.share_classes.filter((c) => c.company_id === companyId);
  const holders = db.stakeholders.filter((s) => s.company_id === companyId);
  const blank = (): NewEquityEvent => ({
    kind: "allotment",
    effective_date: isoDay(now),
    share_class_id: classes[0]?.id ?? "",
    from_stakeholder_id: null,
    to_stakeholder_id: null,
    quantity: 0,
    price_per_share_pence: null,
    tax_relief: "none",
    note: "",
    on_incorporation: false,
  });
  const [e, setE] = useState<NewEquityEvent>(blank);
  const [price, setPrice] = useState("");
  const set = (patch: Partial<NewEquityEvent>) => setE((x) => ({ ...x, ...patch }));
  const needsFrom = e.kind !== "allotment";
  const needsTo = e.kind === "allotment" || e.kind === "transfer";
  async function save() {
    const pounds = price.trim() ? Number(price.replace(/[£,]/g, "")) : null;
    if (pounds !== null && !(pounds >= 0)) return void toast.error("The price isn't a number");
    const ok = await addEquityDraft(companyId, {
      ...e,
      share_class_id: e.share_class_id || classes[0]?.id || "",
      from_stakeholder_id: needsFrom ? e.from_stakeholder_id : null,
      to_stakeholder_id: needsTo ? e.to_stakeholder_id : null,
      price_per_share_pence: pounds === null ? null : Math.round(pounds * 100 * 1e6) / 1e6,
    });
    if (ok) {
      toast.success("Added as a draft. Record it when it's checked.");
      setE(blank());
      setPrice("");
      onClose();
    }
  }
  const holderSelect = (
    id: string,
    label: string,
    value: string | null,
    onChange: (v: string) => void,
  ) => (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value ?? ""} onValueChange={onChange}>
        <SelectTrigger id={id}>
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
    </div>
  );
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add an equity event</DialogTitle>
          <DialogDescription>
            It's saved as a draft. Nothing is final until you record it.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="ev-kind">Event</Label>
            <Select
              value={e.kind}
              onValueChange={(v) =>
                set({
                  kind: v as NewEquityEvent["kind"],
                  tax_relief: v === "allotment" ? e.tax_relief : "none",
                  on_incorporation: v === "allotment" ? e.on_incorporation : false,
                })
              }
            >
              <SelectTrigger id="ev-kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["allotment", "transfer", "buyback", "cancellation"] as const).map((k) => (
                  <SelectItem key={k} value={k}>
                    {EVENT_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="ev-date">Date</Label>
            <Input
              id="ev-date"
              type="date"
              max={isoDay(now)}
              value={e.effective_date}
              onChange={(x) => set({ effective_date: x.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ev-class">Share class</Label>
            <Select
              value={e.share_class_id || classes[0]?.id || ""}
              onValueChange={(v) => set({ share_class_id: v })}
            >
              <SelectTrigger id="ev-class">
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
          </div>
          <div className="space-y-1">
            <Label htmlFor="ev-qty">Number of shares</Label>
            <Input
              id="ev-qty"
              inputMode="numeric"
              value={e.quantity ? String(e.quantity) : ""}
              onChange={(x) => set({ quantity: Number(x.target.value.replace(/[^\d]/g, "")) })}
            />
          </div>
          {needsFrom &&
            holderSelect("ev-from", "From", e.from_stakeholder_id, (v) =>
              set({ from_stakeholder_id: v }),
            )}
          {needsTo &&
            holderSelect(
              "ev-to",
              e.kind === "allotment" ? "Allotted to" : "To",
              e.to_stakeholder_id,
              (v) => set({ to_stakeholder_id: v }),
            )}
          {e.kind !== "cancellation" && (
            <div className="space-y-1">
              <Label htmlFor="ev-price">Price per share (£)</Label>
              <Input
                id="ev-price"
                inputMode="decimal"
                placeholder="e.g. 1.20, or 0.0001 at nominal"
                value={price}
                onChange={(x) => setPrice(x.target.value)}
              />
            </div>
          )}
          {e.kind === "allotment" && (
            <div className="space-y-1">
              <Label htmlFor="ev-relief">Tax relief</Label>
              <Select
                value={e.tax_relief}
                onValueChange={(v) => set({ tax_relief: v as TaxRelief })}
              >
                <SelectTrigger id="ev-relief">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(TAX_RELIEF_LABELS) as TaxRelief[]).map((k) => (
                    <SelectItem key={k} value={k}>
                      {TAX_RELIEF_LABELS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {e.kind === "allotment" && (
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Checkbox
                checked={e.on_incorporation}
                onCheckedChange={(v) => set({ on_incorporation: v === true })}
              />
              Subscriber shares taken on incorporation (no SH01 needed)
            </label>
          )}
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="ev-note">Note</Label>
            <Input
              id="ev-note"
              placeholder="e.g. Pre-seed round, board resolution 14 Oct"
              value={e.note}
              onChange={(x) => set({ note: x.target.value })}
            />
          </div>
        </div>
        {!holders.length && (
          <p className="text-sm text-muted-foreground">
            Add a holder first, under Holders and classes.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => void save()} disabled={!e.quantity}>
            Save draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PeopleDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, companyId, createShareClass, saveStakeholder } = useStore();
  const classes = db.share_classes.filter((c) => c.company_id === companyId);
  const holders = db.stakeholders.filter((s) => s.company_id === companyId);
  const [cls, setCls] = useState({ name: "", nominal: "0.0001", pref: false });
  const [editing, setEditing] = useState<Partial<Stakeholder> | null>(null);
  async function addClass() {
    const nominal = Number(cls.nominal);
    if (!(nominal >= 0)) return void toast.error("The nominal value isn't a number");
    const id = await createShareClass(companyId, {
      name: cls.name,
      nominal_value_pence: Math.round(nominal * 100 * 1e6) / 1e6,
      votes_per_share: 1,
      liquidation_pref_multiple: cls.pref ? 1 : 0,
      participating: false,
      seniority: cls.pref ? 1 : 0,
    });
    if (id) setCls({ name: "", nominal: "0.0001", pref: false });
  }
  async function saveHolder() {
    if (!editing) return;
    const id = await saveStakeholder(companyId, {
      ...(editing.id ? { id: editing.id } : {}),
      kind: editing.kind ?? "person",
      name: editing.name ?? "",
      email: editing.email ?? "",
      is_founder: editing.is_founder ?? false,
      is_employee: editing.is_employee ?? false,
    });
    if (id) setEditing(null);
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Holders and share classes</DialogTitle>
        </DialogHeader>
        <section className="space-y-2">
          <h3 className="label-caps text-xs">Share classes</h3>
          <ul className="space-y-1 text-sm">
            {classes.map((c) => (
              <li key={c.id} className="flex justify-between gap-2">
                <span>{c.name}</span>
                <span className="text-muted-foreground">
                  {fmtPricePence(c.nominal_value_pence)} nominal
                  {c.liquidation_pref_multiple > 0 &&
                    ` · ${c.liquidation_pref_multiple}x preference`}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor="cls-name">New class</Label>
              <Input
                id="cls-name"
                placeholder="e.g. Ordinary"
                value={cls.name}
                onChange={(e) => setCls({ ...cls, name: e.target.value })}
              />
            </div>
            <div className="w-32 space-y-1">
              <Label htmlFor="cls-nominal">Nominal (£)</Label>
              <Input
                id="cls-nominal"
                inputMode="decimal"
                value={cls.nominal}
                onChange={(e) => setCls({ ...cls, nominal: e.target.value })}
              />
            </div>
            <label className="flex h-9 items-center gap-2 text-sm">
              <Checkbox
                checked={cls.pref}
                onCheckedChange={(v) => setCls({ ...cls, pref: v === true })}
              />
              1x preference
            </label>
            <Button size="sm" onClick={() => void addClass()} disabled={!cls.name.trim()}>
              Add class
            </Button>
          </div>
        </section>
        <section className="space-y-2 border-t pt-3">
          <div className="flex items-center justify-between">
            <h3 className="label-caps text-xs">Holders</h3>
            <Button size="sm" variant="outline" onClick={() => setEditing({ kind: "person" })}>
              Add holder
            </Button>
          </div>
          <ul className="space-y-1 text-sm">
            {holders.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-2">
                <span>
                  {h.name}
                  {h.is_founder && <span className="text-muted-foreground"> · founder</span>}
                  {h.email && <span className="text-muted-foreground"> · {h.email}</span>}
                </span>
                <Button size="sm" variant="ghost" onClick={() => setEditing(h)}>
                  Edit
                </Button>
              </li>
            ))}
          </ul>
          {editing && (
            <div className="grid gap-2 rounded-card border p-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="h-name">Name</Label>
                <Input
                  id="h-name"
                  value={editing.name ?? ""}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="h-email">Email</Label>
                <Input
                  id="h-email"
                  type="email"
                  value={editing.email ?? ""}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="h-kind">Kind</Label>
                <Select
                  value={editing.kind ?? "person"}
                  onValueChange={(v) => setEditing({ ...editing, kind: v as StakeholderKind })}
                >
                  <SelectTrigger id="h-kind">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STAKEHOLDER_KINDS.map((k) => (
                      <SelectItem key={k.value} value={k.value}>
                        {k.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col justify-end gap-1 text-sm">
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={editing.is_founder ?? false}
                    onCheckedChange={(v) => setEditing({ ...editing, is_founder: v === true })}
                  />
                  Founder
                </label>
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={editing.is_employee ?? false}
                    onCheckedChange={(v) => setEditing({ ...editing, is_employee: v === true })}
                  />
                  Employee
                </label>
              </div>
              <div className="flex gap-2 sm:col-span-2">
                <Button size="sm" onClick={() => void saveHolder()}>
                  Save holder
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}

const SAMPLE = `Holder,Email,Class,Shares,Price per share,Date,Tax relief
Aisha Grant,aisha@example.com,Ordinary,800000,0.0001,12/01/2026,
Fiona Lamb,fiona@example.com,Ordinary,50000,1.00,14/10/2026,SEIS`;

function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { companyId, importCapTable } = useStore();
  const [text, setText] = useState("");
  const parsed = useMemo(() => (text.trim() ? parseCapTableCsv(text) : null), [text]);
  async function go(rows: CapTableRow[]) {
    const n = await importCapTable(companyId, rows);
    if (n !== null) {
      toast.success(
        `${n} ${n === 1 ? "allotment" : "allotments"} added as drafts. Check them, then record.`,
      );
      setText("");
      onClose();
    }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Import a cap table</DialogTitle>
          <DialogDescription>
            Paste a CSV, or choose a file, with a Holder and a Shares column. Optional: Email, Kind,
            Class, Price per share (£), Date and Tax relief. Each row becomes a draft allotment; new
            holders and classes are added by name.
          </DialogDescription>
        </DialogHeader>
        <Input
          type="file"
          accept=".csv,text/csv"
          aria-label="Choose a CSV file"
          onChange={(e) => void e.target.files?.[0]?.text().then(setText)}
        />
        <Textarea
          rows={7}
          className="font-mono text-xs"
          placeholder={SAMPLE}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {parsed && (
          <div className="text-sm">
            {parsed.errors.length ? (
              <ul className="space-y-0.5 text-destructive">
                {parsed.errors.slice(0, 6).map((er) => (
                  <li key={er}>{er}</li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">
                {parsed.rows.length} {parsed.rows.length === 1 ? "row" : "rows"},{" "}
                {fmtShares(parsed.rows.reduce((s, r) => s + r.shares, 0))} shares.
              </p>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!parsed || !!parsed.errors.length || !parsed.rows.length}
            onClick={() => parsed && void go(parsed.rows)}
          >
            Import as drafts
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReverseDialog({ event, onClose }: { event: EquityEvent | null; onClose: () => void }) {
  const { db, reverseEquityEvent } = useStore();
  const [reason, setReason] = useState("");
  return (
    <Dialog open={!!event} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reverse this event?</DialogTitle>
          <DialogDescription>
            {event &&
              `${describeEvent(event, db)} on ${fmtDate(event.effective_date)}. It disappears from every "as at" view; both the event and its reversal stay in the history.`}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="rev-reason">Why</Label>
          <Input
            id="rev-reason"
            placeholder="e.g. Entered with the wrong quantity"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={!reason.trim()}
            onClick={() =>
              event &&
              void reverseEquityEvent(event.id, reason).then((ok) => {
                if (ok) {
                  toast.success("Reversed.");
                  setReason("");
                  onClose();
                }
              })
            }
          >
            Reverse
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
