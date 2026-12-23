"use client";

import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  Download,
  FileClock,
  Loader2,
  Printer,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  gatepassService,
  type GateActivityReportRow,
  type GateLateReturnRow,
  type GateReportFilters,
  type GateReportSummary,
  type GateStudentReportDetail,
  type GateStudentReportRow,
  type MovementStatus,
  type MovementType,
  type Option,
} from "@/services/gatepass.service";
import GatepassPagination from "./GatepassPagination";
import ReportRequestDetailDialog from "./ReportRequestDetailDialog";
import { PillTabs, StatusBadge, TYPE_LABEL, apiError, formatDateTime } from "./shared";

type ReportSection = "overview" | "students" | "late" | "activity";
type PageKey = "students" | "late" | "activity";

type Filters = {
  sessionId: string;
  startDate: string;
  endDate: string;
  type: string;
  status: string;
  classId: string;
  sectionId: string;
  hostelId: string;
  q: string;
};

const EMPTY_FILTERS: Filters = {
  sessionId: "",
  startDate: "",
  endDate: "",
  type: "ALL",
  status: "ALL",
  classId: "",
  sectionId: "",
  hostelId: "",
  q: "",
};

const REPORT_TABS = [
  { value: "overview", label: "Overview", icon: BarChart3 },
  { value: "students", label: "Student-wise", icon: Users },
  { value: "late", label: "Late Returns", icon: FileClock },
  { value: "activity", label: "Gate Activity", icon: Activity },
];

const STATUS_LABELS: Record<MovementStatus, string> = {
  PENDING_HOUSEMISTRESS: "Pending housemistress",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  OUT: "Out",
  RETURNED: "Returned",
  OVERDUE: "Overdue",
  INSIDE: "Visitor inside",
  COMPLETED: "Completed",
  EXPIRED: "Expired",
};

function makeParams(filters: Filters, extra: Partial<GateReportFilters> = {}): GateReportFilters {
  return {
    sessionId: filters.sessionId || undefined,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
    type: filters.type === "ALL" ? undefined : filters.type as MovementType,
    status: filters.status === "ALL" ? undefined : filters.status as MovementStatus,
    classId: filters.classId || undefined,
    sectionId: filters.sectionId || undefined,
    hostelId: filters.hostelId || undefined,
    q: filters.q.trim() || undefined,
    ...extra,
  };
}

function StatCard({ label, value, icon: Icon, hint }: { label: string; value: number; icon: LucideIcon; hint: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value.toLocaleString("en-IN")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        </div>
        <div className="rounded-lg border bg-muted/40 p-2 text-muted-foreground">
          <Icon className="size-4" />
        </div>
      </div>
    </div>
  );
}

function EmptyRow({ columns, text }: { columns: number; text: string }) {
  return (
    <TableRow>
      <TableCell colSpan={columns} className="py-12 text-center text-sm text-muted-foreground">
        {text}
      </TableCell>
    </TableRow>
  );
}

function displayMonth(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit" }).format(new Date(year, month - 1, 1));
}

function delayLabel(minutes: number) {
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function exportCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escape = (value: string | number | null | undefined) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function ReportsTab() {
  const [section, setSection] = useState<ReportSection>("overview");
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sessions, setSessions] = useState<Option[]>([]);
  const [classes, setClasses] = useState<Option[]>([]);
  const [sections, setSections] = useState<Option[]>([]);
  const [hostels, setHostels] = useState<Option[]>([]);

  const [summary, setSummary] = useState<GateReportSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [students, setStudents] = useState<GateStudentReportRow[]>([]);
  const [studentTotal, setStudentTotal] = useState(0);
  const [lateReturns, setLateReturns] = useState<GateLateReturnRow[]>([]);
  const [lateTotal, setLateTotal] = useState(0);
  const [activity, setActivity] = useState<GateActivityReportRow[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const [pages, setPages] = useState<Record<PageKey, number>>({ students: 1, late: 1, activity: 1 });
  const [pageSizes, setPageSizes] = useState<Record<PageKey, number>>({ students: 10, late: 10, activity: 10 });

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [studentDetail, setStudentDetail] = useState<GateStudentReportDetail | null>(null);
  const [studentDetailLoading, setStudentDetailLoading] = useState(false);
  const [requestPage, setRequestPage] = useState(1);
  const [activityPage, setActivityPage] = useState(1);
  const [requestPageSize, setRequestPageSize] = useState(10);
  const [activityPageSize, setActivityPageSize] = useState(10);
  const [detailRequestId, setDetailRequestId] = useState<string | null>(null);

  useEffect(() => {
    gatepassService.reports.options()
      .then((result) => {
        setSessions(result.sessions ?? []);
        setClasses(result.classes ?? []);
        setSections(result.sections ?? []);
        setHostels(result.hostels ?? []);
      })
      .catch((error) => toast.error(apiError(error, "Could not load report filters")));
  }, []);

  const filterParams = useMemo(() => makeParams(appliedFilters), [appliedFilters]);

  useEffect(() => {
    let cancelled = false;
    setSummaryLoading(true);
    gatepassService.reports.summary(filterParams)
      .then((result) => { if (!cancelled) setSummary(result); })
      .catch((error) => { if (!cancelled) toast.error(apiError(error, "Could not load report summary")); })
      .finally(() => { if (!cancelled) setSummaryLoading(false); });
    return () => { cancelled = true; };
  }, [filterParams]);

  useEffect(() => {
    if (section === "overview") return;
    let cancelled = false;
    setListLoading(true);

    const load = section === "students"
      ? gatepassService.reports.students(makeParams(appliedFilters, { page: pages.students, limit: pageSizes.students }))
          .then((result) => { if (!cancelled) { setStudents(result.items ?? []); setStudentTotal(result.total ?? 0); } })
      : section === "late"
        ? gatepassService.reports.lateReturns(makeParams(appliedFilters, { page: pages.late, limit: pageSizes.late }))
            .then((result) => { if (!cancelled) { setLateReturns(result.items ?? []); setLateTotal(result.total ?? 0); } })
        : gatepassService.reports.gateActivity(makeParams(appliedFilters, { page: pages.activity, limit: pageSizes.activity }))
            .then((result) => { if (!cancelled) { setActivity(result.items ?? []); setActivityTotal(result.total ?? 0); } });

    load
      .catch((error) => { if (!cancelled) toast.error(apiError(error, "Could not load this report")); })
      .finally(() => { if (!cancelled) setListLoading(false); });

    return () => { cancelled = true; };
  }, [section, appliedFilters, pages, pageSizes]);

  useEffect(() => {
    const totals: Record<PageKey, number> = {
      students: studentTotal,
      late: lateTotal,
      activity: activityTotal,
    };
    setPages((current) => {
      let changed = false;
      const next = { ...current };
      (Object.keys(totals) as PageKey[]).forEach((key) => {
        const lastPage = Math.max(1, Math.ceil(totals[key] / pageSizes[key]));
        if (next[key] > lastPage) {
          next[key] = lastPage;
          changed = true;
        }
      });
      return changed ? next : current;
    });
  }, [studentTotal, lateTotal, activityTotal, pageSizes]);

  useEffect(() => {
    if (!studentDetail) return;
    const lastRequestPage = Math.max(1, Math.ceil(studentDetail.requests.total / requestPageSize));
    const lastActivityPage = Math.max(1, Math.ceil(studentDetail.activity.total / activityPageSize));
    setRequestPage((current) => Math.min(current, lastRequestPage));
    setActivityPage((current) => Math.min(current, lastActivityPage));
  }, [studentDetail, requestPageSize, activityPageSize]);

  useEffect(() => {
    if (!selectedStudentId) {
      setStudentDetail(null);
      return;
    }
    let cancelled = false;
    setStudentDetailLoading(true);
    gatepassService.reports.studentDetail(selectedStudentId, makeParams(appliedFilters, {
      requestPage,
      requestLimit: requestPageSize,
      activityPage,
      activityLimit: activityPageSize,
    }))
      .then((result) => { if (!cancelled) setStudentDetail(result); })
      .catch((error) => { if (!cancelled) toast.error(apiError(error, "Could not load student history")); })
      .finally(() => { if (!cancelled) setStudentDetailLoading(false); });
    return () => { cancelled = true; };
  }, [selectedStudentId, appliedFilters, requestPage, activityPage, requestPageSize, activityPageSize]);

  const applyFilters = () => {
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      toast.error("The start date must be before the end date");
      return;
    }
    setAppliedFilters({ ...filters });
    setSummary(null);
    setPages({ students: 1, late: 1, activity: 1 });
    setRequestPage(1);
    setActivityPage(1);
  };

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setSummary(null);
    setPages({ students: 1, late: 1, activity: 1 });
    setRequestPage(1);
    setActivityPage(1);
  };

  const changePageSize = (key: PageKey, size: number) => {
    setPageSizes((current) => ({ ...current, [key]: size }));
    setPages((current) => ({ ...current, [key]: 1 }));
  };

  const monthMax = Math.max(1, ...(summary?.monthlyTrend.map((row) => row.total) ?? [1]));
  const typeMax = Math.max(1, ...(summary?.byType.map((row) => row.count) ?? [1]));
  const statusMax = Math.max(1, ...(summary?.byStatus.map((row) => row.count) ?? [1]));

  const typeLabel = (type: MovementType) => TYPE_LABEL[type] ?? type;
  const statusLabel = (status: MovementStatus) => STATUS_LABELS[status] ?? status;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Gate Pass Reports</h2>
          <p className="text-sm text-muted-foreground">Historical movement, student activity and gate audit reports.</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => window.print()}>
          <Printer className="size-4" /> Print / Save PDF
        </Button>
      </div>

      <section className="rounded-xl border bg-card p-4">
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold">Report filters</h3>
            <p className="text-xs text-muted-foreground">Filters apply to all report sections. Date range uses scheduled movement dates and gate scan times; class and section use the selected session's enrollment.</p>
          </div>
          <Button variant="ghost" size="sm" onClick={clearFilters}>Reset filters</Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Academic session</label>
            <Select value={filters.sessionId || "ALL"} onValueChange={(value) => setFilters((current) => ({ ...current, sessionId: value === "ALL" ? "" : value }))}>
              <SelectTrigger className="bg-background"><SelectValue placeholder="All sessions" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All sessions</SelectItem>
                {sessions.map((session) => <SelectItem key={session.id} value={session.id}>{session.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">From date</label>
            <Input type="date" value={filters.startDate} onChange={(event) => setFilters((current) => ({ ...current, startDate: event.target.value }))} className="bg-background" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">To date</label>
            <Input type="date" value={filters.endDate} onChange={(event) => setFilters((current) => ({ ...current, endDate: event.target.value }))} className="bg-background" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Movement type</label>
            <Select value={filters.type} onValueChange={(value) => setFilters((current) => ({ ...current, type: value }))}>
              <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All movement types</SelectItem>
                <SelectItem value="OUTPASS">Outpass</SelectItem>
                <SelectItem value="EVENT_TRIP">Event trip</SelectItem>
                <SelectItem value="VISITOR">Visitor pass</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Request status</label>
            <Select value={filters.status} onValueChange={(value) => setFilters((current) => ({ ...current, status: value }))}>
              <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {Object.entries(STATUS_LABELS).map(([status, label]) => <SelectItem key={status} value={status}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Class</label>
            <Select value={filters.classId || "ALL"} onValueChange={(value) => setFilters((current) => ({ ...current, classId: value === "ALL" ? "" : value }))}>
              <SelectTrigger className="bg-background"><SelectValue placeholder="All classes" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All classes</SelectItem>
                {classes.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Section</label>
            <Select value={filters.sectionId || "ALL"} onValueChange={(value) => setFilters((current) => ({ ...current, sectionId: value === "ALL" ? "" : value }))}>
              <SelectTrigger className="bg-background"><SelectValue placeholder="All sections" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All sections</SelectItem>
                {sections.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Hostel</label>
            <Select value={filters.hostelId || "ALL"} onValueChange={(value) => setFilters((current) => ({ ...current, hostelId: value === "ALL" ? "" : value }))}>
              <SelectTrigger className="bg-background"><SelectValue placeholder="All hostels" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All hostels</SelectItem>
                {hostels.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <label className="text-xs font-medium text-muted-foreground">Search student, admission no. or request no.</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={filters.q} onChange={(event) => setFilters((current) => ({ ...current, q: event.target.value }))} placeholder="Search by name, admission number or request number" className="bg-background pl-9" />
            </div>
          </div>
          <div className="flex items-end">
            <Button className="w-full" onClick={applyFilters}>Apply filters</Button>
          </div>
        </div>
      </section>

      <PillTabs size="sub" tabs={REPORT_TABS} value={section} onChange={(value) => setSection(value as ReportSection)} />

      {section === "overview" && (
        <div className="space-y-5">
          {summaryLoading && !summary ? (
            <div className="flex justify-center rounded-xl border bg-card py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
          ) : summary ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <StatCard label="Total requests" value={summary.totalRequests} icon={BarChart3} hint="In the selected period" />
                <StatCard label="Students involved" value={summary.uniqueStudents} icon={Users} hint="Unique students with activity" />
                <StatCard label="Completed movements" value={summary.completedMovements} icon={Activity} hint="Returned or completed" />
                <StatCard label="Late returns" value={summary.lateReturnRequests} icon={ShieldAlert} hint="Completed after due time" />
                <StatCard label="Gate activity" value={summary.gateActivity} icon={FileClock} hint="Scans and manual entries" />
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <section className="rounded-xl border bg-card p-4">
                  <div className="mb-4">
                    <h3 className="font-semibold">Movement trend</h3>
                    <p className="text-xs text-muted-foreground">Requests grouped by month of scheduled departure.</p>
                  </div>
                  {summary.monthlyTrend.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No movement activity in this period.</p> : (
                    <div className="space-y-3">
                      {summary.monthlyTrend.map((row) => (
                        <div key={row.month} className="grid grid-cols-[66px_1fr_42px] items-center gap-3 text-sm">
                          <span className="text-xs text-muted-foreground">{displayMonth(row.month)}</span>
                          <div className="h-3 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-sky-600" style={{ width: `${Math.max(2, (row.total / monthMax) * 100)}%` }} />
                          </div>
                          <span className="text-right text-xs font-semibold tabular-nums">{row.total}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-xl border bg-card p-4">
                  <div className="mb-4">
                    <h3 className="font-semibold">Movement type breakdown</h3>
                    <p className="text-xs text-muted-foreground">Distribution of outpasses, event trips and visitor passes.</p>
                  </div>
                  {summary.byType.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No requests to break down.</p> : (
                    <div className="space-y-4">
                      {(["OUTPASS", "EVENT_TRIP", "VISITOR"] as MovementType[]).map((type) => {
                        const count = summary.byType.find((row) => row.type === type)?.count ?? 0;
                        return (
                          <div key={type} className="space-y-1.5">
                            <div className="flex justify-between text-sm"><span>{typeLabel(type)}</span><span className="font-semibold tabular-nums">{count}</span></div>
                            <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-sky-600" style={{ width: `${(count / typeMax) * 100}%` }} /></div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="rounded-xl border bg-card p-4 xl:col-span-2">
                  <div className="mb-4">
                    <h3 className="font-semibold">Request outcomes</h3>
                    <p className="text-xs text-muted-foreground">Status distribution for the selected filters.</p>
                  </div>
                  {summary.byStatus.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">No request outcomes available.</p> : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {summary.byStatus.map((row) => (
                        <div key={row.status} className="rounded-lg border p-3">
                          <div className="flex items-center justify-between gap-2"><p className="text-sm font-medium">{statusLabel(row.status)}</p><span className="text-lg font-semibold tabular-nums">{row.count}</span></div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-slate-500" style={{ width: `${(row.count / statusMax) * 100}%` }} /></div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          ) : <div className="rounded-xl border bg-card py-14 text-center text-sm text-muted-foreground">No report data available.</div>}
        </div>
      )}

      {section === "students" && (
        <section className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div><h3 className="font-semibold">Student movement summary</h3><p className="text-xs text-muted-foreground">Only students with at least one movement in the selected period are listed.</p></div>
            <Button variant="outline" size="sm" className="gap-2" disabled={!students.length} onClick={() => exportCsv("gate-pass-students.csv", ["Student", "Admission No", "Class", "Section", "Hostel", "Total Requests", "Outpasses", "Event Trips", "Visitor Passes", "Late Returns", "Last Movement"], students.map((row) => [row.name, row.admissionNo, row.className, row.sectionName, row.hostelName, row.totalRequests, row.outpasses, row.eventTrips, row.visitorPasses, row.lateReturns, row.lastMovementAt ? formatDateTime(row.lastMovementAt) : ""]))}><Download className="size-4" /> Export page CSV</Button>
          </div>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <Table>
              <TableHeader className="bg-muted/50"><TableRow>
                <TableHead>Student</TableHead><TableHead>Class / section</TableHead><TableHead>Hostel</TableHead><TableHead className="text-right">Movements</TableHead><TableHead className="text-right">Outpasses</TableHead><TableHead className="text-right">Trips</TableHead><TableHead className="text-right">Visitor passes</TableHead><TableHead className="text-right">Late returns</TableHead><TableHead>Last movement</TableHead><TableHead className="text-right">Details</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {listLoading && !students.length ? <EmptyRow columns={10} text="Loading student reports…" /> : students.length === 0 ? <EmptyRow columns={10} text="No students with movement activity match these filters." /> : students.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell><p className="font-medium">{row.name}</p><p className="text-xs text-muted-foreground">{row.admissionNo}</p></TableCell>
                    <TableCell className="text-sm">{[row.className, row.sectionName].filter(Boolean).join(" / ") || "—"}</TableCell>
                    <TableCell className="text-sm">{row.hostelName || "—"}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{row.totalRequests}</TableCell>
                    <TableCell className="text-right tabular-nums">{row.outpasses}</TableCell>
                    <TableCell className="text-right tabular-nums">{row.eventTrips}</TableCell>
                    <TableCell className="text-right tabular-nums">{row.visitorPasses}</TableCell>
                    <TableCell className="text-right"><Badge variant={row.lateReturns ? "destructive" : "secondary"}>{row.lateReturns}</Badge></TableCell>
                    <TableCell className="text-sm">{row.lastMovementAt ? <><p>{formatDateTime(row.lastMovementAt)}</p><p className="text-xs text-muted-foreground">{row.lastMovementType ? typeLabel(row.lastMovementType) : ""}</p></> : "—"}</TableCell>
                    <TableCell className="text-right"><Button variant="outline" size="sm" onClick={() => { setRequestPage(1); setActivityPage(1); setStudentDetail(null); setSelectedStudentId(row.id); }}>View history</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <GatepassPagination page={pages.students} pageSize={pageSizes.students} total={studentTotal} itemLabel="students" onPageChange={(page) => setPages((current) => ({ ...current, students: page }))} onPageSizeChange={(size) => changePageSize("students", size)} />
        </section>
      )}

      {section === "late" && (
        <section className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div><h3 className="font-semibold">Completed late returns</h3><p className="text-xs text-muted-foreground">Only student movements with a recorded return later than the scheduled return time.</p></div>
            <Button variant="outline" size="sm" className="gap-2" disabled={!lateReturns.length} onClick={() => exportCsv("gate-pass-late-returns.csv", ["Request No", "Student(s)", "Admission No", "Class", "Section", "Due Back", "Actual Return", "Delay"], lateReturns.map((row) => [row.requestNo, row.studentName, row.admissionNo, row.className, row.sectionName, formatDateTime(row.requestedTo), formatDateTime(row.actualReturnAt), delayLabel(row.delayMinutes)]))}><Download className="size-4" /> Export page CSV</Button>
          </div>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <Table>
              <TableHeader className="bg-muted/50"><TableRow><TableHead>Request</TableHead><TableHead>Student(s)</TableHead><TableHead>Class / section</TableHead><TableHead>Due back</TableHead><TableHead>Actual return</TableHead><TableHead>Delay</TableHead><TableHead className="text-right">Details</TableHead></TableRow></TableHeader>
              <TableBody>
                {listLoading && !lateReturns.length ? <EmptyRow columns={7} text="Loading late-return report…" /> : lateReturns.length === 0 ? <EmptyRow columns={7} text="No completed late returns match these filters." /> : lateReturns.map((row) => (
                  <TableRow key={row.id}><TableCell><p className="font-medium">{row.requestNo}</p><p className="text-xs text-muted-foreground">{typeLabel(row.type)}</p></TableCell><TableCell><p className="font-medium">{row.studentName}</p><p className="text-xs text-muted-foreground">{row.admissionNo}</p></TableCell><TableCell className="text-sm">{[row.className, row.sectionName].filter(Boolean).join(" / ") || "—"}</TableCell><TableCell className="text-sm">{formatDateTime(row.requestedTo)}</TableCell><TableCell className="text-sm">{formatDateTime(row.actualReturnAt)}</TableCell><TableCell><Badge variant="destructive">{delayLabel(row.delayMinutes)}</Badge></TableCell><TableCell className="text-right"><Button variant="outline" size="sm" onClick={() => setDetailRequestId(row.requestId)}>View request</Button></TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <GatepassPagination page={pages.late} pageSize={pageSizes.late} total={lateTotal} itemLabel="late returns" onPageChange={(page) => setPages((current) => ({ ...current, late: page }))} onPageSizeChange={(size) => changePageSize("late", size)} />
        </section>
      )}

      {section === "activity" && (
        <section className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div><h3 className="font-semibold">Historical gate activity</h3><p className="text-xs text-muted-foreground">QR scans and manual gate entries within the selected reporting period.</p></div>
            <Button variant="outline" size="sm" className="gap-2" disabled={!activity.length} onClick={() => exportCsv("gate-pass-activity.csv", ["Time", "Request", "Student / visitor", "Movement", "Gate", "Recorded by", "Result", "Manual", "Remarks"], activity.map((row) => [formatDateTime(row.scanTime), row.pass.movementRequest.requestNo, row.pass.movementRequest.students.map((student) => student.student ? `${student.student.firstName} ${student.student.lastName}`.trim() : student.studentName).join("; ") || row.pass.movementRequest.hostName, row.direction, row.gate?.name, row.scannedBy?.name, row.result, row.isManual ? "Yes" : "No", row.remarks]))}><Download className="size-4" /> Export page CSV</Button>
          </div>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <Table>
              <TableHeader className="bg-muted/50"><TableRow><TableHead>Time</TableHead><TableHead>Request</TableHead><TableHead>Student / visitor</TableHead><TableHead>Movement</TableHead><TableHead>Gate</TableHead><TableHead>Recorded by</TableHead><TableHead>Result</TableHead><TableHead>Method</TableHead></TableRow></TableHeader>
              <TableBody>
                {listLoading && !activity.length ? <EmptyRow columns={8} text="Loading gate activity…" /> : activity.length === 0 ? <EmptyRow columns={8} text="No gate activity matches these filters." /> : activity.map((row) => {
                  const request = row.pass.movementRequest;
                  const who = request.students.map((student) => student.student ? `${student.student.firstName} ${student.student.lastName}`.trim() : student.studentName).filter(Boolean).join(", ") || request.hostName || "—";
                  return <TableRow key={row.id}><TableCell className="whitespace-nowrap text-sm">{formatDateTime(row.scanTime)}</TableCell><TableCell className="font-medium">{request.requestNo}</TableCell><TableCell className="max-w-52 truncate text-sm">{who}</TableCell><TableCell><Badge variant="secondary">{row.direction === "OUT" ? "Exit / leave" : "Entry / return"}</Badge></TableCell><TableCell className="text-sm">{row.gate?.name || "—"}</TableCell><TableCell className="text-sm">{row.scannedBy?.name || "—"}</TableCell><TableCell><Badge variant={row.result === "ALLOWED" ? "outline" : "destructive"}>{row.result.replaceAll("_", " ")}</Badge></TableCell><TableCell>{row.isManual ? <Badge variant="outline">Manual</Badge> : <Badge variant="secondary">QR</Badge>}</TableCell></TableRow>;
                })}
              </TableBody>
            </Table>
          </div>
          <GatepassPagination page={pages.activity} pageSize={pageSizes.activity} total={activityTotal} itemLabel="gate activities" onPageChange={(page) => setPages((current) => ({ ...current, activity: page }))} onPageSizeChange={(size) => changePageSize("activity", size)} />
        </section>
      )}

      <Dialog open={!!selectedStudentId} onOpenChange={(open) => !open && setSelectedStudentId(null)}>
        <DialogContent className="max-h-[90vh] w-[96vw] overflow-y-auto sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>{studentDetail?.student.name ?? "Student movement history"}</DialogTitle>
            <DialogDescription>{studentDetail ? `Admission no. ${studentDetail.student.admissionNo} · ${[studentDetail.student.className, studentDetail.student.sectionName].filter(Boolean).join(" / ") || "Class not available"} · ${studentDetail.student.hostel?.name ?? "No hostel assigned"}` : "Loading student history"}</DialogDescription>
          </DialogHeader>

          {studentDetailLoading && !studentDetail ? <div className="flex justify-center py-12"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div> : studentDetail ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Requests</p><p className="text-xl font-semibold">{studentDetail.requests.total}</p></div>
                <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Gate activities</p><p className="text-xl font-semibold">{studentDetail.activity.total}</p></div>
                <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Student status</p><p className="mt-1 text-sm font-semibold">{studentDetail.student.status}</p></div>
                <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Academic session</p><p className="mt-1 truncate text-sm font-semibold">{studentDetail.student.sessionName ?? "All sessions"}</p></div>
              </div>

              <section className="space-y-2">
                <div><h3 className="font-semibold">Movement request history</h3><p className="text-xs text-muted-foreground">Includes requests even when no gate scan was recorded.</p></div>
                <div className="overflow-x-auto rounded-lg border">
                  <Table><TableHeader className="bg-muted/50"><TableRow><TableHead>Request</TableHead><TableHead>Period</TableHead><TableHead>Actual exit</TableHead><TableHead>Actual return</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Details</TableHead></TableRow></TableHeader>
                    <TableBody>{studentDetail.requests.items.length ? studentDetail.requests.items.map((request) => <TableRow key={request.id}><TableCell><p className="font-medium">{request.requestNo}</p><p className="text-xs text-muted-foreground">{typeLabel(request.type)}</p></TableCell><TableCell className="text-sm">{formatDateTime(request.requestedFrom)}<p className="text-xs text-muted-foreground">to {formatDateTime(request.requestedTo)}</p></TableCell><TableCell className="text-sm">{formatDateTime(request.actualExitAt)}</TableCell><TableCell className="text-sm">{formatDateTime(request.actualReturnAt)}</TableCell><TableCell><StatusBadge status={request.status} /></TableCell><TableCell className="text-right"><Button variant="outline" size="sm" onClick={() => setDetailRequestId(request.id)}>View</Button></TableCell></TableRow>) : <EmptyRow columns={6} text="No movement requests for this student in the selected filters." />}</TableBody>
                  </Table>
                </div>
                <GatepassPagination page={requestPage} pageSize={requestPageSize} total={studentDetail.requests.total} itemLabel="requests" onPageChange={setRequestPage} onPageSizeChange={(size) => { setRequestPageSize(size); setRequestPage(1); }} />
              </section>

              <section className="space-y-2">
                <div><h3 className="font-semibold">Gate activity history</h3><p className="text-xs text-muted-foreground">Includes recorded QR scans and manual gate entries.</p></div>
                <div className="overflow-x-auto rounded-lg border">
                  <Table><TableHeader className="bg-muted/50"><TableRow><TableHead>Time</TableHead><TableHead>Request</TableHead><TableHead>Direction</TableHead><TableHead>Gate</TableHead><TableHead>Recorded by</TableHead><TableHead>Result</TableHead><TableHead>Method / remarks</TableHead></TableRow></TableHeader>
                    <TableBody>{studentDetail.activity.items.length ? studentDetail.activity.items.map((log) => <TableRow key={log.id}><TableCell className="whitespace-nowrap text-sm">{formatDateTime(log.scanTime)}</TableCell><TableCell className="font-medium">{log.pass.movementRequest.requestNo}</TableCell><TableCell><Badge variant="secondary">{log.direction}</Badge></TableCell><TableCell className="text-sm">{log.gate?.name ?? "—"}</TableCell><TableCell className="text-sm">{log.scannedBy?.name ?? "—"}</TableCell><TableCell className="text-sm">{log.result.replaceAll("_", " ")}</TableCell><TableCell className="max-w-48 text-sm">{log.isManual ? "Manual" : "QR"}{log.remarks ? ` · ${log.remarks}` : ""}</TableCell></TableRow>) : <EmptyRow columns={7} text="No gate scans or manual entries for this student in the selected filters." />}</TableBody>
                  </Table>
                </div>
                <GatepassPagination page={activityPage} pageSize={activityPageSize} total={studentDetail.activity.total} itemLabel="activities" onPageChange={setActivityPage} onPageSizeChange={(size) => { setActivityPageSize(size); setActivityPage(1); }} />
              </section>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ReportRequestDetailDialog requestId={detailRequestId} onClose={() => setDetailRequestId(null)} />
    </div>
  );
}
