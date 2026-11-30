"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CheckCircle2, Inbox, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RecentTicket } from "@/hooks/useDashboardData";
import type { DashboardRequest, GateDashboard } from "@/services/gatepass.service";
import { TONE_CLASSES, type DashboardAction, type DashboardModule, type DashboardStat, type DashboardTask } from "@/lib/dashboardConfig";

const clock = (value?: string | null) => (value ? new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "—");

/** Neutral status pill, the same look as the Tickets page. */
const PILL = "rounded-full bg-muted px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide text-foreground";

/* =========================
   PANEL (every card uses this, so spacing is always the same)
========================= */

export function Panel({ title, desc, action, children, className }: { title: string; desc?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card p-5", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-bold leading-tight text-foreground">{title}</h3>
          {desc && <p className="mt-0.5 text-sm text-muted-foreground">{desc}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function RefreshButton({ onClick, refreshing }: { onClick: () => void; refreshing: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={refreshing}
      className="flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-60"
    >
      <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
      Refresh
    </button>
  );
}

function EmptyNote({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 py-6 text-center text-sm text-muted-foreground">
      <Inbox className="size-6 opacity-40" />
      {text}
    </div>
  );
}

/* =========================
   PAGE HEADER (plain, like the Tickets page)
========================= */

export function PageHeader({ title, subline, today, roles = [] }: { title: string; subline: string; today: string; roles?: string[] }) {
  return (
    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">{title}</h1>
        <p className="mt-1 text-muted-foreground">{subline}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full border bg-card px-3 py-1 text-sm font-medium text-muted-foreground">{today}</span>
        {roles.slice(0, 2).map((r) => (
          <span key={r} className="rounded-full border bg-card px-3 py-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {r.replace(/_/g, " ")}
          </span>
        ))}
        {roles.length > 2 && (
          <span
            title={roles
              .slice(2)
              .map((r) => r.replace(/_/g, " "))
              .join(", ")}
            className="rounded-full border bg-card px-3 py-1 text-xs font-bold tracking-wider text-muted-foreground"
          >
            +{roles.length - 2}
          </span>
        )}
      </div>
    </div>
  );
}

/* =========================
   STATS (always fills the full row evenly, whether there is 1 card or 4)
========================= */

const STRIP_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-1 md:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
};

function StatCard({ stat, value, loading }: { stat: DashboardStat; value: number | undefined; loading: boolean }) {
  const { label, hint, icon: Icon, tone } = stat;

  return (
    <div className="flex h-full items-center gap-4 rounded-xl border bg-card p-5">
      <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl border", TONE_CLASSES[tone].chip)}>
        <Icon className="size-5" />
      </div>

      <div className="min-w-0">
        <p className="truncate text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="text-3xl font-extrabold leading-tight text-foreground">{loading ? <span className="inline-block h-8 w-12 animate-pulse rounded bg-muted" /> : (value ?? "–")}</p>
        <p className="truncate text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

export function StatStrip({ stats, values, loading }: { stats: DashboardStat[]; values: Record<string, number>; loading: boolean }) {
  if (stats.length === 0) return null;

  return (
    <div className={cn("grid gap-4", STRIP_COLS[Math.min(stats.length, 4)])}>
      {stats.map((s) => (
        <StatCard key={s.key} stat={s} value={values[s.key]} loading={loading} />
      ))}
    </div>
  );
}

/* =========================
   PENDING TASKS
========================= */

export function TasksCard({ tasks, values, showCaughtUp }: { tasks: DashboardTask[]; values: Record<string, number>; showCaughtUp: boolean }) {
  if (tasks.length === 0) {
    if (!showCaughtUp) return null;

    return (
      <Panel title="Needs your attention" desc="Pending work across your modules">
        <div className="flex items-center gap-3 rounded-lg border px-4 py-4">
          <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
          <p className="text-sm font-medium text-foreground">You&apos;re all caught up. Nothing is waiting for you right now.</p>
        </div>
      </Panel>
    );
  }

  return (
    <Panel title="Needs your attention" desc="Pending work across your modules">
      <div className="space-y-2">
        {tasks.map((t) => {
          const Icon = t.icon;
          return (
            <div key={t.key} className="flex items-center gap-3 rounded-lg border px-3 py-3">
              <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg border", TONE_CLASSES.amber.chip)}>
                <Icon className="size-4" />
              </div>
              <p className="text-sm font-medium text-foreground">
                <span className="mr-1.5 text-lg font-extrabold">{values[t.key]}</span>
                {t.label}
              </p>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

/* =========================
   MAINTENANCE WIDGETS
========================= */

const BREAKDOWN = [
  { key: "tickets.pending", label: "Pending" },
  { key: "tickets.assigned", label: "Assigned" },
  { key: "tickets.progress", label: "In progress" },
  { key: "tickets.resolved", label: "Resolved" },
];

export function TicketBreakdown({ values }: { values: Record<string, number> }) {
  const total = values["tickets.total"] ?? 0;
  const resolved = values["tickets.resolved"] ?? 0;
  const rate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  return (
    <Panel title="Ticket overview" desc={`${rate}% of tickets are resolved`}>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${rate}%` }} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BREAKDOWN.map((b) => (
          <div key={b.key} className="rounded-lg border px-3 py-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{b.label}</p>
            <p className="mt-0.5 text-xl font-extrabold text-foreground">{values[b.key] ?? 0}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function RecentTickets({ tickets }: { tickets: RecentTicket[] }) {
  return (
    <Panel title="Recent tickets" desc="Latest maintenance requests">
      {tickets.length === 0 ? (
        <EmptyNote text="No tickets yet" />
      ) : (
        <div className="-my-3 divide-y">
          {tickets.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{c.title || c.description?.slice(0, 40)}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {c.ticketCode} · {c.locationType}
                </p>
              </div>
              <Badge variant="outline" className={PILL}>
                {c.status.replace("_", " ")}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

/* =========================
   GATE PASS WIDGETS
========================= */

export function GateNow({ out, visitors }: { out: DashboardRequest[]; visitors: DashboardRequest[] }) {
  return (
    <Panel title="Right now at the gate" desc="Who is out of campus and who is inside">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border p-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Out of campus</p>
          {out.length === 0 ? (
            <p className="py-3 text-sm text-muted-foreground">Everyone is on campus.</p>
          ) : (
            <div className="space-y-2">
              {out.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{r.students[0]?.studentName ?? r.requestNo}</p>
                    <p className="text-xs text-muted-foreground">Back by {clock(r.requestedTo)}</p>
                  </div>
                  {r.status === "OVERDUE" && (
                    <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">
                      Late
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border p-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Visitors inside</p>
          {visitors.length === 0 ? (
            <p className="py-3 text-sm text-muted-foreground">No visitors inside right now.</p>
          ) : (
            <div className="space-y-2">
              {visitors.map((r) => (
                <div key={r.id} className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{r.pickupPersons?.[0]?.name ?? r.hostName ?? r.requestNo}</p>
                  <p className="text-xs text-muted-foreground">Pass valid until {clock(r.requestedTo)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

export function RecentGateLogs({ logs }: { logs: GateDashboard["recent"] }) {
  return (
    <Panel title="Recent gate activity" desc="Latest scans at the gate">
      {logs.length === 0 ? (
        <EmptyNote text="No gate activity yet" />
      ) : (
        <div className="-my-3 divide-y">
          {logs.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{l.pass?.movementRequest?.requestNo ?? "Manual entry"}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {l.gate?.name ?? "Gate"} · {clock(l.scanTime)}
                </p>
              </div>
              <Badge variant="outline" className={PILL}>
                {l.direction}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

/* =========================
   SIDE WIDGETS
   Shortcuts are the ONLY place the dashboard links to other pages.
========================= */

export function ShortcutsCard({ title, actions }: { title: string; actions: DashboardAction[] }) {
  return (
    <Panel title={title}>
      <div className="grid grid-cols-2 gap-2">
        {actions.map((a, i) => {
          const Icon = a.icon;
          const lastOdd = actions.length % 2 === 1 && i === actions.length - 1;
          return (
            <Link key={a.href + a.title} href={a.href} className={cn("flex items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-colors hover:bg-muted", lastOdd && "col-span-2")}>
              <Icon className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate text-sm font-semibold text-foreground">{a.title}</span>
            </Link>
          );
        })}
      </div>
    </Panel>
  );
}

export interface ModuleRow {
  module: DashboardModule;
  metric?: string;
}

/** Information only: which modules the account has and one live number for each. No links. */
export function ModuleList({ items, title = "My modules", desc = "Everything available to your account" }: { items: ModuleRow[]; title?: string; desc?: string }) {
  return (
    <Panel title={title} desc={desc}>
      <div className="space-y-2">
        {items.map(({ module, metric }) => {
          const Icon = module.icon;

          return (
            <div key={module.id} className={cn("flex items-center gap-3 rounded-lg border px-3 py-3", module.comingSoon && "border-dashed")}>
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border bg-muted text-foreground">
                <Icon className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">{module.title}</p>
                <p className="truncate text-xs text-muted-foreground">{module.comingSoon ? "Coming soon" : (metric ?? module.description)}</p>
              </div>
              {module.comingSoon && (
                <Badge variant="outline" className="text-[10px] font-bold uppercase">
                  Soon
                </Badge>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
