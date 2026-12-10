import { createFileRoute } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { PageHeader, Panel, Pill, humanise } from "@/components/mission/primitives";
import { pageHead } from "@/lib/seo";
import { DocumentsPage } from "@/components/mission/WorkspacePages";
import { RouteTabs } from "@/components/mission/RouteTabs";
import { EquityPage } from "@/components/mission/Equity";
import { ModellerPage, OptionsPage } from "@/components/mission/EquityPlanning";
import { ReadinessPage } from "@/components/mission/Readiness";
import { SpinoutPage } from "@/components/mission/Spinout";
import { InvestorUpdateButton } from "@/components/mission/SkillButtons";
import { fmtDate } from "@/lib/format";
import type { InvestorStage } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type RaiseTab = "pipeline" | "equity" | "options" | "modeller" | "readiness" | "spinout";
const RAISE_TABS: RaiseTab[] = [
  "pipeline",
  "equity",
  "options",
  "modeller",
  "readiness",
  "spinout",
];

export const Route = createFileRoute("/_app/raise")({
  head: () => pageHead("Raise", "Investor pipeline, grants, competitions and your cap table."),
  // ?tab=equity|options|modeller|readiness|spinout; the pipeline has no param.
  validateSearch: (search: Record<string, unknown>): { tab?: Exclude<RaiseTab, "pipeline"> } =>
    RAISE_TABS.includes(search["tab"] as RaiseTab) && search["tab"] !== "pipeline"
      ? { tab: search["tab"] as Exclude<RaiseTab, "pipeline"> }
      : {},
  component: Raise,
});

const STAGES: InvestorStage[] = [
  "researching",
  "contacted",
  "meeting",
  "diligence",
  "committed",
  "passed",
];

function Raise() {
  const { tab = "pipeline" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <div>
      <PageHeader
        title="Raise"
        description="Your investor pipeline, grants, and who owns what."
        actions={tab === "pipeline" ? <InvestorUpdateButton /> : undefined}
      />
      <RouteTabs<RaiseTab>
        label="Raise"
        value={RAISE_TABS.includes(tab) ? tab : "pipeline"}
        onValueChange={(t) =>
          void navigate({ search: t === "pipeline" ? {} : { tab: t }, replace: true })
        }
        tabs={[
          { value: "pipeline", label: "Pipeline", content: <Pipeline /> },
          { value: "equity", label: "Equity", content: <EquityPage /> },
          { value: "options", label: "Options", content: <OptionsPage /> },
          { value: "modeller", label: "Modeller", content: <ModellerPage /> },
          { value: "readiness", label: "Readiness", content: <ReadinessPage /> },
          { value: "spinout", label: "Spinout", content: <SpinoutPage /> },
        ]}
      />
    </div>
  );
}

function Pipeline() {
  const { db, companyId, moveInvestor } = useStore();
  const list = db.investors.filter((i) => i.company_id === companyId);
  const grants = db.grants.filter((g) => g.company_id === companyId);
  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">
        Move investors between stages as conversations move on: drag a card, or pick its stage.
      </p>
      <div className="-mx-4 overflow-x-auto px-4 pb-2">
        <div className="grid min-w-[1000px] grid-cols-6 gap-3">
          {STAGES.map((s) => (
            <div
              key={s}
              className="rounded-xl bg-muted/50 p-2"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => void moveInvestor(e.dataTransfer.getData("id"), s)}
            >
              <p
                className={cn(
                  "px-2 py-1.5 text-xs font-medium",
                  s === "committed"
                    ? "text-success"
                    : s === "passed"
                      ? "text-destructive"
                      : "text-muted-foreground",
                )}
              >
                {humanise(s)}{" "}
                <span className="tabular">· {list.filter((i) => i.stage === s).length}</span>
              </p>
              <div className="min-h-24 space-y-2">
                {list
                  .filter((i) => i.stage === s)
                  .map((i) => (
                    <div
                      key={i.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("id", i.id)}
                      className="cursor-grab rounded-lg border bg-card p-3 shadow-card active:cursor-grabbing"
                    >
                      <p className="text-sm font-medium">{i.name}</p>
                      <p className="text-xs text-muted-foreground">{i.firm}</p>
                      <p className="mt-2 text-xs leading-snug">{i.notes}</p>
                      {/* Drag needs a mouse; this works with touch and keyboard (bug B11). */}
                      <Select
                        value={i.stage}
                        onValueChange={(v) => void moveInvestor(i.id, v as InvestorStage)}
                      >
                        <SelectTrigger
                          className="mt-2 h-8 text-xs"
                          aria-label={`Stage for ${i.name}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STAGES.map((st) => (
                            <SelectItem key={st} value={st}>
                              {humanise(st)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <Panel title="Grants & competitions" className="mt-6" bodyClassName="p-0">
        <ul>
          {!grants.length && (
            <li className="p-4 text-sm text-muted-foreground">
              No grants tracked yet. Ask Sol to find ones you're eligible for.
            </li>
          )}
          {grants.map((g) => (
            <li
              key={g.id}
              className="flex flex-wrap items-center gap-3 border-b px-4 py-3 last:border-0"
            >
              <span className="flex-1 text-sm font-medium">{g.name}</span>
              <span className="text-sm">{g.amount}</span>
              {g.deadline && (
                <span className="text-xs text-muted-foreground">Closes {fmtDate(g.deadline)}</span>
              )}
              <Pill tone={g.status === "Drafting" ? "info" : "neutral"}>{g.status}</Pill>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel className="mt-4">
        <DocumentsPage embedded only={["Pitch one-pager"]} />
      </Panel>
    </div>
  );
}
