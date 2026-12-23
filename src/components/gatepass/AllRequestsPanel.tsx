"use client";

import { useEffect, useState } from "react";
import { Inbox, Loader2, Search } from "lucide-react";
import { toast } from "sonner";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePermissions } from "@/hooks/usePermission";
import { useGatepassStore } from "@/store/gatepassStore";
import ManualReturnDialog, { type ManualTarget } from "./ManualReturnDialog";
import GatepassPagination from "./GatepassPagination";
import RequestDetailDialog from "./RequestDetailDialog";
import { useAcademicStore } from "@/store/academicStore";
import { RequestPeriod, StatusBadge, TYPE_LABEL, apiError, studentsLabel } from "./shared";

const DEFAULT_PAGE_SIZE = 10;
const MANUAL_STATUSES = ["APPROVED", "OUT", "OVERDUE", "INSIDE", "EXPIRED"];

export default function AllRequestsPanel() {
  const requests = useGatepassStore((s) => s.allRequests);
  const total = useGatepassStore((s) => s.allTotal);
  const loading = useGatepassStore((s) => s.loading.allRequests);
  const fetchAllRequests = useGatepassStore((s) => s.fetchAllRequests);
  const revokeRequest = useGatepassStore((s) => s.revokeRequest);
  const { has } = usePermissions();
  const canManual = has("gate.manual");
  const sessions = useAcademicStore((s) => s.sessions);
  const fetchSessions = useAcademicStore((s) => s.fetchSessions);

  const [sessionId, setSessionId] = useState("");

  useEffect(() => {
    fetchSessions().catch((error) => toast.error(apiError(error, "Could not load academic sessions")));
  }, [fetchSessions]);
  const canRevoke = has("movement.finalize");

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
  const [detailId, setDetailId] = useState<string | null>(null);
  const [revokeId, setRevokeId] = useState<string | null>(null);
  const [revoking, setRevoking] = useState(false);
  const [manual, setManual] = useState<ManualTarget | null>(null);

  useEffect(() => {
    fetchAllRequests({
      page,
      limit: pageSize,
      q: q || undefined,
      sessionId: sessionId || undefined,
    }).catch((error) => toast.error(apiError(error, "Could not load the requests")));
  }, [page, pageSize, q, sessionId, fetchAllRequests]);

  const confirmRevoke = async () => {
    if (!revokeId) return;

    try {
      setRevoking(true);

      await revokeRequest(revokeId);

      toast.success("Pass revoked");
      setRevokeId(null);

      if (requests.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        await fetchAllRequests({
          page,
          limit: pageSize,
          q: q || undefined,
          sessionId: sessionId || undefined,
        }).catch((error) => {
          toast.error(apiError(error, "Could not refresh the requests"));
        });
      }
    } catch (error) {
      toast.error(apiError(error, "Could not revoke the pass"));
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-start">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search request no, student, destination..." className="h-10 bg-background pl-9" />
        </div>

        <div className="w-full sm:w-36">
          <Select
            value={sessionId || "all"}
            onValueChange={(value) => {
              setSessionId(value === "all" ? "" : value);
              setPage(1);
            }}
          >
            <SelectTrigger id="all-requests-session" aria-label="Filter by academic session" className="h-10 w-full bg-white! text-gray-900! dark:bg-white! dark:text-gray-900!">
              <SelectValue placeholder="All sessions" />
            </SelectTrigger>

            <SelectContent className="border-gray-200! bg-white! text-gray-900! opacity-100! shadow-md dark:border-gray-200! dark:bg-white! dark:text-gray-900!">
              <SelectItem value="all">All sessions</SelectItem>

              {sessions.map((session) => (
                <SelectItem key={session.id} value={session.id}>
                  {session.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Request</TableHead>
              <TableHead>Raised by</TableHead>
              <TableHead>Who</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading && requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center">
                  <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  <Inbox className="mx-auto mb-2 size-6" />
                  No requests yet
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell>
                    <p className="font-medium">{request.requestNo}</p>
                    <p className="text-xs text-muted-foreground">
                      {request.kind === "EXTENSION"
                        ? "Extension request"
                        : request.kind === "DROP_OFF"
                          ? "Drop-off request"
                          : TYPE_LABEL[request.type]}
                    </p>
                  </TableCell>

                  <TableCell className="text-sm">{request.raisedBy?.name ?? request.raisedByName ?? "—"}</TableCell>

                  <TableCell className="max-w-56">
                    <p className="truncate">{studentsLabel(request)}</p>
                  </TableCell>

                  <TableCell className="text-sm">
                    <RequestPeriod request={request} />
                  </TableCell>

                  <TableCell>
                    <StatusBadge status={request.status} />
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setDetailId(request.id)}>
                        View
                      </Button>

                      {request.kind === "STANDARD" && canManual && MANUAL_STATUSES.includes(request.status) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setManual({
                              id: request.id,
                              requestNo: request.requestNo,
                              type: request.type,
                              status: request.status,
                              requestedFrom: request.requestedFrom,
                              requestedTo: request.requestedTo,
                              actualExitAt: request.actualExitAt,
                            })
                          }
                        >
                          {request.type === "VISITOR" ? "Record leaving" : "Record return"}
                        </Button>
                      )}

                      {request.kind === "STANDARD" && request.status === "APPROVED" && canRevoke && (
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700" onClick={() => setRevokeId(request.id)}>
                          Revoke
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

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

      <RequestDetailDialog requestId={detailId} onClose={() => setDetailId(null)} />

      <ManualReturnDialog
        target={manual}
        onClose={() => setManual(null)}
        onDone={() =>
          void fetchAllRequests({
            page,
            limit: pageSize,
            q: q || undefined,
            sessionId: sessionId || undefined,
          })
        }
      />

      <AlertDialog open={!!revokeId} onOpenChange={(open) => !open && setRevokeId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke this pass?</AlertDialogTitle>
            <AlertDialogDescription>The request is cancelled and its QR code stops working. This is only possible before the pass is used. It cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={revoking}>Keep pass</AlertDialogCancel>
            <AlertDialogAction
              disabled={revoking}
              onClick={(event) => {
                event.preventDefault();
                void confirmRevoke();
              }}
            >
              {revoking ? "Revoking..." : "Revoke pass"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
