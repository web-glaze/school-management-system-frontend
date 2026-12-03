"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { isCancel } from "axios";
import { ChevronLeft, ChevronRight, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/hooks/usePermission";
import { searchService, type SearchModuleSummary, type SearchSummary } from "@/services/search.service";
import { MIN_QUERY, moduleIcon } from "@/lib/searchMeta";

type Status = "idle" | "loading" | "done" | "error";

export default function GlobalSearch() {
  const router = useRouter();
  const { ready, has } = usePermissions();

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [summary, setSummary] = useState<SearchSummary | null>(null);
  const [active, setActive] = useState(0);
  const [retry, setRetry] = useState(0);
  // Module whose sections are shown in the side pop-up (only when it has more than one section).
  const [panelId, setPanelId] = useState<string | null>(null);

  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Every request gets a number; a slow, older answer is thrown away.
  const seqRef = useRef(0);

  const trimmed = query.trim();

  // Debounced search.
  useEffect(() => {
    const seq = ++seqRef.current;

    if (trimmed.length < MIN_QUERY) {
      setStatus("idle");
      setSummary(null);
      return;
    }

    setStatus("loading");

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const result = await searchService.summary(trimmed, controller.signal);

        if (seq !== seqRef.current) return;

        setSummary(result);
        setActive(0);
        setPanelId(null);
        setStatus("done");
      } catch (error) {
        if (isCancel(error) || seq !== seqRef.current) return;

        setStatus("error");
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, retry]);

  // Close when clicking outside.
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);

    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Ctrl/Cmd + K focuses the bar.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!ready || !has("search.use")) return null;

  const modules = summary?.modules ?? [];

  const openSection = (href: string) => {
    setOpen(false);
    setPanelId(null);
    inputRef.current?.blur();
    const go = () => router.push(`${href}?q=${encodeURIComponent(trimmed)}`);

    if (window.dispatchEvent(new CustomEvent<() => void>("leave-request", { cancelable: true, detail: go }))) go();
  };

  // One section with results: open its page directly. Several: show them in the side pop-up.
  const openModule = (m: SearchModuleSummary) => {
    if (m.sections.length === 1) openSection(m.sections[0].href);
    else setPanelId(m.id);
  };

  const panelModule = modules.find((m) => m.id === panelId) ?? null;

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }

    if (status !== "done" || modules.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (i + 1) % modules.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i - 1 + modules.length) % modules.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      openModule(modules[active] ?? modules[0]);
    }
  };

  return (
    <div ref={boxRef} className="relative w-44 sm:w-72 lg:w-96">
      <div className="flex items-center gap-2 rounded-full border bg-card px-3 py-2 focus-within:border-foreground/30">
        <Search className="size-4 shrink-0 text-muted-foreground" />

        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          maxLength={64}
          placeholder="Search..."
          autoComplete="off"
          aria-label="Search"
          role="combobox"
          aria-expanded={open}
          aria-controls="global-search-results"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />

        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        ) : (
          <kbd className="hidden rounded border px-1.5 text-[10px] font-semibold text-muted-foreground lg:block">Ctrl K</kbd>
        )}
      </div>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(26rem,90vw)] overflow-hidden rounded-xl border bg-card shadow-lg">
          {status === "idle" && <p className="px-4 py-5 text-sm text-muted-foreground">Type at least {MIN_QUERY} characters to search the modules you have access to.</p>}

          {status === "loading" && (
            <div className="flex items-center gap-2 px-4 py-5 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Searching...
            </div>
          )}

          {status === "error" && (
            <div className="flex items-center justify-between gap-3 px-4 py-5 text-sm">
              <span className="text-muted-foreground">Search failed. Please try again.</span>
              <button type="button" onClick={() => setRetry((n) => n + 1)} className="font-bold text-foreground hover:underline">
                Retry
              </button>
            </div>
          )}

          {status === "done" && modules.length === 0 && <p className="px-4 py-5 text-sm text-muted-foreground">No results found in the modules you can access.</p>}

          {status === "done" && modules.length > 0 && (
            <div className="p-2">
              <p className="px-2 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Modules with results</p>

              {modules.map((m, index) => {
                const Icon = moduleIcon(m.id);

                return (
                  <button
                    key={m.id}
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => openModule(m)}
                    className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors", index === active ? "bg-muted" : "hover:bg-muted/60")}
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card text-foreground">
                      <Icon className="size-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-foreground">
                        {m.label}{" "}
                        <span className="font-medium text-muted-foreground">
                          · {m.total} {m.total === 1 ? "result" : "results"}
                        </span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{m.preview.map((p) => p.title).join(", ")}</p>
                    </div>

                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                );
              })}

              {summary?.partial && <p className="px-2 pt-2 text-xs text-muted-foreground">Some results could not be loaded.</p>}
            </div>
          )}
        </div>
      )}

      {open && status === "done" && panelModule && (
        <div className="absolute right-0 top-full z-60 mt-2 w-[min(26rem,90vw)] overflow-hidden rounded-xl border bg-card shadow-lg lg:right-106">
          <div className="p-2">
            <div className="flex items-center gap-1 px-2 pb-1 pt-1">
              <button type="button" aria-label="Back" onClick={() => setPanelId(null)} className="text-muted-foreground hover:text-foreground lg:hidden">
                <ChevronLeft className="size-4" />
              </button>
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{panelModule.label} · choose where to open</p>
            </div>

            {panelModule.sections.map((s) => (
              <button key={s.id} type="button" onClick={() => openSection(s.href)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-muted">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-foreground">
                    {s.label}{" "}
                    <span className="font-medium text-muted-foreground">
                      · {s.total} {s.total === 1 ? "result" : "results"}
                    </span>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{s.preview.map((p) => p.title).join(", ")}</p>
                </div>

                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
