"use client";

import { useEffect, useState } from "react";
import { complaintService } from "@/services/maintenance.service";
import { gatepassService, type DashboardRequest, type GateDashboard } from "@/services/gatepass.service";
import { academicService } from "@/services/academic.service";
import { hrService } from "@/services/hr.service";
import { userService } from "@/services/user.service";

export interface RecentTicket {
  id: string;
  title?: string;
  description?: string;
  ticketCode?: string;
  locationType?: string;
  status: string;
  createdAt: string;
}

export interface DashboardData {
  loading: boolean;
  /** Counts keyed by the `key` of a stat or task in dashboardConfig. */
  values: Record<string, number>;
  recentTickets: RecentTicket[];
  recentGateLogs: GateDashboard["recent"];
  gateOut: DashboardRequest[];
  gateVisitors: DashboardRequest[];
}

const EMPTY: DashboardData = { loading: true, values: {}, recentTickets: [], recentGateLogs: [], gateOut: [], gateVisitors: [] };

const payload = (res: { data?: unknown }): unknown => {
  const body = res.data as { data?: unknown } | undefined;
  return body?.data ?? res.data;
};

const toList = (res: { data?: unknown }): unknown[] => {
  const p = payload(res);
  if (Array.isArray(p)) return p;
  const items = (p as { items?: unknown[] } | undefined)?.items;
  return Array.isArray(items) ? items : [];
};

const toTotal = (res: { data?: unknown }): number => {
  const p = payload(res);
  if (Array.isArray(p)) return p.length;
  const obj = p as { total?: number; items?: unknown[] } | undefined;
  return obj?.total ?? obj?.items?.length ?? 0;
};

/* =========================
   GATE PASS DATA
   Used by the first load AND by the Gate Pass refresh button,
   so refreshing never touches any other module's numbers.
========================= */

interface GateResult {
  values: Record<string, number>;
  /** null when the gate dashboard was not requested or failed, so old lists are kept. */
  live: { out: DashboardRequest[]; visitors: DashboardRequest[]; logs: GateDashboard["recent"] } | null;
}

async function loadGate(has: (permission: string) => boolean): Promise<GateResult> {
  const values: Record<string, number> = {};
  let live: GateResult["live"] = null;
  const jobs: Promise<void>[] = [];

  const run = (job: () => Promise<void>) => {
    jobs.push(job().catch(() => {}));
  };

  if (has("gate.dashboard")) {
    run(async () => {
      const d = await gatepassService.gate.dashboard();
      values["gate.outNow"] = d.outNow?.length ?? 0;
      values["gate.visitorsInside"] = d.visitorsInside?.length ?? 0;
      values["gate.overdue"] = d.overdueCount ?? 0;
      values["gate.todayExits"] = d.todayExits ?? 0;
      live = { out: (d.outNow ?? []).slice(0, 4), visitors: (d.visitorsInside ?? []).slice(0, 4), logs: (d.recent ?? []).slice(0, 5) };
    });
  }

  if (has("movement.request")) {
    run(async () => {
      values["movement.mine"] = (await gatepassService.movement.mine({ limit: 1 })).total ?? 0;
    });
  }

  if (has("movement.approve")) {
    run(async () => {
      values["tasks.movement.housemother"] = (await gatepassService.movement.pendingHousemother()).length;
    });
  }

  if (has("movement.approve")) {
    run(async () => {
      values["tasks.movement.final"] = (await gatepassService.movement.pendingHousemother()).length;
    });
  }

  await Promise.all(jobs);

  return { values, live };
}

/**
 * Loads dashboard numbers. Each source is requested ONLY if the user holds the
 * permission for it, and one failing source never breaks the others.
 */
export function useDashboardData(ready: boolean, has: (permission: string) => boolean): DashboardData & { refreshGate: () => Promise<void>; refreshing: boolean } {
  const [data, setData] = useState<DashboardData>(EMPTY);
  const [refreshing, setRefreshing] = useState(false);

  /** Refreshes ONLY the Gate Pass numbers, lists and pending tasks. */
  const refreshGate = async () => {
    setRefreshing(true);

    try {
      const gate = await loadGate(has);

      setData((prev) => ({
        ...prev,
        values: { ...prev.values, ...gate.values },
        gateOut: gate.live?.out ?? prev.gateOut,
        gateVisitors: gate.live?.visitors ?? prev.gateVisitors,
        recentGateLogs: gate.live?.logs ?? prev.recentGateLogs,
      }));
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!ready) return;

    let cancelled = false;
    const values: Record<string, number> = {};
    let recentTickets: RecentTicket[] = [];
    let recentGateLogs: GateDashboard["recent"] = [];
    let gateOut: DashboardRequest[] = [];
    let gateVisitors: DashboardRequest[] = [];
    const jobs: Promise<void>[] = [];

    const run = (job: () => Promise<void>) => {
      jobs.push(job().catch(() => {}));
    };

    if (has("ticket.read")) {
      run(async () => {
        const list = toList(await complaintService.getAll()) as RecentTicket[];
        const count = (...statuses: string[]) => list.filter((c) => statuses.includes(c.status)).length;

        values["tickets.total"] = list.length;
        values["tickets.pending"] = count("PENDING");
        values["tickets.assigned"] = count("ASSIGNED");
        values["tickets.progress"] = count("IN_PROGRESS");
        values["tickets.resolved"] = count("RESOLVED", "CLOSED");
        values["tickets.open"] = count("PENDING", "ASSIGNED", "IN_PROGRESS");
        values["tasks.tickets.assign"] = count("PENDING");
        values["tasks.tickets.resolve"] = count("ASSIGNED", "IN_PROGRESS");

        recentTickets = [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);
      });
    }

    run(async () => {
      const gate = await loadGate(has);
      Object.assign(values, gate.values);

      if (gate.live) {
        gateOut = gate.live.out;
        gateVisitors = gate.live.visitors;
        recentGateLogs = gate.live.logs;
      }
    });

    if (has("student.read")) {
      run(async () => {
        values["students.total"] = toTotal(await academicService.students.getAll());
      });
    }

    if (has("teacher.read")) {
      run(async () => {
        values["teachers.total"] = toTotal(await academicService.teachers.getAll());
      });
    }

    if (has("employee.read")) {
      run(async () => {
        values["employees.total"] = toTotal(await hrService.employees.getAll());
      });
    }

    if (has("user.read")) {
      run(async () => {
        values["users.total"] = toTotal(await userService.getAll({ limit: 1 }));
      });
    }

    Promise.all(jobs).then(() => {
      if (!cancelled) setData({ loading: false, values, recentTickets, recentGateLogs, gateOut, gateVisitors });
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  return { ...data, refreshGate, refreshing };
}
