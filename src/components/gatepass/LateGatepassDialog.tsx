"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MovementRequest } from "@/services/gatepass.service";
import { useGatepassStore } from "@/store/gatepassStore";
import { DateTimePicker, parseLocalValue } from "./pickers";
import { apiError, formatDateTime } from "./shared";

interface Props {
  request: MovementRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted: () => void;
}

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

export default function LateGatepassDialog({ request, open, onOpenChange, onSubmitted }: Props) {
  const createExtensionRequest = useGatepassStore((s) => s.createExtensionRequest);
  const createDropOffRequest = useGatepassStore((s) => s.createDropOffRequest);
  const [reason, setReason] = useState("");
  const [extensionTo, setExtensionTo] = useState("");
  const [plannedDropOffAt, setPlannedDropOffAt] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setReason("");
    setExtensionTo("");
    setPlannedDropOffAt("");
  }, [request?.id]);

  const originalDeadline = request?.originalRequestedTo ?? request?.requestedTo ?? "";
  const graceExpiresAt = useMemo(() => {
    if (!request) return null;
    return request.graceExpiresAt ?? new Date(new Date(originalDeadline).getTime() + THREE_DAYS_MS).toISOString();
  }, [request, originalDeadline]);

  if (!request) return null;

  const now = new Date();
  const graceExpired = graceExpiresAt ? now.getTime() > new Date(graceExpiresAt).getTime() : false;
  const maxExtendedAt = new Date(new Date(originalDeadline).getTime() + THREE_DAYS_MS);
  const minDate = now;
  const maxDate = maxExtendedAt;

  const followUps = request.followUpRequests ?? [];
  const pendingExtension = followUps.find(
    (item) => item.kind === "EXTENSION" && item.status === "PENDING_HOUSEMISTRESS",
  );
  const activeDropOff = followUps.find(
    (item) => item.kind === "DROP_OFF" && ["PENDING_HOUSEMISTRESS", "APPROVED"].includes(item.status),
  );

  const resetForm = () => {
    setReason("");
    setExtensionTo("");
    setPlannedDropOffAt("");
  };

  const close = (next: boolean) => {
    if (!next && !submitting) {
      resetForm();
      onOpenChange(false);
    }
  };

  const submitExtension = async () => {
    const selected = parseLocalValue(extensionTo);
    if (!selected) {
      toast.error("Choose the requested new return date and time");
      return;
    }
    if (selected <= new Date() || selected > maxExtendedAt) {
      toast.error("The new return time must be in the future and within three days of the original deadline");
      return;
    }

    try {
      setSubmitting(true);
      await createExtensionRequest(request.id, {
        requestedTo: selected.toISOString(),
        reason: reason.trim() || undefined,
      });
      toast.success("Extension request submitted for Housemistress approval");
      resetForm();
      onOpenChange(false);
      onSubmitted();
    } catch (error) {
      toast.error(apiError(error, "Could not submit the extension request"));
    } finally {
      setSubmitting(false);
    }
  };

  const submitDropOff = async () => {
    const selected = plannedDropOffAt ? parseLocalValue(plannedDropOffAt) : null;
    if (plannedDropOffAt && !selected) {
      toast.error("Choose a valid planned drop-off time");
      return;
    }
    if (selected && selected <= new Date()) {
      toast.error("The planned drop-off time must be in the future");
      return;
    }

    try {
      setSubmitting(true);
      await createDropOffRequest(request.id, {
        plannedDropOffAt: selected?.toISOString(),
        reason: reason.trim() || undefined,
      });
      toast.success("Drop-off request submitted for Housemistress approval");
      resetForm();
      onOpenChange(false);
      onSubmitted();
    } catch (error) {
      toast.error(apiError(error, "Could not submit the drop-off request"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[85vh] w-[95vw] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{graceExpired ? "Raise Drop-off Request" : "Late Gatepass"}</DialogTitle>
          <DialogDescription>
            {request.requestNo} · {request.students.map((item) => `${item.student.firstName} ${item.student.lastName}`.trim() || item.student.admissionNo).join(", ")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border p-3 text-sm">
            <p>Original approved return deadline: <span className="font-medium">{formatDateTime(originalDeadline)}</span></p>
            <p className="mt-1">Three-day grace period ends: <span className="font-medium">{graceExpiresAt ? formatDateTime(graceExpiresAt) : "—"}</span></p>
            <p className="mt-2 text-muted-foreground">
              The grace period is calculated from the original return deadline and does not restart when an extension request is submitted.
            </p>
          </div>

          {!graceExpired ? (
            pendingExtension ? (
              <div className="rounded-lg border p-4 text-sm">
                <p className="font-medium">Extension request awaiting approval</p>
                <p className="mt-1 text-muted-foreground">
                  Request {pendingExtension.requestNo} has been submitted. You can submit another extension only after this request is actioned.
                </p>
              </div>
            ) : activeDropOff ? (
              <div className="rounded-lg border p-4 text-sm">
                <p className="font-medium">A drop-off request is already active</p>
                <p className="mt-1 text-muted-foreground">Request {activeDropOff.requestNo} is {activeDropOff.status === "APPROVED" ? "approved" : "awaiting approval"}.</p>
              </div>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  Submit an extension request before the grace period expires. The approved extension can move the return deadline by no more than three days beyond the original deadline.
                </p>
                <div className="space-y-2">
                  <Label>Requested new return date and time</Label>
                  <DateTimePicker
                    value={extensionTo}
                    onChange={setExtensionTo}
                    placeholder="Choose new return date and time"
                    minDate={minDate}
                    maxDate={maxDate}
                    restrictGatepassHours={request.type === "OUTPASS"}
                    disabled={submitting}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Reason (optional)</Label>
                  <Textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} placeholder="Enter the reason for requesting an extension" disabled={submitting} />
                </div>
              </>
            )
          ) : activeDropOff ? (
            <div className="rounded-lg border p-4 text-sm">
              <p className="font-medium">Drop-off request already raised</p>
              <p className="mt-1 text-muted-foreground">Request {activeDropOff.requestNo} is {activeDropOff.status === "APPROVED" ? "approved" : "awaiting approval"}.</p>
            </div>
          ) : pendingExtension ? (
            <div className="rounded-lg border p-4 text-sm">
              <p className="font-medium">Extension request awaiting approval</p>
              <p className="mt-1 text-muted-foreground">Request {pendingExtension.requestNo} was submitted within the grace period. Wait for the Housemistress decision before raising a drop-off request.</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                The three-day grace period has expired. Raise a separate drop-off request so the school can arrange the student&apos;s return. This is not an extension of the original pass.
              </p>
              <div className="space-y-2">
                <Label>Planned drop-off date and time (optional)</Label>
                <DateTimePicker
                  value={plannedDropOffAt}
                  onChange={setPlannedDropOffAt}
                  placeholder="Choose expected arrival time"
                  minDate={minDate}
                  restrictGatepassHours={request.type === "OUTPASS"}
                  disabled={submitting}
                />
              </div>
              <div className="space-y-2">
                <Label>Details (optional)</Label>
                <Textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} placeholder="Add any details about the drop-off arrangement" disabled={submitting} />
              </div>
            </>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => close(false)} disabled={submitting}>Close</Button>
          {!graceExpired && !pendingExtension && !activeDropOff && (
            <Button onClick={submitExtension} disabled={submitting || !extensionTo} className="gap-2">
              {submitting && <Loader2 className="size-4 animate-spin" />}
              Submit extension
            </Button>
          )}
          {graceExpired && !activeDropOff && !pendingExtension && (
            <Button onClick={submitDropOff} disabled={submitting} className="gap-2">
              {submitting && <Loader2 className="size-4 animate-spin" />}
              Raise drop-off request
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
