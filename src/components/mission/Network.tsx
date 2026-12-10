// co-fndr (Phase 31): requests for co-founders, roles, student projects and expert help, drafted
// here and sent to the co-fndr network by a founder through Network Connect, which shares only the
// fields the founder chose (D125). The network moderates everything on its side.
import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { useCompanyRole, useStore } from "@/lib/store";
import {
  NETWORK_FIELDS,
  networkTextProblem,
  PILLARS,
  REQUEST_KINDS,
  type NetworkField,
  type NetworkRequest,
  type Pillar,
  type RequestInput,
  type RequestKind,
} from "@/lib/network";
import { fmtDate } from "@/lib/format";
import { Panel, Pill, StatusPill } from "./primitives";

const PAY_LABELS: Record<NetworkRequest["pay"], string> = {
  paid: "Paid",
  unpaid: "Unpaid",
  equity: "Equity",
  credit_only: "Academic credit only",
};

export function NetworkPage() {
  const { db, companyId, mode } = useStore();
  const role = useCompanyRole(companyId);
  const [editing, setEditing] = useState<RequestInput | null>(null);
  if (role !== "founder" && role !== "teammate")
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">
          Founders and teammates draft network requests.
        </p>
      </Panel>
    );
  const requests = db.network_requests.filter((r) => r.company_id === companyId);
  return (
    <div className="space-y-4">
      <ConnectPanel />
      <Panel
        title="Requests"
        action={
          <Button
            size="sm"
            onClick={() =>
              setEditing({
                kind: "student_project",
                title: "",
                description: "",
                skills: [],
                commitment: "",
                pay: "credit_only",
                academic_credit: true,
                pillar: null,
                closes_on: null,
              })
            }
          >
            <Plus className="h-4 w-4" /> New request
          </Button>
        }
      >
        {editing && <RequestForm value={editing} onDone={() => setEditing(null)} />}
        <ul className="divide-y">
          {requests.map((r) => (
            <RequestRow
              key={r.id}
              r={r}
              founder={role === "founder"}
              onEdit={() => setEditing({ ...r, id: r.id })}
            />
          ))}
          {!requests.length && !editing && (
            <li className="py-2 text-sm text-muted-foreground">
              No requests yet. Ask the network for a co-founder, an early hire, a student project or
              an hour with an expert.
            </li>
          )}
        </ul>
      </Panel>
      <p className="text-xs text-muted-foreground">
        co-fndr is run separately from founderOS and moderates every post. Nothing here can
        advertise an investment: the network introduces founders to funders at its events.
        {mode === "demo" ? " In the demo, sent requests show as live straight away." : ""}
      </p>
    </div>
  );
}

function ConnectPanel() {
  const { db, companyId, connectNetwork, disconnectNetwork } = useStore();
  const founder = useCompanyRole(companyId) === "founder";
  const conn = db.network_connections.find((c) => c.company_id === companyId);
  const [fields, setFields] = useState<NetworkField[]>(
    conn?.fields.length ? conn.fields : ["request_text", "company_name"],
  );
  const [open, setOpen] = useState(false);
  if (conn?.connected && !open)
    return (
      <Panel title="Network Connect" action={<Pill tone="success">Connected</Pill>}>
        <p className="text-sm">
          Connected since {fmtDate(conn.connected_at ?? new Date())}. Sharing:{" "}
          {conn.fields
            .map((f) => NETWORK_FIELDS.find((x) => x.value === f)?.label.toLowerCase())
            .join("; ")}
          .
        </p>
        {founder && (
          <div className="mt-2 flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
              Change what's shared
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                void disconnectNetwork(companyId).then(
                  (ok) => ok && toast.success("Disconnected. Sent requests are being withdrawn."),
                )
              }
            >
              Disconnect
            </Button>
          </div>
        )}
      </Panel>
    );
  return (
    <Panel title="Network Connect">
      <p className="text-sm text-muted-foreground">
        Choose exactly what goes to co-fndr when you send a request. It's one-way, and disconnecting
        withdraws everything you've sent.
      </p>
      <ul className="mt-2 space-y-1.5">
        {NETWORK_FIELDS.map((f) => (
          <li key={f.value}>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={fields.includes(f.value)}
                disabled={f.required || !founder}
                onCheckedChange={(v) =>
                  setFields((x) => (v ? [...x, f.value] : x.filter((y) => y !== f.value)))
                }
              />
              {f.label}
              {f.required && <span className="text-xs text-muted-foreground">(needed)</span>}
            </label>
          </li>
        ))}
      </ul>
      {founder ? (
        <Button
          size="sm"
          className="mt-3"
          onClick={() =>
            void connectNetwork(companyId, fields).then((ok) => {
              if (ok) {
                toast.success("Connected to co-fndr.");
                setOpen(false);
              }
            })
          }
        >
          {conn?.connected ? "Save" : "Connect"}
        </Button>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">A founder connects the company.</p>
      )}
    </Panel>
  );
}

function RequestRow({
  r,
  founder,
  onEdit,
}: {
  r: NetworkRequest;
  founder: boolean;
  onEdit: () => void;
}) {
  const { submitNetworkRequest, closeNetworkRequest, deleteNetworkRequest } = useStore();
  return (
    <li className="flex flex-wrap items-start gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{r.title}</span>
          <Pill tone="info">{REQUEST_KINDS[r.kind].label}</Pill>
          <StatusPill
            status={r.status === "live" ? "published" : r.status === "matched" ? "done" : r.status}
          />
        </div>
        <p className="text-sm text-muted-foreground">{r.description}</p>
        <p className="text-xs text-muted-foreground">
          {[
            r.commitment,
            PAY_LABELS[r.pay],
            r.academic_credit ? "can count for academic credit" : "",
            r.pillar ? PILLARS[r.pillar] : "",
            r.skills.join(", "),
            r.submitted_at ? `sent ${fmtDate(r.submitted_at)}` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      {r.status === "draft" && (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={onEdit}>
            Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void deleteNetworkRequest(r.id)}>
            Delete
          </Button>
          {founder && (
            <Button
              size="sm"
              onClick={() =>
                void submitNetworkRequest(r.id).then(
                  (ok) => ok && toast.success("Sent to co-fndr."),
                )
              }
            >
              Send to co-fndr
            </Button>
          )}
        </div>
      )}
      {founder && ["submitted", "live", "matched"].includes(r.status) && (
        <Button size="sm" variant="ghost" onClick={() => void closeNetworkRequest(r.id)}>
          Close
        </Button>
      )}
    </li>
  );
}

function RequestForm({ value, onDone }: { value: RequestInput; onDone: () => void }) {
  const { companyId, saveNetworkRequest } = useStore();
  const [r, setR] = useState(value);
  const [skills, setSkills] = useState(value.skills.join(", "));
  const set = (p: Partial<RequestInput>) => setR((x) => ({ ...x, ...p }));
  const problem = networkTextProblem(`${r.title} ${r.description}`);
  return (
    <div className="mb-3 grid gap-3 rounded-card border p-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor="nr-kind">Looking for</Label>
        <Select value={r.kind} onValueChange={(v) => set({ kind: v as RequestKind })}>
          <SelectTrigger id="nr-kind">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(REQUEST_KINDS) as RequestKind[]).map((k) => (
              <SelectItem key={k} value={k}>
                {REQUEST_KINDS[k].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">{REQUEST_KINDS[r.kind].hint}</p>
      </div>
      <div className="space-y-1">
        <Label htmlFor="nr-title">Title</Label>
        <Input id="nr-title" value={r.title} onChange={(e) => set({ title: e.target.value })} />
      </div>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor="nr-desc">What you need</Label>
        <Textarea
          id="nr-desc"
          rows={3}
          value={r.description}
          onChange={(e) => set({ description: e.target.value })}
        />
        {problem && <p className="text-sm text-destructive">{problem}</p>}
      </div>
      <div className="space-y-1">
        <Label htmlFor="nr-skills">Skills (comma separated)</Label>
        <Input id="nr-skills" value={skills} onChange={(e) => setSkills(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="nr-commit">Commitment</Label>
        <Input
          id="nr-commit"
          placeholder="e.g. 6 weeks, 5 hours a week"
          value={r.commitment}
          onChange={(e) => set({ commitment: e.target.value })}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="nr-pay">Paid?</Label>
        <Select value={r.pay} onValueChange={(v) => set({ pay: v as NetworkRequest["pay"] })}>
          <SelectTrigger id="nr-pay">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(PAY_LABELS) as NetworkRequest["pay"][]).map((k) => (
              <SelectItem key={k} value={k}>
                {PAY_LABELS[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {r.pay === "equity" && (
          <p className="text-xs text-muted-foreground">
            Anyone offered equity should take independent advice; agree splits in writing.
          </p>
        )}
        {r.pay === "unpaid" && r.kind === "role" && (
          <p className="text-xs text-muted-foreground">
            Unpaid roles must follow UK minimum wage rules for internships.
          </p>
        )}
      </div>
      {r.kind === "expert_help" ? (
        <div className="space-y-1">
          <Label htmlFor="nr-pillar">Area</Label>
          <Select value={r.pillar ?? ""} onValueChange={(v) => set({ pillar: v as Pillar })}>
            <SelectTrigger id="nr-pillar">
              <SelectValue placeholder="Choose an area" />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(PILLARS) as Pillar[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {PILLARS[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <label className="flex items-center justify-between gap-2 self-end text-sm">
          Can count towards a student's academic credit
          <Switch
            checked={r.academic_credit}
            onCheckedChange={(v) => set({ academic_credit: v })}
          />
        </label>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <Button
          size="sm"
          disabled={!r.title.trim() || !!problem}
          onClick={() =>
            void saveNetworkRequest(companyId, {
              ...r,
              skills: skills.split(","),
            }).then((id) => {
              if (id) {
                toast.success("Saved as a draft.");
                onDone();
              }
            })
          }
        >
          Save draft
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
