// Spinout mode (Phase 30). Raise → Spinout for founders: the deal with the university, its stake
// against what was agreed and against published guidance, consent requests, and what the
// university may see. /institution for university staff: the portfolio and consent decisions.
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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
import { fmtPct } from "@/lib/equity";
import {
  BENCHMARKS,
  COMMON_CONSENT_MATTERS,
  SECTOR_LABELS,
  type PortfolioRow,
  type SpinoutConsent,
  type SpinoutSector,
  type SpinoutSummary,
  type TermsInput,
} from "@/lib/spinouts";
import { fmtDate, gbp } from "@/lib/format";
import { Panel, Pill, Readout, StatusPill, humanise } from "./primitives";

export function SpinoutPage() {
  const { companyId } = useStore();
  if (useCompanyRole(companyId) !== "founder")
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">
          Only founders can see and change the spinout terms.
        </p>
      </Panel>
    );
  return <Spinout />;
}

function useSummary(companyId: string, a: unknown, b?: unknown) {
  const { loadSpinoutSummary } = useStore();
  const [s, setS] = useState<SpinoutSummary | null>(null);
  // Reload when the terms or the cap table change (a and b), not on every render.
  useEffect(() => {
    let live = true;
    void loadSpinoutSummary(companyId).then((r) => live && setS(r));
    return () => {
      live = false;
    };
  }, [companyId, loadSpinoutSummary, a, b]);
  return s;
}

function Spinout() {
  const { db, companyId, setInstitutionSharing } = useStore();
  const terms = db.spinout_terms.find((t) => t.company_id === companyId);
  const summary = useSummary(companyId, terms, db.equity_events);
  const institution = db.institutions.find((i) => i.id === terms?.institution_id);
  const sharing = db.institution_sharing.find(
    (x) => x.company_id === companyId && x.institution_id === terms?.institution_id,
  );
  const bench = terms ? BENCHMARKS[terms.sector] : null;
  return (
    <div className="space-y-4">
      {!terms && (
        <Panel>
          <p className="text-sm text-muted-foreground">
            Spun out of a university? Record the deal here: the university's stake, the IP and what
            needs its consent. The university's technology transfer office sees these terms and a
            summary of its stake, never your full cap table.
          </p>
        </Panel>
      )}
      {terms && summary && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Panel>
            <Readout
              label="University now"
              value={summary.university_pct === null ? "—" : fmtPct(summary.university_pct)}
              note={
                summary.equity_pct_agreed !== null
                  ? `${fmtPct(summary.equity_pct_agreed)} agreed`
                  : undefined
              }
            />
          </Panel>
          <Panel>
            <Readout
              label="Founders"
              value={summary.founders_pct === null ? "—" : fmtPct(summary.founders_pct)}
            />
          </Panel>
          <Panel>
            <Readout
              label="Everyone else"
              value={summary.others_pct === null ? "—" : fmtPct(summary.others_pct)}
            />
          </Panel>
          <Panel>
            <Readout
              label="Anti-dilution"
              value={summary.anti_dilution_active ? "Active" : "None"}
              note={
                terms.anti_dilution_until_pence
                  ? `Until ${gbp(terms.anti_dilution_until_pence / 100)} raised`
                  : undefined
              }
            />
          </Panel>
        </div>
      )}
      {terms && bench && (
        <Panel title="How the stake compares">
          <p className="text-sm">
            For {SECTOR_LABELS[terms.sector].toLowerCase()} spinouts, published guidance suggests a
            founding university stake of about{" "}
            <strong>
              {bench.low}–{bench.high}%
            </strong>{" "}
            ({bench.source}), with no anti-dilution protection.
            {terms.equity_pct_agreed !== null &&
              (terms.equity_pct_agreed > bench.high
                ? ` Your agreed ${fmtPct(terms.equity_pct_agreed)} is above that range; investors may ask about it.`
                : ` Your agreed ${fmtPct(terms.equity_pct_agreed)} is within or below that range.`)}
            {terms.anti_dilution_until_pence !== null &&
              " Your terms include anti-dilution, which the guidance advises against."}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Context, not advice: your university's own policy and your lawyers decide.
          </p>
        </Panel>
      )}
      <TermsForm key={terms ? "edit" : "new"} />
      {terms && <ConsentPanel />}
      {terms && institution && (
        <Panel title="What the university sees">
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              Show our fundraising total on {institution.name}'s portfolio. They always see your
              stage, team size and these terms; never your cap table.
            </span>
            <Switch
              checked={sharing?.share_raised ?? false}
              onCheckedChange={(v) => void setInstitutionSharing(companyId, institution.id, v)}
            />
          </label>
        </Panel>
      )}
    </div>
  );
}

function TermsForm() {
  const { db, companyId, saveSpinoutTerms } = useStore();
  const terms = db.spinout_terms.find((t) => t.company_id === companyId);
  const holders = db.stakeholders.filter(
    (s) => s.company_id === companyId && s.kind === "university",
  );
  const [f, setF] = useState<
    TermsInput & { pct: string; ad: string; royalty: string; matters: string }
  >(() => ({
    institution_id: terms?.institution_id ?? db.institutions[0]?.id ?? "",
    university_stakeholder_id: terms?.university_stakeholder_id ?? null,
    sector: terms?.sector ?? "software",
    ip_arrangement: terms?.ip_arrangement ?? "pending",
    ip_document_title: terms?.ip_document_title ?? "",
    equity_pct_agreed: terms?.equity_pct_agreed ?? null,
    anti_dilution_until_pence: terms?.anti_dilution_until_pence ?? null,
    royalty_pct: terms?.royalty_pct ?? null,
    consent_matters: terms?.consent_matters ?? [],
    tto_contact: terms?.tto_contact ?? "",
    status: terms?.status ?? "draft",
    pct: terms?.equity_pct_agreed?.toString() ?? "",
    ad: terms?.anti_dilution_until_pence ? String(terms.anti_dilution_until_pence / 100) : "",
    royalty: terms?.royalty_pct?.toString() ?? "",
    matters: (terms?.consent_matters ?? COMMON_CONSENT_MATTERS.slice(0, 3)).join("\n"),
  }));
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const num = (s: string) => (s.trim() ? Number(s.replace(/[£,%\s]/g, "")) : null);
  async function save() {
    const { pct, ad, royalty, matters, ...rest } = f;
    const ok = await saveSpinoutTerms(companyId, {
      ...rest,
      equity_pct_agreed: num(pct),
      anti_dilution_until_pence: num(ad) === null ? null : num(ad)! * 100,
      royalty_pct: num(royalty),
      consent_matters: matters.split("\n"),
    });
    if (ok) toast.success("Spinout terms saved.");
  }
  if (!db.institutions.length)
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">
          Your university isn't set up yet. Ask your programme lead to add it.
        </p>
      </Panel>
    );
  return (
    <Panel title={terms ? "Terms" : "Record your spinout terms"}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="sp-inst">University</Label>
          <Select value={f.institution_id} onValueChange={(v) => set({ institution_id: v })}>
            <SelectTrigger id="sp-inst">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {db.institutions.map((i) => (
                <SelectItem key={i.id} value={i.id}>
                  {i.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="sp-holder">Its holding on your cap table</Label>
          <Select
            value={f.university_stakeholder_id ?? "none"}
            onValueChange={(v) => set({ university_stakeholder_id: v === "none" ? null : v })}
          >
            <SelectTrigger id="sp-holder">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Not on the cap table yet</SelectItem>
              {holders.map((h) => (
                <SelectItem key={h.id} value={h.id}>
                  {h.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="sp-sector">Sector</Label>
          <Select value={f.sector} onValueChange={(v) => set({ sector: v as SpinoutSector })}>
            <SelectTrigger id="sp-sector">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(SECTOR_LABELS) as SpinoutSector[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {SECTOR_LABELS[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="sp-ip">The IP</Label>
          <Select
            value={f.ip_arrangement}
            onValueChange={(v) => set({ ip_arrangement: v as TermsInput["ip_arrangement"] })}
          >
            <SelectTrigger id="sp-ip">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="assignment">Assigned to the company</SelectItem>
              <SelectItem value="licence">Licensed to the company</SelectItem>
              <SelectItem value="none">No university IP</SelectItem>
              <SelectItem value="pending">Still being agreed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1 lg:col-span-2">
          <Label htmlFor="sp-doc">IP agreement</Label>
          <Input
            id="sp-doc"
            placeholder="e.g. Exclusive licence TU-2025-031"
            value={f.ip_document_title}
            onChange={(e) => set({ ip_document_title: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="sp-pct">University stake agreed (%)</Label>
          <Input
            id="sp-pct"
            inputMode="decimal"
            value={f.pct}
            onChange={(e) => set({ pct: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="sp-ad">Anti-dilution until raised (£, if any)</Label>
          <Input
            id="sp-ad"
            inputMode="decimal"
            value={f.ad}
            onChange={(e) => set({ ad: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="sp-roy">Royalty (%, if any)</Label>
          <Input
            id="sp-roy"
            inputMode="decimal"
            value={f.royalty}
            onChange={(e) => set({ royalty: e.target.value })}
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="sp-matters">Matters needing the university's consent (one a line)</Label>
          <Textarea
            id="sp-matters"
            rows={4}
            value={f.matters}
            onChange={(e) => set({ matters: e.target.value })}
          />
        </div>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="sp-tto">TTO contact</Label>
            <Input
              id="sp-tto"
              value={f.tto_contact}
              onChange={(e) => set({ tto_contact: e.target.value })}
            />
          </div>
          <label className="flex items-center justify-between gap-2 text-sm">
            Terms signed
            <Switch
              checked={f.status === "agreed"}
              onCheckedChange={(v) => set({ status: v ? "agreed" : "draft" })}
            />
          </label>
        </div>
      </div>
      <Button size="sm" className="mt-3" disabled={!f.institution_id} onClick={() => void save()}>
        Save terms
      </Button>
    </Panel>
  );
}

function ConsentPanel() {
  const { db, companyId, requestSpinoutConsent, decideSpinoutConsent } = useStore();
  const terms = db.spinout_terms.find((t) => t.company_id === companyId)!;
  const list = db.spinout_consents.filter((c) => c.company_id === companyId);
  const [matter, setMatter] = useState(terms.consent_matters[0] ?? "");
  const [detail, setDetail] = useState("");
  return (
    <Panel title="Consent requests">
      <div className="grid gap-2 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
        <div className="space-y-1">
          <Label htmlFor="cr-matter">Consent for</Label>
          <Input
            id="cr-matter"
            list="cr-matters"
            value={matter}
            onChange={(e) => setMatter(e.target.value)}
          />
          <datalist id="cr-matters">
            {terms.consent_matters.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </div>
        <div className="space-y-1">
          <Label htmlFor="cr-detail">Details for the TTO</Label>
          <Input id="cr-detail" value={detail} onChange={(e) => setDetail(e.target.value)} />
        </div>
        <Button
          size="sm"
          disabled={!matter.trim()}
          onClick={() =>
            void requestSpinoutConsent(companyId, matter, detail).then((ok) => {
              if (ok) {
                toast.success("Sent to the university.");
                setDetail("");
              }
            })
          }
        >
          Ask
        </Button>
      </div>
      <ul className="mt-3 divide-y">
        {list.map((c) => (
          <li key={c.id} className="flex flex-wrap items-start gap-2 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{c.matter}</p>
              <p className="text-xs text-muted-foreground">
                Asked {fmtDate(c.created_at)}
                {c.detail && ` · ${c.detail}`}
                {c.note && ` · TTO: ${c.note}`}
              </p>
            </div>
            <StatusPill
              status={
                c.status === "given" ? "approved" : c.status === "refused" ? "declined" : c.status
              }
            />
            {c.status === "pending" && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void decideSpinoutConsent(c.id, "withdrawn")}
              >
                Withdraw
              </Button>
            )}
          </li>
        ))}
        {!list.length && <li className="py-2 text-sm text-muted-foreground">No requests yet.</li>}
      </ul>
    </Panel>
  );
}

// Institution staff -------------------------------------------------------------------------

export function InstitutionPage() {
  const { db, user, loadPortfolio } = useStore();
  const mine = db.institutions.filter(
    (i) =>
      user.role === "admin" ||
      db.institution_members.some((m) => m.institution_id === i.id && m.user_id === user.id),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const inst = mine.find((i) => i.id === selected) ?? mine[0];
  const role = db.institution_members.find(
    (m) => m.institution_id === inst?.id && m.user_id === user.id,
  )?.role;
  const [rows, setRows] = useState<PortfolioRow[] | null>(null);
  const consents = db.spinout_consents.filter((c) => c.institution_id === inst?.id);
  useEffect(() => {
    if (!inst) return;
    let live = true;
    void loadPortfolio(inst.id).then((r) => live && setRows(r));
    return () => {
      live = false;
    };
  }, [inst, loadPortfolio, db.spinout_consents, db.institution_sharing]);
  if (!inst)
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">
          This view is for university and incubator staff. A platform admin can add you.
        </p>
      </Panel>
    );
  const pending = consents.filter((c) => c.status === "pending");
  const spinouts = rows?.filter((r) => r.spinout) ?? [];
  return (
    <div className="space-y-4">
      {mine.length > 1 && (
        <Select value={inst.id} onValueChange={setSelected}>
          <SelectTrigger className="w-72" aria-label="Institution">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {mine.map((i) => (
              <SelectItem key={i.id} value={i.id}>
                {i.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Panel>
          <Readout label="Ventures" value={rows?.length ?? "…"} />
        </Panel>
        <Panel>
          <Readout label="Spinouts" value={spinouts.length} />
        </Panel>
        <Panel>
          <Readout
            label="Raised (shared)"
            value={gbp(Math.round((rows ?? []).reduce((s, r) => s + (r.raised_gbp ?? 0), 0)))}
            note={`${(rows ?? []).filter((r) => r.raised_gbp !== null).length} sharing`}
          />
        </Panel>
        <Panel>
          <Readout label="Consents waiting" value={pending.length} />
        </Panel>
      </div>

      <Panel title={`Consent requests${role === "tto" ? "" : " (the TTO decides)"}`}>
        {!consents.length ? (
          <p className="text-sm text-muted-foreground">No requests.</p>
        ) : (
          <ul className="divide-y">
            {consents.map((c) => (
              <ConsentRow key={c.id} c={c} canDecide={role === "tto"} />
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Portfolio" bodyClassName="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Venture</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Cohort</TableHead>
              <TableHead className="text-right">Team</TableHead>
              <TableHead className="text-right">Raised</TableHead>
              <TableHead>Last active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(rows ?? []).map((r) => (
              <TableRow key={r.company_id}>
                <TableCell>
                  <span className="font-medium">{r.name}</span>
                  {r.spinout && (
                    <Pill className="ml-2" tone="primary">
                      Spinout
                    </Pill>
                  )}
                  {r.pending_consents > 0 && (
                    <Pill className="ml-2" tone="warning">
                      {r.pending_consents} waiting
                    </Pill>
                  )}
                </TableCell>
                <TableCell>{humanise(r.stage)}</TableCell>
                <TableCell className="text-muted-foreground">{r.cohort ?? "—"}</TableCell>
                <TableCell className="tabular text-right">{r.team_size}</TableCell>
                <TableCell className="tabular text-right">
                  {r.raised_gbp === null ? (
                    <span className="text-muted-foreground">Not shared</span>
                  ) : (
                    gbp(Math.round(r.raised_gbp))
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {r.last_activity ? fmtDate(r.last_activity) : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>

      {spinouts.map((r) => (
        <SpinoutCard key={r.company_id} companyId={r.company_id} name={r.name} />
      ))}

      <p className="text-xs text-muted-foreground">
        Founders choose whether to share fundraising figures. You see stages, team sizes, spinout
        terms and the university's stake, never a company's cap table, inbox or customers.
      </p>
    </div>
  );
}

function ConsentRow({ c, canDecide }: { c: SpinoutConsent; canDecide: boolean }) {
  const { db, decideSpinoutConsent } = useStore();
  const [note, setNote] = useState("");
  const company = db.companies.find((x) => x.id === c.company_id)?.name ?? "A venture";
  return (
    <li className="space-y-1 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{company}</span>
        <span className="text-sm">· {c.matter}</span>
        <StatusPill
          status={
            c.status === "given" ? "approved" : c.status === "refused" ? "declined" : c.status
          }
        />
      </div>
      {c.detail && <p className="text-sm text-muted-foreground">{c.detail}</p>}
      {c.status === "pending" && canDecide && (
        <div className="flex flex-wrap gap-2">
          <Input
            aria-label={`Note to ${company}`}
            placeholder="Note to the founders (optional)"
            className="h-8 max-w-sm"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Button size="sm" onClick={() => void decideSpinoutConsent(c.id, "given", note)}>
            Give consent
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void decideSpinoutConsent(c.id, "refused", note)}
          >
            Refuse
          </Button>
        </div>
      )}
      {c.note && <p className="text-xs text-muted-foreground">Note: {c.note}</p>}
    </li>
  );
}

function SpinoutCard({ companyId, name }: { companyId: string; name: string }) {
  const { db } = useStore();
  const terms = db.spinout_terms.find((t) => t.company_id === companyId);
  const s = useSummary(companyId, terms);
  if (!terms) return null;
  return (
    <Panel title={`${name} · spinout terms`}>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-xs text-muted-foreground">University stake</dt>
          <dd>
            {s?.university_pct !== null && s?.university_pct !== undefined
              ? fmtPct(s.university_pct)
              : "—"}
            {terms.equity_pct_agreed !== null && ` (agreed ${fmtPct(terms.equity_pct_agreed)})`}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">IP</dt>
          <dd>
            {humanise(terms.ip_arrangement)}
            {terms.ip_document_title && `: ${terms.ip_document_title}`}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Sector</dt>
          <dd>{SECTOR_LABELS[terms.sector]}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Status</dt>
          <dd>{terms.status === "agreed" ? "Signed" : "Draft"}</dd>
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <dt className="text-xs text-muted-foreground">Needs your consent</dt>
          <dd>{terms.consent_matters.join(" · ") || "Nothing listed"}</dd>
        </div>
      </dl>
    </Panel>
  );
}
