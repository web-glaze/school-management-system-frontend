"use client";

import { useState, type FormEvent } from "react";
import { Loader2, UploadCloud } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/gatepass/pickers";
import { submitPublicVisitorRequest, type VisitorRecipient } from "@/services/public-visitor.service";

const initial = {
  visitorName: "",
  phone: "",
  email: "",
  organisation: "",
  staffMember: "",
  recipient: "HR" as VisitorRecipient,
  purpose: "",
  visitDate: "",
  visitorCount: 1,
};

const ID_TYPES = ["Aadhaar card", "Driving licence", "Voter ID", "Passport", "PAN card", "Other"];

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function VisitorPassPage() {
  const [form, setForm] = useState(initial);
  const [idProofType, setIdProofType] = useState("");
  const [idProofNumber, setIdProofNumber] = useState("");
  const [idProofFile, setIdProofFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const update = (key: keyof typeof initial, value: string | number) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  function handleFile(file?: File) {
    setError("");

    if (!file) {
      setIdProofFile(null);
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Upload a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("ID proof image must be 10 MB or smaller.");
      return;
    }

    setIdProofFile(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!idProofType || !idProofFile) {
      setError("Please select and upload your ID proof.");
      return;
    }

    setBusy(true);

    try {
      const result = await submitPublicVisitorRequest(
        {
          ...form,
          visitorName: form.visitorName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          organisation: form.organisation.trim() || undefined,
          staffMember: form.staffMember.trim(),
          purpose: form.purpose.trim(),
          idProofType,
          idProofNumber: idProofNumber.trim() || undefined,
        },
        idProofFile
      );

      setSuccess(`${result.message ?? "Visitor request submitted"}. Request number: ${result.requestNo}`);

      setForm(initial);
      setIdProofType("");
      setIdProofNumber("");
      setIdProofFile(null);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Unable to submit your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-muted/40 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <p className="text-sm font-medium text-muted-foreground">ECOLE GLOBALE</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Visitor Pass</h1>
          <p className="mt-1 text-sm text-muted-foreground">Enter your details to request a visit.</p>
        </div>

        <form onSubmit={submit} className="space-y-6 rounded-xl border bg-background p-5 shadow-sm sm:p-6">
          <section className="space-y-4">
            <h2 className="text-sm font-semibold">Visitor details</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input required maxLength={120} value={form.visitorName} onChange={(e) => update("visitorName", e.target.value)} placeholder="Enter full name" />
              </Field>

              <Field label="Mobile number">
                <Input required type="tel" pattern="[+0-9 ()-]{8,20}" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="Enter mobile number" />
              </Field>

              <Field label="Email address">
                <Input required type="email" maxLength={180} value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="Enter email address" />
              </Field>

              <Field label="Organisation">
                <Input maxLength={160} value={form.organisation} onChange={(e) => update("organisation", e.target.value)} placeholder="Optional" />
              </Field>

              <Field label="Number of visitors">
                <Input required type="number" min={1} max={10} value={form.visitorCount} onChange={(e) => update("visitorCount", Number(e.target.value))} />
              </Field>

              <Field label="Visit date">
                <DatePicker value={form.visitDate} onChange={(value) => update("visitDate", value)} minDate={new Date()} placeholder="Select visit date" />
              </Field>
            </div>
          </section>

          <div className="border-t" />

          <section className="space-y-4">
            <h2 className="text-sm font-semibold">Meeting details</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Person you wish to meet">
                <Input required maxLength={120} value={form.staffMember} onChange={(e) => update("staffMember", e.target.value)} placeholder="Enter staff member's name" />
              </Field>

              <Field label="Request to">
                <Select value={form.recipient} onValueChange={(value) => update("recipient", value as VisitorRecipient)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HR">HR</SelectItem>
                    <SelectItem value="ADMISSION_HEAD">Admission Head</SelectItem>
                    <SelectItem value="GATE_MANAGER">Gate Manager</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field label="Purpose of visit">
              <Textarea required maxLength={500} rows={3} value={form.purpose} onChange={(e) => update("purpose", e.target.value)} placeholder="Briefly describe the purpose of your visit" className="resize-none" />
            </Field>
          </section>

          <div className="border-t" />

          <section className="space-y-4">
            <h2 className="text-sm font-semibold">Identity verification</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="ID proof type">
                <Select value={idProofType} onValueChange={setIdProofType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select ID proof" />
                  </SelectTrigger>
                  <SelectContent>
                    {ID_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="ID proof number">
                <Input value={idProofNumber} onChange={(e) => setIdProofNumber(e.target.value)} placeholder="Optional" maxLength={100} />
              </Field>
            </div>

            <Field label="Upload ID proof">
              <label className="flex min-h-20 cursor-pointer items-center gap-3 rounded-lg border border-dashed px-4 py-3 transition-colors hover:bg-muted/50">
                <UploadCloud className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{idProofFile?.name ?? "Choose ID proof image"}</p>
                  <p className="text-xs text-muted-foreground">JPG, PNG or WEBP · Max 10 MB</p>
                </div>
                <Input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
              </label>
            </Field>
          </section>

          {error && (
            <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          {success && (
            <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {success}
            </p>
          )}

          <div className="flex justify-end border-t pt-4">
            <Button type="submit" disabled={busy} className="w-full sm:w-auto">
              {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
              {busy ? "Submitting..." : "Submit visitor request"}
            </Button>
          </div>
        </form>
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
