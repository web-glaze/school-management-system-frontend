"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MovementRequest } from "@/services/gatepass.service";
import { useGatepassStore } from "@/store/gatepassStore";
import { apiError } from "./shared";

interface Props {
  mode: "housemistress";
  request: MovementRequest;
  action: "APPROVED" | "REJECTED";
  onClose: () => void;
}

export default function DecisionDialog({
  request,
  action,
  onClose,
}: Props) {
  const housemistressDecision = useGatepassStore(
    (s) => s.housemotherDecision,
  );

  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const approving = action === "APPROVED";

  const submit = async () => {
    if (!approving && !remarks.trim()) {
      toast.error("Please give a reason for rejecting");
      return;
    }

    try {
      setSubmitting(true);

      await housemistressDecision(request.id, {
        action,
        remarks: remarks.trim() || undefined,
      });

      toast.success(
        approving
          ? `${request.requestNo} approved. The QR pass is now available.`
          : `${request.requestNo} rejected`,
      );

      onClose();
    } catch (error) {
      toast.error(apiError(error, "Could not save your decision"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !submitting && onClose()}>
      <DialogContent className="w-[95vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {approving ? "Approve" : "Reject"} {request.requestNo}
          </DialogTitle>
          <DialogDescription>
            {approving
              ? "Your approval will complete the movement approval process."
              : "The request will be rejected and the person who raised it will be notified."}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="-my-1 py-1">
          <div className="space-y-2">
            <Label htmlFor="remarks">
              {approving ? "Remarks (optional)" : "Reason for rejecting"}
            </Label>
            <Textarea
              id="remarks"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={
                approving
                  ? "Add remarks if required"
                  : "Why is this being rejected?"
              }
            />
          </div>
        </DialogBody>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={submitting}
            variant={approving ? "default" : "destructive"}
            className="gap-2"
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {approving ? "Approve" : "Reject"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}