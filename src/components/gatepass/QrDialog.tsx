"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { gatepassService, type QrResponse } from "@/services/gatepass.service";
import { apiError, formatDateTime } from "./shared";

interface Props {
  requestId: string | null;
  onClose: () => void;
}

export default function QrDialog({ requestId, onClose }: Props) {
  const [qr, setQr] = useState<QrResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!requestId) {
      setQr(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    gatepassService.movement
      .getQr(requestId)
      .then((data) => {
        if (!cancelled) setQr(data);
      })
      .catch((error) => {
        if (cancelled) return;
        toast.error(apiError(error, "Could not load the QR code"));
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

  const formattedCode = qr
    ? `${qr.manualCode.slice(0, 4)}-${qr.manualCode.slice(4)}`
    : "";

  return (
    <Dialog open={!!requestId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[95vw] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Gatepass</DialogTitle>
          <DialogDescription>Show the QR code or tell the short pass code to the guard at the gate.</DialogDescription>
        </DialogHeader>

        {loading || !qr ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="w-full rounded-xl border bg-muted/30 p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Manual pass code</p>
              <p className="mt-2 font-mono text-3xl font-bold tracking-[0.18em] sm:text-4xl">{formattedCode}</p>
              <p className="mt-2 text-xs text-muted-foreground">Tell this code to the guard if you cannot show the QR.</p>
              <button
                type="button"
                className="mt-3 text-sm font-medium text-primary underline underline-offset-4"
                onClick={() =>
                  navigator.clipboard
                    .writeText(qr.manualCode)
                    .then(() => toast.success("Pass code copied"))
                    .catch(() => toast.error("Could not copy pass code"))
                }
              >
                Copy pass code
              </button>
            </div>

            <div className="rounded-xl border bg-white p-4">
              <QRCodeSVG value={qr.qrToken} size={220} level="M" />
            </div>

            <div className="text-center text-sm">
              <p className="font-medium">{qr.requestNo}</p>
              <p className="text-muted-foreground">
                Valid {formatDateTime(qr.validFrom)} to {formatDateTime(qr.validTo)}
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
