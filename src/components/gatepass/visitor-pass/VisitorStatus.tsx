"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getVisitorStatus, type VisitorStatusResult } from "@/services/visitor-status.service";

const STATUS: Record<string, { title: string; text: string; tone: string }> = {
  PENDING_HOUSEMISTRESS: { title: "Waiting for approval", text: "Check back here later.", tone: "bg-amber-50 text-amber-800" },
  APPROVED: { title: "Approved", text: "Show this QR code at the gate.", tone: "bg-emerald-50 text-emerald-800" },
  INSIDE: { title: "You are checked in", text: "Show this QR code again when you leave.", tone: "bg-violet-50 text-violet-800" },
  COMPLETED: { title: "Visit completed", text: "Thank you for visiting.", tone: "bg-muted text-foreground" },
  REJECTED: { title: "Not approved", text: "This request was rejected.", tone: "bg-red-50 text-red-800" },
  CANCELLED: { title: "Cancelled", text: "This pass can no longer be used.", tone: "bg-muted text-foreground" },
  EXPIRED: { title: "Expired", text: "The visit time has passed. Please raise a new request.", tone: "bg-muted text-foreground" },
};

const day = (value: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));

export default function VisitorStatus({ initialTicket, initialPhone }: { initialTicket: string; initialPhone: string }) {
  const [phone, setPhone] = useState(initialPhone);
  const [ticket, setTicket] = useState(initialTicket);
  const [data, setData] = useState<VisitorStatusResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setData(null);

    try {
      setData(await getVisitorStatus(phone.trim(), ticket.trim()));
    } catch (err: any) {
      setError(
        err?.response?.status === 429
          ? "Too many attempts. Wait a minute and try again."
          : err?.response?.status === 404
            ? "No pass matches that mobile number and ticket number."
            : "Could not check the status. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  const meta = data ? STATUS[data.status] : null;

  return (
    <div className="mx-auto max-w-md space-y-4">
      <form onSubmit={submit} className="space-y-4 rounded-[28px] bg-white p-6">
        <h2 className="text-xl font-bold">Check pass status</h2>
        <div className="space-y-1.5">
          <Label htmlFor="v-phone">Mobile number</Label>
          <Input id="v-phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="The number on your request" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="v-ticket">Ticket number</Label>
          <Input id="v-ticket" required value={ticket} onChange={(e) => setTicket(e.target.value.toUpperCase())} placeholder="MR-2026-00001" />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
          Check status
        </Button>
      </form>

      {data && meta && (
        <div className="overflow-hidden rounded-[28px] bg-white">
          <div className={`p-5 text-center ${meta.tone}`}>
            <p className="text-2xl font-bold">{meta.title}</p>
            <p className="text-sm">{meta.text}</p>
          </div>

          {data.qrToken && (
            <div className="flex flex-col items-center gap-3 border-b-2 border-dashed p-6">
              <QRCodeSVG value={data.qrToken} size={210} level="M" />
              {data.manualCode && (
                <p className="text-sm">
                  Pass code <span className="font-mono text-lg font-bold tracking-widest">{data.manualCode}</span>
                </p>
              )}
            </div>
          )}

          <dl className="space-y-3 p-6 text-sm">
            {[
              ["Ticket number", data.requestNo],
              ["Visitor", data.visitorName],
              ["Meeting", data.staffMember],
              ["Visit date", day(data.visitFrom)],
              ["Visitors", String(data.visitorCount)],
              ["Purpose", data.purpose],
              ...(data.rejectionReason ? [["Reason for rejection", data.rejectionReason]] : []),
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 text-right font-medium break-words">{value || "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
