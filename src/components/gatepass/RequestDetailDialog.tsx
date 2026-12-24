"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { gatepassService, mediaUrl, type MovementRequest } from "@/services/gatepass.service";
import { StatusBadge, StudentAvatar, TYPE_LABEL, apiError, formatDateTime, formatDay, fullName } from "./shared";

interface Props {
  requestId: string | null;
  onClose: () => void;
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value || "—"}</p>
    </div>
  );
}

const ACTION_CLASS = {
  PENDING: "border-gray-200 bg-gray-50 text-gray-600",
  APPROVED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
} as const;

export default function RequestDetailDialog({ requestId, onClose }: Props) {
  const [request, setRequest] = useState<MovementRequest | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!requestId) {
      setRequest(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    gatepassService.movement
      .getById(requestId)
      .then((data) => {
        if (!cancelled) setRequest(data);
      })
      .catch((error) => {
        if (cancelled) return;
        toast.error(apiError(error, "Could not load the request"));
        onClose();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  const isVisitor = request?.type === "VISITOR";

  return (
    <Dialog open={!!requestId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] w-[95vw] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-3">
            {request?.requestNo ?? "Request"}
            {request && <StatusBadge status={request.status} />}
          </DialogTitle>
          <DialogDescription>
            {request
              ? request.kind === "EXTENSION"
                ? `Extension request · ${TYPE_LABEL[request.type]}`
                : request.kind === "DROP_OFF"
                ? `Drop-off request · ${TYPE_LABEL[request.type]}`
                : TYPE_LABEL[request.type]
              : "Loading request details"}
          </DialogDescription>
        </DialogHeader>

        {loading || !request ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              {isVisitor ? (
                <>
                  <Info label="Visit day" value={`${formatDay(request.requestedFrom)} (valid all day)`} />
                  <Info label="Purpose of visit" value={request.purpose} />
                  <Info label="Staff member being met" value={request.hostName} />
                  <Info label="Raised by" value={request.raisedBy?.name ?? request.raisedByName} />
                  <Info label="Visitor email" value={request.visitorEmail} />
                  <Info label="Organisation" value={request.visitorOrganisation} />
                  <Info label="Visitor count" value={String(request.visitorCount ?? 1)} />
                  <Info label="Routed to" value={request.visitorRecipient} />
                  <Info label="Entered at" value={formatDateTime(request.actualExitAt)} />
                  <Info label="Left at" value={formatDateTime(request.actualReturnAt)} />
                </>
              ) : (
                <>
                  <Info label="Leaves" value={formatDateTime(request.requestedFrom)} />
                  <Info label="Returns by" value={formatDateTime(request.requestedTo)} />
                  <Info label="Reason / event" value={request.purpose} />
                  <Info label="Destination" value={request.destination} />
                  <Info label="Raised by" value={request.raisedBy?.name ?? request.raisedByName} />
                  {request.accompanyingPerson && <Info label="Maitre / home mother" value={request.accompanyingPerson} />}
                  <Info label="Actual exit" value={formatDateTime(request.actualExitAt)} />
                  <Info label="Actual return" value={formatDateTime(request.actualReturnAt)} />
                  {request.closeNote && <Info label="Closing note" value={request.closeNote} />}
                </>
              )}
            </div>

            {request.kind === "STANDARD" && (request.followUpRequests?.length ?? 0) > 0 && (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Follow-up tickets</h3>
                {request.followUpRequests?.map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                    <div>
                      <p className="font-medium">
                        {item.kind === "EXTENSION" ? "Extension" : "Drop-off"} · {item.requestNo}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                ))}
              </section>
            )}

            {request.students.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">
                  {isVisitor ? "Student being visited" : "Students"} ({request.students.length})
                </h3>

                <div className="space-y-2">
                  {request.students.map(({ id, student }) => {
                    const enrollment = student.enrollments?.[0];
                    const name = fullName(student);

                    return (
                      <div key={id} className="flex items-center gap-3 rounded-lg border p-3">
                        <StudentAvatar name={name} photoUrl={student.photoUrl} />
                        <div className="text-sm">
                          <p className="font-medium">{name}</p>
                          <p className="text-muted-foreground">
                            Adm. no. {student.admissionNo}
                            {enrollment ? ` · ${enrollment.class.name} - ${enrollment.section.name}` : ""}
                            {student.hostel ? ` · ${student.hostel.name}` : ""}
                            {student.room ? ` · Room ${student.room.roomNo}` : ""}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {request.pickupPersons && request.pickupPersons.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">
                  {isVisitor ? "Visitor ID verification" : "Pickup persons"} ({request.pickupPersons.length})
                </h3>

                {request.pickupPersons.map((person) => (
                  <div key={person.id} className="space-y-3 rounded-lg border p-4">
                    <div className="grid grid-cols-2 gap-3">
                      <Info label="Name" value={person.name} />
                      <Info label="Relation" value={person.relation} />
                      <Info label="Phone" value={person.phone} />
                      <Info label="ID proof type" value={person.idProofType} />
                      <Info label="ID proof number" value={person.idProofNumber} />
                    </div>

                    {person.idProofUrl ? (
                      <a href={mediaUrl(person.idProofUrl)} target="_blank" rel="noopener noreferrer" className="block w-fit">
                        <img src={mediaUrl(person.idProofUrl)} alt={`${person.name} ID proof`} className="max-h-80 w-auto rounded-lg border object-contain" />
                        <span className="mt-2 block text-xs text-primary">Open full image</span>
                      </a>
                    ) : (
                      <p className="text-sm text-destructive">ID proof image unavailable</p>
                    )}
                  </div>
                ))}
              </section>
            )}

            {request.approvals && request.approvals.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Approvals</h3>

                <div className="space-y-2">
                  {request.approvals.map((approval) => {
                    const who = approval.assignedApprover?.name ? `Housemistress: ${approval.assignedApprover.name}` : "Housemistress";

                    return (
                      <div key={approval.id} className="rounded-lg border p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium">{who}</p>
                          <Badge variant="outline" className={ACTION_CLASS[approval.action]}>
                            {approval.action === "PENDING" ? "Pending" : approval.action === "APPROVED" ? "Approved" : "Rejected"}
                          </Badge>
                        </div>

                        {approval.actedAt && (
                          <p className="text-muted-foreground">
                            {approval.approver?.name ? `${approval.approver.name} · ` : ""}
                            {formatDateTime(approval.actedAt)}
                          </p>
                        )}

                        {approval.remarks && <p className="mt-1">{approval.remarks}</p>}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
