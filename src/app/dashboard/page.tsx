"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/hooks/usePermission";
import { useDashboardData } from "@/hooks/useDashboardData";
import { ACCOUNT_ACTIONS, MODULES, type DashboardStat } from "@/lib/dashboardConfig";
import { GateNow, ModuleList, PageHeader, Panel, RecentGateLogs, RecentTickets, RefreshButton, ShortcutsCard, StatStrip, TasksCard } from "@/components/dashboard/DashboardWidgets";

interface StoredUser {
  name?: string;
  email?: string;
  role?: string;
  roles?: string[];
}

const MAX_STATS = 4;
const MAX_SHORTCUTS = 6;

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

export default function DashboardPage() {
  const { ready, has, hasAny } = usePermissions();
  const { loading, values, recentTickets, recentGateLogs, gateOut, gateVisitors, refreshGate, refreshing } = useDashboardData(ready, has);
  const [user, setUser] = useState<StoredUser | null>(null);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem("user") || "{}"));
    } catch {
      setUser({});
    }
  }, []);

  // Everything below is derived from permissions only.
  const views = useMemo(
    () =>
      MODULES.filter((m) => hasAny(m.access)).map((m) => ({
        module: m,
        actions: m.actions.filter((a) => hasAny(a.permissions)),
        stats: m.stats.filter((s) => hasAny(s.permissions)),
        tasks: m.tasks.filter((t) => hasAny(t.permissions) && (values[t.key] ?? 0) > 0),
        hasTaskPermission: m.tasks.some((t) => hasAny(t.permissions)),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, values]
  );

  if (!ready || !user) {
    return (
      <DashboardLayout>
        <div className="space-y-6" />
      </DashboardLayout>
    );
  }

  type View = (typeof views)[number];

  const live = views.filter((v) => !v.module.comingSoon);
  const soon = views.filter((v) => v.module.comingSoon);
  const showTabs = live.length >= 2;
  const current: View | undefined = showTabs ? live.find((v) => v.module.id === activeTab) : live.length === 1 ? live[0] : undefined;

  const allTasks = live.flatMap((v) => v.tasks);
  const taskCount = allTasks.reduce((sum, t) => sum + (values[t.key] ?? 0), 0);
  const anyTaskPermission = live.some((v) => v.hasTaskPermission);

  const firstName = user.name?.split(" ")[0] || user.email?.split("@")[0] || "there";
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const subline =
    live.length === 0
      ? "Your account is ready. An administrator can give you access to modules."
      : loading
        ? "Getting your latest numbers..."
        : taskCount > 0
          ? `You have ${taskCount} ${taskCount === 1 ? "thing" : "things"} waiting for you today.`
          : anyTaskPermission
            ? "You're all caught up."
            : "Here's what's happening across your modules today.";

  /* ---------- stats: same number of cards in every view, round-robin across modules in the overview ---------- */

  const pickStats = (): DashboardStat[] => {
    if (current) return current.stats.slice(0, MAX_STATS);

    const picked: DashboardStat[] = [];
    for (let i = 0; picked.length < MAX_STATS; i++) {
      let added = false;
      for (const v of live) {
        if (v.stats[i] && picked.length < MAX_STATS) {
          picked.push(v.stats[i]);
          added = true;
        }
      }
      if (!added) break;
    }
    return picked;
  };

  /* ---------- main-column widgets for a module ---------- */

  const widgetsFor = (v: View): ReactNode[] => {
    const out: ReactNode[] = [];

    if (v.module.id === "maintenance" && has("ticket.read") && !loading && (values["tickets.total"] ?? 0) > 0) {
      // out.push(<TicketBreakdown key="breakdown" values={values} />);
      out.push(<RecentTickets key="recent-tickets" tickets={recentTickets} />);
    }

    if (v.module.id === "gatepass" && has("gate.dashboard") && !loading) {
      out.push(<GateNow key="gate-now" out={gateOut} visitors={gateVisitors} />);
      out.push(<RecentGateLogs key="gate-logs" logs={recentGateLogs} />);
    }

    return out;
  };

  const moduleRows = (list: View[]) =>
    list.map((v) => {
      const m = v.module;
      const hasMetric = m.metric && hasAny(m.metric.permissions) && values[m.metric.key] !== undefined;
      return { module: m, metric: hasMetric && m.metric ? `${values[m.metric.key]} ${m.metric.label}` : undefined };
    });

  /* ---------- build the two columns ---------- */

  let main: ReactNode[] = [];
  let side: ReactNode[] = [];

  if (current) {
    const tasksNode = current.hasTaskPermission ? <TasksCard key="tasks" tasks={current.tasks} values={values} showCaughtUp={!loading} /> : null;
    main = [tasksNode, ...widgetsFor(current)].filter(Boolean);

    // Nothing live to show: describe the module instead of repeating the shortcuts.
    if (main.length === 0) {
      main = [<ModuleList key="about" title="About this module" desc="What your account can access here" items={moduleRows([current])} />];
    }

    side = [<ShortcutsCard key="shortcuts" title="Shortcuts" actions={[...current.actions.slice(0, MAX_SHORTCUTS - 1), ...ACCOUNT_ACTIONS]} />];
  } else if (live.length > 0) {
    // Overview: pending work first, then the most useful widget of up to two modules.
    const tasksNode = anyTaskPermission ? <TasksCard key="tasks" tasks={allTasks} values={values} showCaughtUp={!loading} /> : null;
    const highlights = live
      .map((v) => widgetsFor(v)[0])
      .filter(Boolean)
      .slice(0, 2);
    main = [tasksNode, ...highlights].filter(Boolean);

    // The shortcut pool takes the first action of every module, then the second, and so on.
    const pool: typeof ACCOUNT_ACTIONS = [];
    for (let i = 0; pool.length < MAX_SHORTCUTS - 1; i++) {
      let added = false;
      for (const v of live) {
        if (v.actions[i] && pool.length < MAX_SHORTCUTS - 1) {
          pool.push(v.actions[i]);
          added = true;
        }
      }
      if (!added) break;
    }

    const shortcuts = <ShortcutsCard key="shortcuts" title="Shortcuts" actions={[...pool, ...ACCOUNT_ACTIONS]} />;
    const modulesNode = <ModuleList key="modules" items={moduleRows([...live, ...soon])} />;

    if (main.length === 0) {
      main = [modulesNode];
      side = [shortcuts];
    } else {
      side = [modulesNode, shortcuts];
    }
  }

  /* ---------- render ---------- */

  const tabs = showTabs ? [{ id: "overview", title: "Overview", icon: LayoutDashboard }, ...live.map((v) => ({ id: v.module.id, title: v.module.title, icon: v.module.icon }))] : [];
  const stats = pickStats();

  return (
    <DashboardLayout>
      <div className="min-w-0 space-y-6">
        <PageHeader title={`${greeting()}, ${firstName}!`} subline={subline} today={today} roles={user.roles?.length ? user.roles : user.role ? [user.role] : []} />

        {(showTabs || current?.module.id === "gatepass") && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            {showTabs ? (
              <div className="flex w-full min-w-0 max-w-full gap-1 overflow-x-auto rounded-full border bg-card p-1 md:inline-flex md:w-auto md:overflow-visible">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = (current?.module.id ?? "overview") === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      title={tab.title}
                      aria-label={tab.title}
                      className={cn(
                        "flex items-center justify-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors md:px-4",
                        active ? "min-w-0 flex-1 bg-primary text-primary-foreground md:flex-none" : "shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className={cn(active ? "block truncate" : "hidden md:block")}>{tab.title}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <span />
            )}

            {current?.module.id === "gatepass" && <RefreshButton onClick={refreshGate} refreshing={refreshing} />}
          </div>
        )}

        {live.length === 0 ? (
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Panel title="No modules yet" desc="Your account does not have access to any module">
                <div className="py-6 text-center">
                  <LayoutDashboard className="mx-auto mb-3 size-10 text-muted-foreground/30" />
                  <p className="text-base font-semibold">Nothing to show here yet.</p>
                  <p className="mt-1 text-sm text-muted-foreground">Ask an administrator to grant you access. You can still manage your own account.</p>
                </div>
              </Panel>
            </div>
            <ShortcutsCard title="Shortcuts" actions={ACCOUNT_ACTIONS} />
          </div>
        ) : (
          <>
            <StatStrip stats={stats} values={values} loading={loading} />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
              <div className="min-w-0 space-y-6 lg:col-span-2">{main}</div>
              <div className="min-w-0 space-y-6">{side}</div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
