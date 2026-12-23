"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { submitPublicVisitorRequest, VisitorRecipient } from "@/services/public-visitor.service";

const initial = { visitorName: "", phone: "", email: "", organisation: "", staffMember: "", recipient: "HR" as VisitorRecipient, purpose: "", visitDate: "", visitorCount: 1 };

export default function VisitorPassPage() {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const update = (key: keyof typeof initial, value: string | number) => setForm(current => ({ ...current, [key]: value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try {
      const result = await submitPublicVisitorRequest(form);
      setSuccess(`${result.message ?? "Visitor request submitted"}. Request number: ${result.requestNo}`);
      setForm(initial);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Unable to submit your request. Please try again.");
    } finally { setBusy(false); }
  }

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 text-center"><p className="text-sm font-semibold uppercase tracking-[.2em] text-slate-500">Ecole Globale</p><h1 className="mt-2 text-3xl font-semibold">Visitor Pass Request</h1><p className="mt-2 text-sm text-slate-600">Submit your details before visiting the school. Your request will be reviewed by the selected department.</p></div>
        <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Visitor name"><input required maxLength={120} value={form.visitorName} onChange={e => update("visitorName", e.target.value)} /></Field>
            <Field label="Mobile number"><input required type="tel" pattern="[+0-9 ()-]{8,20}" value={form.phone} onChange={e => update("phone", e.target.value)} /></Field>
            <Field label="Email address"><input required type="email" maxLength={180} value={form.email} onChange={e => update("email", e.target.value)} /></Field>
            <Field label="Organisation (optional)"><input maxLength={160} value={form.organisation} onChange={e => update("organisation", e.target.value)} /></Field>
            <Field label="Staff member you wish to meet"><input required maxLength={120} value={form.staffMember} onChange={e => update("staffMember", e.target.value)} /></Field>
            <Field label="Request to"><select value={form.recipient} onChange={e => update("recipient", e.target.value)}><option value="HR">HR</option><option value="ADMISSION_HEAD">Admission Head</option><option value="GATE_MANAGER">Gate Manager</option></select></Field>
            <Field label="Visit date"><input required type="date" min={today} value={form.visitDate} onChange={e => update("visitDate", e.target.value)} /></Field>
            <Field label="Number of visitors"><input required type="number" min={1} max={10} value={form.visitorCount} onChange={e => update("visitorCount", Number(e.target.value))} /></Field>
          </div>
          <Field label="Purpose of visit"><textarea required maxLength={500} rows={3} value={form.purpose} onChange={e => update("purpose", e.target.value)} /></Field>
          <p className="text-xs text-slate-500">Visitor hours: Monday–Saturday, 2:00 PM–5:00 PM; Sunday, 10:00 AM–5:00 PM (India time).</p>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-slate-900 px-5 py-3 font-medium text-white disabled:opacity-60">{busy ? "Submitting…" : "Submit visitor request"}</button>
        </form>
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-sm font-medium text-slate-700">{label}<div className="mt-1.5 [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-slate-300 [&_input]:px-3 [&_input]:py-2.5 [&_input]:outline-none [&_input]:focus:border-slate-500 [&_select]:w-full [&_select]:rounded-lg [&_select]:border [&_select]:border-slate-300 [&_select]:bg-white [&_select]:px-3 [&_select]:py-2.5 [&_textarea]:w-full [&_textarea]:rounded-lg [&_textarea]:border [&_textarea]:border-slate-300 [&_textarea]:px-3 [&_textarea]:py-2.5">{children}</div></label>;
}
