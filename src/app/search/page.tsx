"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { isCancel } from "axios";
import { Inbox, Loader2 } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Panel } from "@/components/dashboard/DashboardWidgets";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MIN_QUERY, moduleIcon, prettyStatus } from "@/lib/searchMeta";
import { searchService, type SearchModuleSummary, type SearchSectionPage, type SearchSectionSummary, type SearchSummary } from "@/services/search.service";

const PAGE_SIZE = 20;

/* =========================
   ONE SECTION (e.g. Students) WITH PAGING
========================= */

function SectionPanel({ moduleId, section, q }: { moduleId: string; section: SearchSectionSummary; q: string }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<SearchSectionPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const seqRef = useRef(0);

  useEffect(() => {
    const seq = ++seqRef.current;
    const controller = new AbortController();

    setLoading(true);
    setFailed(false);

    searchService
      .section(moduleId, section.id, q, page, PAGE_SIZE, controller.signal)
      .then((result) => {
        if (seq !== seqRef.current) return;
        setData(result);
        setLoading(false);
      })
      .catch((error) => {
        if (isCancel(error) || seq !== seqRef.current) return;
        setFailed(true);
        setLoading(false);
      });

    return () => controller.abort();
  }, [moduleId, section.id, q, page, retry]);

  const total = data?.total ?? section.total;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <Panel title={section.label} desc={`${total} ${total === 1 ? "result" : "results"}`}>
      {loading && !data ? (
        <div className="flex justify-center py-8">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
      ) : failed ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border px-4 py-4 text-sm">
          <span className="text-muted-foreground">These results could not be loaded.</span>
          <button type="button" onClick={() => setRetry((n) => n + 1)} className="font-bold hover:underline">
            Retry
          </button>
        </div>
      ) : data && data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 py-8 text-sm text-muted-foreground">
          <Inbox className="size-6 opacity-40" />
          No results
        </div>
      ) : (
        <div className={cn("-my-3 divide-y", loading && "opacity-60")}>
          {data?.items.map((hit) => (
            <Link key={hit.id} href={hit.href} className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-3 transition-colors hover:bg-muted/40">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{hit.title}</p>
                {hit.subtitle && <p className="mt-0.5 truncate text-xs text-muted-foreground">{hit.subtitle}</p>}
              </div>

              {hit.badge && (
                <Badge variant="outline" className="shrink-0 rounded-full bg-muted px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide text-foreground">
                  {prettyStatus(hit.badge)}
                </Badge>
              )}
            </Link>
          ))}
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className="mt-5 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {page} of {totalPages}
          </span>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}

/* =========================
   PAGE
========================= */

function SearchResults() {
  const params = useSearchParams();
  const router = useRouter();

  const q = (params.get("q") ?? "").trim();
  const requested = params.get("module");

  const [summary, setSummary] = useState<SearchSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const seqRef = useRef(0);

  useEffect(() => {
    const seq = ++seqRef.current;

    if (q.length < MIN_QUERY) {
      setSummary(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    setLoading(true);
    setFailed(false);

    searchService
      .summary(q, controller.signal)
      .then((result) => {
        if (seq !== seqRef.current) return;
        setSummary(result);
        setLoading(false);
      })
      .catch((error) => {
        if (isCancel(error) || seq !== seqRef.current) return;
        setFailed(true);
        setLoading(false);
      });

    return () => controller.abort();
  }, [q, retry]);

  const modules: SearchModuleSummary[] = summary?.modules ?? [];

  // Only modules the server returned can ever be shown. An unknown or blocked module in the link falls back to the first allowed one.
  const current = modules.find((m) => m.id === requested) ?? modules[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Search results</h1>
        <p className="mt-1 text-muted-foreground">{q.length >= MIN_QUERY ? `Showing results for “${q}” in the modules you have access to` : `Type at least ${MIN_QUERY} characters in the search bar`}</p>
      </div>

      {q.length >= MIN_QUERY && loading && !summary && (
        <div className="flex justify-center py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {failed && (
        <div className="flex items-center justify-between gap-3 rounded-xl border bg-card px-5 py-4 text-sm">
          <span className="text-muted-foreground">Search failed. Please try again.</span>
          <button type="button" onClick={() => setRetry((n) => n + 1)} className="font-bold hover:underline">
            Retry
          </button>
        </div>
      )}

      {summary && modules.length === 0 && !failed && (
        <div className="flex flex-col items-center gap-2 rounded-xl border bg-card py-16 text-center text-muted-foreground">
          <Inbox className="size-8 opacity-40" />
          <p className="text-base font-semibold text-foreground">No results found</p>
          <p className="text-sm">Nothing matched “{q}” in the modules you can access.</p>
        </div>
      )}

      {summary?.partial && <p className="text-sm text-muted-foreground">Some results could not be loaded, so this list may be incomplete.</p>}

      {current && (
        <>
          <div className="inline-flex max-w-full flex-wrap gap-1 rounded-full border bg-card p-1">
            {modules.map((m) => {
              const Icon = moduleIcon(m.id);
              const isActive = m.id === current.id;

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => router.replace(`/search?q=${encodeURIComponent(q)}&module=${m.id}`)}
                  className={cn("flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors", isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
                >
                  <Icon className="size-4" />
                  {m.label}
                  <span className={cn("rounded-full px-2 text-xs font-bold", isActive ? "bg-white/20" : "bg-muted")}>{m.total}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-6">
            {current.sections.map((section) => (
              <SectionPanel key={`${current.id}|${section.id}|${q}`} moduleId={current.id} section={section} q={q} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={null}>
        <SearchResults />
      </Suspense>
    </DashboardLayout>
  );
}
