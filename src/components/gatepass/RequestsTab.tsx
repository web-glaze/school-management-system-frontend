"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Eye, Loader2, Plus, QrCode, Search, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useGatepassStore } from "@/store/gatepassStore";
import { gatepassService, type MovementRequest } from "@/services/gatepass.service";
import QrDialog from "./QrDialog";
import RaiseRequestDialog from "./RaiseRequestDialog";
import RequestDetailDialog from "./RequestDetailDialog";
import LateGatepassDialog from "./LateGatepassDialog";
import { RowActions, StatusBadge, TH, THEAD_CLASS, TYPE_LABEL, TableCard, TableEmptyRow, TableLoadingRow, apiError, formatDateTime, studentsLabel, RequestPeriod } from "./shared";
import GatepassPagination from "./GatepassPagination";

const DEFAULT_PAGE_SIZE = 10;
const CANCELLABLE = ["PENDING_HOUSEMISTRESS", "APPROVED"];
const QR_STATUSES = ["APPROVED", "OUT", "OVERDUE", "INSIDE"];

function isLateTicket(request: MovementRequest) {
  return request.kind === "STANDARD" && request.type !== "VISITOR" && (request.status === "OVERDUE" || (request.status === "OUT" && new Date(request.requestedTo).getTime() < Date.now()));
}

export default function RequestsTab() {
  const requests = useGatepassStore((s) => s.myRequests);
  const total = useGatepassStore((s) => s.myTotal);
  const loading = useGatepassStore((s) => s.loading.myRequests);
  const fetchMyRequests = useGatepassStore((s) => s.fetchMyRequests);
  const cancelRequest = useGatepassStore((s) => s.cancelRequest);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");

  // Prefill from the global search link (?q=...).
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("q");
    if (initial) setSearch(initial);
  }, []);

  // Wait until typing stops, then search from page 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const [raiseOpen, setRaiseOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [qrId, setQrId] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const cancelRequestItem = requests.find((request) => request.id === cancelId) ?? null;
  const [cancelling, setCancelling] = useState(false);
  const [lateRequestId, setLateRequestId] = useState<string | null>(null);
  const [lateRequests, setLateRequests] = useState<MovementRequest[]>([]);
  const [lastAutoPromptKey, setLastAutoPromptKey] = useState<string | null>(null);

  const refreshLateRequests = async () => {
    try {
      setLateRequests(await gatepassService.movement.lateMine());
    } catch (error) {
      toast.error(apiError(error, "Could not check for overdue Gatepasses"));
    }
  };

  useEffect(() => {
    fetchMyRequests({
      page,
      limit: pageSize,
      q: q || undefined,
    }).catch((error) => toast.error(apiError(error, "Could not load your requests")));
  }, [page, pageSize, q, fetchMyRequests]);

  // Fetch overdue originals independently of pagination so an older late
  // request cannot be hidden on a later page of the request history.
  useEffect(() => {
    void refreshLateRequests();
    const interval = window.setInterval(() => {
      void refreshLateRequests();
    }, 5 * 60 * 1000);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prompt once per overdue ticket during this screen session. The row action
  // remains available after the user closes the popup.
  useEffect(() => {
    const overdue = lateRequests.find((request) => {
      if (!isLateTicket(request)) return false;
      const followUps = request.followUpRequests ?? [];
      return !followUps.some((item) => (item.kind === "EXTENSION" && item.status === "PENDING_HOUSEMISTRESS") || (item.kind === "DROP_OFF" && ["PENDING_HOUSEMISTRESS", "APPROVED"].includes(item.status)));
    });

    if (overdue) {
      const followUpState = (overdue.followUpRequests ?? [])
        .map((item) => `${item.id}:${item.status}`)
        .sort()
        .join(",");
      const originalDeadline = overdue.originalRequestedTo ?? overdue.requestedTo;
      const graceDeadline = overdue.graceExpiresAt ?? new Date(new Date(originalDeadline).getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();
      const phase = Date.now() > new Date(graceDeadline).getTime() ? "drop-off" : "extension";
      const promptKey = `${overdue.id}:${phase}:${followUpState}`;

      if (promptKey !== lastAutoPromptKey) {
        setLastAutoPromptKey(promptKey);
        setLateRequestId(overdue.id);
      }
    }
  }, [lateRequests, lastAutoPromptKey]);

  const confirmCancel = async () => {
    if (!cancelId) return;

    try {
      setCancelling(true);

      await cancelRequest(cancelId);

      toast.success("Request cancelled");
      setCancelId(null);

      // Move to the previous page if the last request on this page was cancelled.
      if (requests.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        await fetchMyRequests({
          page,
          limit: pageSize,
          q: q || undefined,
        }).catch((error) => {
          toast.error(apiError(error, "Could not refresh your requests"));
        });
      }
    } catch (error) {
      toast.error(apiError(error, "Could not cancel the request"));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold">My requests</h2>
          <p className="text-sm text-muted-foreground">Raise a request and follow its approval.</p>
        </div>

        <Button className="gap-2" onClick={() => setRaiseOpen(true)}>
          <Plus className="size-4" />
          New request
        </Button>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search request no, student, destination..." className="h-10 bg-background pl-9" />
        </div>
      </div>

      <TableCard>
        <Table>
          <TableHeader className={THEAD_CLASS}>
            <TableRow className="hover:bg-transparent">
              <TableHead className={`${TH} pl-4 sm:pl-6`}>Request</TableHead>
              <TableHead className={`${TH} hidden md:table-cell`}>Students</TableHead>
              <TableHead className={`${TH} hidden md:table-cell`}>Period</TableHead>
              <TableHead className={`${TH} hidden sm:table-cell`}>Status</TableHead>
              <TableHead className={`${TH} w-14 pr-4 text-right sm:pr-6 md:w-28`}>Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="divide-y divide-border/30">
            {loading && requests.length === 0 ? (
              <TableLoadingRow colSpan={5} />
            ) : requests.length === 0 ? (
              <TableEmptyRow colSpan={5} title="No requests yet" text="Raise a new request to get started." />
            ) : (
              requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="py-4 pl-4 align-middle sm:pl-6">
                    <div className="min-w-0 max-w-56 space-y-1 sm:max-w-none">
                      <p className="font-semibold leading-tight">{request.requestNo}</p>
                      <p className="text-xs text-muted-foreground">{request.kind === "EXTENSION" ? "Extension request" : request.kind === "DROP_OFF" ? "Drop-off request" : TYPE_LABEL[request.type]}</p>
                      <p className="truncate text-sm text-foreground/60 md:hidden">{studentsLabel(request)}</p>
                      <p className="text-xs text-muted-foreground md:hidden">
                        {request.kind === "DROP_OFF"
                          ? request.plannedDropOffAt
                            ? `Planned drop-off: ${formatDateTime(request.plannedDropOffAt)}`
                            : "Drop-off time to be coordinated"
                          : `${formatDateTime(request.requestedFrom)} to ${formatDateTime(request.requestedTo)}`}
                      </p>
                      <div className="pt-1 sm:hidden">
                        <StatusBadge status={request.status} />
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="hidden max-w-56 py-4 align-middle md:table-cell">
                    <p className="truncate">{studentsLabel(request)}</p>
                  </TableCell>

                  <TableCell className="hidden py-4 align-middle text-sm md:table-cell">
                    <RequestPeriod request={request} />
                  </TableCell>

                  <TableCell className="hidden py-4 align-middle sm:table-cell">
                    <StatusBadge status={request.status} />
                  </TableCell>

                  <TableCell className="py-4 pr-4 text-right align-middle sm:pr-6">
                    <RowActions
                      actions={[
                        {
                          label: "View",
                          icon: Eye,
                          onClick: () => setDetailId(request.id),
                        },
                        {
                          label: "Handle late Gatepass",
                          icon: AlertTriangle,
                          onClick: () => setLateRequestId(request.id),
                          hidden: !isLateTicket(request),
                        },
                        {
                          label: "Show QR",
                          icon: QrCode,
                          onClick: () => setQrId(request.id),
                          hidden: !(request.pass && QR_STATUSES.includes(request.status)),
                        },
                        {
                          label: "Cancel request",
                          icon: XCircle,
                          danger: true,
                          onClick: () => setCancelId(request.id),
                          hidden: request.kind === "STANDARD" ? !CANCELLABLE.includes(request.status) : request.status !== "PENDING_HOUSEMISTRESS",
                        },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableCard>

      <GatepassPagination
        page={page}
        pageSize={pageSize}
        total={total}
        itemLabel="requests"
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

      <RaiseRequestDialog
        open={raiseOpen}
        onOpenChange={setRaiseOpen}
        onCreated={() => {
          setPage(1);
          fetchMyRequests({
            page: 1,
            limit: pageSize,
            q: q || undefined,
          }).catch(() => undefined);
        }}
      />

      <RequestDetailDialog requestId={detailId} onClose={() => setDetailId(null)} />

      <LateGatepassDialog
        request={[...requests, ...lateRequests].find((request) => request.id === lateRequestId) ?? null}
        open={!!lateRequestId}
        onOpenChange={(open) => !open && setLateRequestId(null)}
        onSubmitted={() => {
          setLateRequestId(null);
          fetchMyRequests({ page, limit: pageSize, q: q || undefined }).catch(() => undefined);
          void refreshLateRequests();
        }}
      />

      <QrDialog requestId={qrId} onClose={() => setQrId(null)} />

      <AlertDialog open={!!cancelId} onOpenChange={(open) => !open && setCancelId(null)}>
        <AlertDialogContent className="sm:max-w-105">
          <AlertDialogHeader>
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-destructive/10">
              <XCircle className="size-6 text-destructive" />
            </div>

            <AlertDialogTitle className="w-full text-center text-xl">Cancel this request?</AlertDialogTitle>

            <AlertDialogDescription className="text-center wrap-break-word">
              {cancelRequestItem?.kind === "STANDARD"
                ? "Cancelling this request will invalidate its QR pass. This action cannot be undone."
                : "This request will be cancelled. The original Gate Pass will remain unchanged."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel disabled={cancelling} className="h-11">
              Keep request
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void confirmCancel();
              }}
              disabled={cancelling}
              className="h-11 bg-destructive text-white hover:bg-destructive/90"
            >
              {cancelling ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Cancelling...
                </>
              ) : (
                <>
                  <XCircle className="mr-2 size-4" />
                  Cancel request
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
