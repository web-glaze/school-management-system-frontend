"use client";

import { useEffect, useState } from "react";
import { Inbox, Loader2, Search } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MovementRequest } from "@/services/gatepass.service";
import { useGatepassStore } from "@/store/gatepassStore";
import DecisionDialog from "./DecisionDialog";
import RequestDetailDialog from "./RequestDetailDialog";
import GatepassPagination from "./GatepassPagination";
import { StudentAvatar, TYPE_LABEL, apiError, formatDateTime, formatDay, fullName } from "./shared";

const SHOWN_STUDENTS = 3;

function StudentLine({ item }: { item: MovementRequest["students"][number] }) {
  const student = item.student;
  const name = fullName(student);
  const enrollment = student.enrollments?.[0];

  return (
    <div className="flex items-center gap-3">
      <StudentAvatar name={name} photoUrl={student.photoUrl} size={36} />

      <div className="min-w-0 text-sm">
        <p className="truncate font-medium">{name}</p>
        <p className="text-muted-foreground">
          Adm. no. {student.admissionNo}
          {enrollment ? ` · ${enrollment.class.name} - ${enrollment.section.name}` : ""}
          {student.hostel ? ` · ${student.hostel.name}` : ""}
        </p>
      </div>
    </div>
  );
}

interface Props {
  mode: "housemistress" | "publicVisitor";
}

export default function PendingList({ mode }: Props) {
  const pendingHousemother = useGatepassStore((s) => s.pendingHousemother);
  const pendingVisitors = useGatepassStore((s) => s.pendingPublicVisitors);
  const pending = mode === "publicVisitor" ? pendingVisitors : pendingHousemother;
  const loading = useGatepassStore((s) => s.loading.approvals);
  const fetchHousemistress = useGatepassStore((s) => s.fetchPendingHousemother);
  const fetchVisitors = useGatepassStore((s) => s.fetchPendingPublicVisitors);

  const [detailId, setDetailId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [decision, setDecision] = useState<{
    request: MovementRequest;
    action: "APPROVED" | "REJECTED";
  } | null>(null);

  // Prefill from the global search link (?q=...).
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("q");

    if (initial) {
      setSearch(initial);
    }
  }, []);

  // Fetch pending approval requests.
  useEffect(() => {
    const task = mode === "publicVisitor" ? fetchVisitors : fetchHousemistress;
    task().catch((error) => toast.error(apiError(error, "Could not load the requests")));
  }, [fetchHousemistress, fetchVisitors, mode]);

  const term = search.trim().toLowerCase();

  const list = term
    ? pending.filter((request) =>
        [request.requestNo, request.raisedBy?.name, request.purpose, request.destination, request.hostName, ...request.students.flatMap((s) => [fullName(s.student), s.student.admissionNo])]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term))
      )
    : pending;

  // Keep the current page within the available page range.
  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(list.length / pageSize));

    if (page > lastPage) {
      setPage(lastPage);
    }
  }, [list.length, page, pageSize]);

  const paginatedList = list.slice((page - 1) * pageSize, page * pageSize);

  if (loading && pending.length === 0) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (pending.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card py-16 text-center text-muted-foreground">
        <Inbox className="mx-auto mb-2 size-6" />
        {mode === "publicVisitor" ? "No public visitor requests are waiting for your approval." : "Nothing is waiting for your approval."}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold">{mode === "publicVisitor" ? "Public visitor requests" : "Housemistress approvals"}</h3>
        <p className="text-sm text-muted-foreground">{pending.length} request{pending.length === 1 ? "" : "s"} waiting for you</p>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search request no, student, destination..."
          className="h-10 bg-background pl-9"
        />
      </div>

      {/* Pagination */}
      <GatepassPagination
        page={page}
        pageSize={pageSize}
        total={list.length}
        itemLabel="requests"
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

      {list.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No requests match your search.</p>}

      {paginatedList.map((request) => {
        const extra = request.students.length - SHOWN_STUDENTS;

        return (
          <div key={request.id} className="space-y-4 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{request.requestNo}</p>
                <p className="text-sm text-muted-foreground">
                  Raised by {request.raisedBy?.name ?? request.raisedByName ?? "—"} on {formatDateTime(request.createdAt)}
                </p>
              </div>

              <Badge variant="secondary">
                {request.kind === "EXTENSION" ? "Extension request" : request.kind === "DROP_OFF" ? "Drop-off request" : TYPE_LABEL[request.type]}
              </Badge>
            </div>

            <div className="space-y-2">
              {mode === "publicVisitor" && request.pickupPersons?.map((person) => <div key={person.id} className="rounded-lg bg-muted/40 p-3 text-sm"><p className="font-medium">{person.name}</p><p>{person.phone ?? "No phone"} · {person.relation}</p><p>{request.visitorEmail ?? ""}</p><p>{request.visitorOrganisation ?? ""}</p><p>{request.visitorCount ?? 1} visitor(s) · Routed to {request.visitorRecipient ?? ""}</p></div>)}
              {request.students.slice(0, SHOWN_STUDENTS).map((item) => (
                <StudentLine key={item.id} item={item} />
              ))}

              {extra > 0 && (
                <p className="text-sm text-muted-foreground">
                  and {extra} more student{extra === 1 ? "" : "s"}
                </p>
              )}
            </div>

            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">{request.type === "VISITOR" ? "Visit day" : "Leaves"}</p>
                <p className="font-medium">{request.type === "VISITOR" ? formatDay(request.requestedFrom) : formatDateTime(request.requestedFrom)}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  {request.kind === "DROP_OFF" ? "Planned drop-off" : request.type === "VISITOR" ? "Valid until" : request.kind === "EXTENSION" ? "Requested new return" : "Returns by"}
                </p>
                <p className="font-medium">
                  {request.kind === "DROP_OFF" && !request.plannedDropOffAt ? "To be coordinated" : formatDateTime(request.kind === "DROP_OFF" ? request.plannedDropOffAt : request.requestedTo)}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Reason / event</p>
                <p className="font-medium">{request.purpose || "—"}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">{request.type === "VISITOR" ? "Staff member being met" : "Destination"}</p>
                <p className="font-medium">{request.destination || request.hostName || "—"}</p>
              </div>

              {request.accompanyingPerson && (
                <div>
                  <p className="text-xs text-muted-foreground">Maitre / home mother</p>
                  <p className="font-medium">{request.accompanyingPerson}</p>
                </div>
              )}

              {request.pickupPersons && request.pickupPersons.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground">{request.type === "VISITOR" ? "Visitors" : "Pickup persons"}</p>
                  <p className="font-medium">{request.pickupPersons.map((p) => `${p.name} (${p.relation})`).join(", ")}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              {mode === "housemistress" && <Button variant="outline" onClick={() => setDetailId(request.id)}>View details and ID proof</Button>}

              <Button variant="outline" className="text-red-600 hover:text-red-700" onClick={() => setDecision({ request, action: "REJECTED" })}>
                Reject
              </Button>

              <Button onClick={() => setDecision({ request, action: "APPROVED" })}>Approve</Button>
            </div>
          </div>
        );
      })}

      <RequestDetailDialog requestId={detailId} onClose={() => setDetailId(null)} />

      {decision && <DecisionDialog key={`${decision.request.id}-${decision.action}`} mode={mode} request={decision.request} action={decision.action} onClose={() => setDecision(null)} />}
    </div>
  );
}
