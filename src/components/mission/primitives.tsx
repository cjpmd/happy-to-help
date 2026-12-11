import type { ReactNode } from "react";
import { PRODUCT_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";
import type { SolState } from "@/lib/mission";

const solDot: Record<SolState, string> = {
  working: "bg-go",
  idle: "bg-muted-foreground",
  waiting: "bg-hold",
};
const solDotLabel: Record<SolState, string> = {
  working: "working",
  idle: "idle",
  waiting: "waiting for you",
};

/**
 * Sol's mark, taken from the flight plan's "now" marker: a short arc, flown
 * on the left and still to fly on the right, with a dot at "now". Drawn in
 * ink so it works in both themes and stays legible at 16px. The optional
 * status dot is green while working, muted when idle, amber when waiting.
 */
export function SolAvatar({
  size = 28,
  status,
  className,
}: {
  size?: number;
  status?: SolState | undefined;
  className?: string;
}) {
  const dot = Math.max(6, Math.round(size * 0.3));
  return (
    <span
      role="img"
      aria-label={status ? `Sol, ${solDotLabel[status]}` : "Sol"}
      className={cn("relative inline-block shrink-0 text-ink", className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
        <path
          d="M2 18.5A11.5 11.5 0 0 1 12 10"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M12 10a11.5 11.5 0 0 1 10 8.5"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.35"
        />
        <circle
          cx="12"
          cy="10"
          r="4.4"
          fill="currentColor"
          stroke="var(--surface)"
          strokeWidth="1.6"
        />
      </svg>
      {status && (
        <span
          className={cn(
            "absolute bottom-0 right-0 rounded-full ring-2 ring-background",
            solDot[status],
          )}
          style={{ width: dot, height: dot }}
        />
      )}
    </span>
  );
}

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "block px-2 py-1 font-sans text-[21px] font-bold tracking-[-0.04em]",
        className,
      )}
    >
      {PRODUCT_NAME}
    </span>
  );
}

type Tone = "neutral" | "primary" | "success" | "warning" | "destructive" | "info";
// Colour only carries meaning: green = done or verified, amber = needs the founder,
// red = an error. "primary" and "info" are the outlined "in progress" style.
const tones: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  primary: "border border-track text-ink",
  success: "bg-go-bg text-go",
  warning: "bg-hold-bg text-hold",
  destructive: "bg-destructive-soft text-destructive",
  info: "border border-track text-ink",
};
export function Pill({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-pill px-2 py-0.5 text-[12px] font-medium leading-[1.4]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export const statusTone: Record<string, Tone> = {
  succeeded: "success",
  approved: "success",
  done: "success",
  validated: "success",
  published: "success",
  committed: "success",
  on_track: "success",
  running: "info",
  testing: "info",
  scheduled: "info",
  in_progress: "info",
  meeting: "info",
  diligence: "info",
  doing: "info",
  queued: "neutral",
  untested: "neutral",
  draft: "neutral",
  upcoming: "neutral",
  researching: "neutral",
  todo: "neutral",
  contacted: "neutral",
  needs_approval: "warning",
  pending: "warning",
  awaiting_approval: "warning",
  needs_attention: "warning",
  ready: "warning",
  failed: "destructive",
  overdue: "warning",
  stalled: "warning",
  declined: "neutral",
  invalidated: "neutral",
  passed: "neutral",
  on: "success",
  off: "neutral",
  skipped: "neutral",
  sent: "success",
  responded: "success",
  positive: "success",
  negative: "destructive",
};
export const humanise = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
export function StatusPill({ status }: { status: string }) {
  return <Pill tone={statusTone[status] ?? "neutral"}>{humanise(status)}</Pill>;
}

export function Panel({
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-card border bg-card", className)}>
      {title && (
        <header className="flex items-baseline justify-between gap-2 px-4 pt-3.5">
          <h2 className="card-title">{title}</h2>
          {action}
        </header>
      )}
      <div className={cn("px-4 pb-4 pt-2", !title && "pt-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="display-num text-[40px] leading-[1.08]">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

// A tile inside a card: a flat block of soft paper.
export function Tile({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-tile bg-soft p-3", className)}>{children}</div>;
}

// A labelled big number: a quiet label above a Newsreader figure.
export function Readout({
  label,
  value,
  unit,
  note,
  size = 26,
  className,
}: {
  label: string;
  value: ReactNode;
  unit?: ReactNode;
  note?: ReactNode;
  size?: 26 | 30 | 34;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="text-[13px] text-muted-foreground">{label}</div>
      <div
        className={cn(
          "display-num",
          size === 26 ? "text-[26px]" : size === 30 ? "text-[30px]" : "text-[34px]",
        )}
      >
        {value}
        {unit && <span className="font-sans text-[14px] text-muted-foreground"> {unit}</span>}
      </div>
      {note && <div className="text-xs">{note}</div>}
    </div>
  );
}
