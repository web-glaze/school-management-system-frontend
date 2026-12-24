"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, ChevronRight, FilePlus2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import VisitorPassForm from "../../components/gatepass/visitor-pass/VisitorPassForm";
import VisitorStatus from "../../components/gatepass/visitor-pass/VisitorStatus";

type View = "home" | "raise" | "done" | "status";

export default function VisitorPassPage() {
  const [view, setView] = useState<View>("home");
  const [ticket, setTicket] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  // The email links here with ?ticket=...
  useEffect(() => {
    const fromMail = new URLSearchParams(window.location.search).get("ticket");
    if (fromMail) {
      setTicket(fromMail);
      setView("status");
    }
  }, []);

  const go = (next: View) => {
    setView(next);
    window.scrollTo({ top: 0 });
  };

  const options = [
    { view: "raise" as const, icon: FilePlus2, title: "Request a visitor pass", text: "Tell us who you are meeting and when." },
    { view: "status" as const, icon: Search, title: "Check pass status", text: "Use your mobile number and ticket number." },
  ];

  return (
    <main className="min-h-screen bg-[#e8f8fe] px-4 py-8 sm:py-12">
      <div className={view === "home" ? "mx-auto flex min-h-[80vh] max-w-xl flex-col justify-center" : "mx-auto max-w-3xl"}>
        {view === "home" ? (
          <div className="rounded-[28px] bg-white p-6 text-center shadow-xl shadow-sky-900/10 sm:p-10">
            <img src="/Ecole2.png" alt="Ecole Globale" className="mx-auto h-20 object-contain" />
            <h1 className="mt-6 text-3xl font-bold tracking-tight text-balance">Visiting Ecole Globale?</h1>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
              Request your visitor pass before you arrive. Once it is approved, show the QR code at the gate with the ID you uploaded.
            </p>

            <div className="mt-8 space-y-3 text-left">
              {options.map(({ view: next, icon: Icon, title, text }) => (
                <button key={next} type="button" onClick={() => go(next)} className="flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors hover:border-primary hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-sm text-muted-foreground">{text}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <Button variant="ghost" className="mb-4 gap-2" onClick={() => go("home")}>
              <ArrowLeft className="size-4" /> Back
            </Button>

            {view === "raise" && (
              <VisitorPassForm
                onSubmitted={(no, mail, mobile) => {
                  setTicket(no);
                  setEmail(mail);
                  setPhone(mobile);
                  go("done");
                }}
              />
            )}

            {view === "done" && (
              <div className="mx-auto max-w-md rounded-[28px] bg-white p-8 text-center">
                <CheckCircle2 className="mx-auto size-12 text-emerald-600" />
                <h2 className="mt-4 text-2xl font-bold">Request sent</h2>
                <p className="mt-2 text-muted-foreground">Keep this ticket number. We are also emailing it to {email}.</p>
                <p className="mt-5 rounded-xl border border-dashed py-4 text-2xl font-bold tracking-wider select-all">{ticket}</p>
                <Button className="mt-6 w-full" onClick={() => go("status")}>Check pass status</Button>
              </div>
            )}

            {view === "status" && <VisitorStatus initialTicket={ticket} initialPhone={phone} />}
          </>
        )}
      </div>
    </main>
  );
}
