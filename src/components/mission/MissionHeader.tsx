import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Pause, Settings2 } from "lucide-react";
import { useCompany, useSolStatus, useStore, useEstimate } from "@/lib/store";
import { autoModeCost } from "@/lib/credits";
import {
  currentGate,
  gateDay,
  gateMetric,
  gateName,
  greeting,
  missionDay,
  type SolState,
} from "@/lib/mission";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AUTO_MODE_DEFAULT_HOURS, AutoModeDialog } from "./AutoModeDialog";

const TITLES = /^(dr|mr|mrs|ms|mx|prof)\.?$/i;
const firstName = (fullName: string) =>
  fullName.split(" ").find((p) => p && !TITLES.test(p)) ?? fullName;

const solWord: Record<SolState, string> = {
  working: "Working",
  idle: "Idle",
  waiting: "Waiting for you",
};
const solDot: Record<SolState, string> = {
  working: "bg-go",
  idle: "bg-muted-foreground",
  waiting: "bg-hold",
};

/** HQ header: greeting, phase, Sol's status, next-gate countdown and Auto Mode. */
export function MissionHeader({
  companyId,
  readOnly,
  onCustomise,
}: {
  companyId: string;
  readOnly?: boolean | undefined;
  /** Opens the HQ card settings. */
  onCustomise?: (() => void) | undefined;
}) {
  const { db, user, solTyping, stopAutoMode, now } = useStore();
  const session = db.auto_sessions.find(
    (s) => s.company_id === companyId && s.status === "running",
  );
  const autoPerHour = useEstimate("autoHour");
  const c = useCompany(companyId);
  const sol = useSolStatus(companyId);
  const [auto, setAuto] = useState(false);
  const gate = currentGate(db.stage_gates.filter((g) => g.company_id === companyId));
  const metric = gateMetric(gate);
  const day = missionDay(c, now);
  const gDay = gate ? gateDay(gate, c) : null;
  const until = gDay === null ? null : gDay - day;
  const solLine = session
    ? `Auto mode · ${session.spent_credits} of ${session.cap_credits} cr · until ${new Date(session.ends_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
    : sol.state === "working"
      ? sol.summary
      : sol.state === "waiting"
        ? `${sol.pending} waiting for your GO`
        : null;

  const waiting =
    db.approvals.filter((a) => a.company_id === companyId && a.status === "pending").length +
    db.captures.filter((x) => x.company_id === companyId && x.status === "review").length;
  const phase = `${c.stage.charAt(0).toUpperCase()}${c.stage.slice(1)} phase`;
  const cell = "flex min-w-0 flex-col gap-0.5 py-3.5 tab:px-5 tab:first:pl-0 tab:last:pr-0";
  const cellLabel = "text-[13px] text-muted-foreground";

  return (
    <section aria-labelledby="mission-phase" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate text-muted-foreground">
            {readOnly
              ? `Mission ${c.name} · mentor view`
              : `${greeting(now)}, ${firstName(user.full_name)}`}
          </p>
          <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
            <h1 id="mission-phase" className="display-num text-[38px] tab:text-[46px]">
              {phase}
            </h1>
            <span className="text-[13px] text-muted-foreground">
              Mission {c.name}
              {c.sector && c.sector !== "general" && (
                <span title="Stricter claims checks apply to everything Sol writes">
                  {" "}
                  · Regulated, {c.sector}
                  <span className="sr-only">: stricter claims checks apply</span>
                </span>
              )}
            </span>
          </div>
        </div>
        {!readOnly && (
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              className="min-h-11 bg-transparent"
              onClick={() => setAuto(true)}
            >
              Auto mode · {AUTO_MODE_DEFAULT_HOURS}h ≈{" "}
              {autoModeCost(AUTO_MODE_DEFAULT_HOURS, autoPerHour)} cr
            </Button>
            <AutoModeDialog companyId={companyId} open={auto} onOpenChange={setAuto} />
            {onCustomise && (
              <Button
                variant="outline"
                size="icon"
                className="size-11 bg-transparent"
                aria-label="Customise HQ"
                title="Customise HQ"
                onClick={onCustomise}
              >
                <Settings2 />
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-6 border-y tab:grid-cols-4 tab:gap-x-0 tab:divide-x">
        <div className={cell}>
          <span className={cellLabel}>Waiting for your GO</span>
          <span className={cn("display-num text-[34px]", waiting > 0 && "text-hold")}>
            {waiting}
          </span>
          {waiting > 0 && !readOnly ? (
            <Link to="/approvals" className="text-[13px] font-medium text-go hover:underline">
              Review now
            </Link>
          ) : (
            <span className="text-[13px] text-muted-foreground">
              {waiting > 0 ? "For the founders to decide" : "Nothing holding"}
            </span>
          )}
        </div>
        {gate && until !== null ? (
          <div className={cell}>
            <span className={cellLabel}>{gateName(gate.stage)}</span>
            <span className="display-num text-[34px]">
              {until >= 0 ? `T–${until}` : `+${-until}`}{" "}
              <span
                className={cn(
                  "font-sans text-[14px] text-muted-foreground",
                  until < 0 && "text-hold",
                )}
              >
                {until >= 0 ? "days" : "days late"}
              </span>
            </span>
            <span className="text-[13px] text-muted-foreground">Day {day} of the mission</span>
          </div>
        ) : (
          <div className={cell}>
            <span className={cellLabel}>Mission elapsed</span>
            <span className="display-num text-[34px]">
              T+{day} <span className="font-sans text-[14px] text-muted-foreground">days</span>
            </span>
          </div>
        )}
        {metric ? (
          <div className={cn(cell, "border-t tab:border-t-0")}>
            <span className={cellLabel}>{metric.label}</span>
            <span className="display-num text-[34px]">
              {metric.current}{" "}
              <span className="font-sans text-[14px] text-muted-foreground">
                of {metric.target}
              </span>
            </span>
            <span className="mt-1.5 h-[3px] bg-track/60" aria-hidden="true">
              <span
                className="block h-[3px] bg-go"
                style={{
                  width: `${Math.min(100, Math.round((Number(metric.current) / Math.max(1, Number(metric.target))) * 100))}%`,
                }}
              />
            </span>
          </div>
        ) : (
          <div className={cn(cell, "border-t tab:border-t-0")} />
        )}
        <div className={cn(cell, "border-t tab:border-t-0")}>
          <span className={cellLabel}>Sol right now</span>
          <span className="mt-1.5 flex items-center gap-2 font-medium" aria-live="polite">
            <span className={cn("size-2 shrink-0 rounded-full", solDot[sol.state])} />
            {solWord[sol.state]}
            {(solTyping || session) && !readOnly && (
              <Button
                size="sm"
                variant="ghost"
                className="ml-1 min-h-6 px-1.5"
                aria-label="Stop Auto Mode"
                onClick={() => void stopAutoMode(companyId)}
              >
                <Pause />
              </Button>
            )}
          </span>
          {solLine && (
            <span className="line-clamp-2 text-[13px] text-muted-foreground">{solLine}</span>
          )}
        </div>
      </div>
    </section>
  );
}
