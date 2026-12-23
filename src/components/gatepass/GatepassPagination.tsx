"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface PageSizeProps {
  pageSize: number;
  onPageSizeChange: (size: number) => void;
}

interface PaginationProps extends PageSizeProps {
  page: number;
  total: number;
  itemLabel: string;
  onPageChange: (page: number) => void;
}

export function GatepassPageSizeSelect({ pageSize, onPageSizeChange }: PageSizeProps) {
  return (
    <Select value={String(pageSize)} onValueChange={(value) => onPageSizeChange(Number(value))}>
      <SelectTrigger className="w-27.5">
        <SelectValue />
      </SelectTrigger>

      <SelectContent>
        <SelectItem value="5">5 rows</SelectItem>
        <SelectItem value="10">10 rows</SelectItem>
        <SelectItem value="25">25 rows</SelectItem>
        <SelectItem value="50">50 rows</SelectItem>
      </SelectContent>
    </Select>
  );
}

export default function GatepassPagination({ page, pageSize, total, itemLabel, onPageChange, onPageSizeChange }: PaginationProps) {
  if (total === 0) return null;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(page, 1), totalPages);

  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, total);

  const pageItems: (number | "left-ellipsis" | "right-ellipsis")[] = [];

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) {
      pageItems.push(i);
    }
  } else {
    pageItems.push(1);

    const firstVisible = Math.max(2, safePage - 1);
    const lastVisible = Math.min(totalPages - 1, safePage + 1);

    if (firstVisible > 2) {
      pageItems.push("left-ellipsis");
    }

    for (let i = firstVisible; i <= lastVisible; i++) {
      pageItems.push(i);
    }

    if (lastVisible < totalPages - 1) {
      pageItems.push("right-ellipsis");
    }

    pageItems.push(totalPages);
  }

  return (
    <div className="flex flex-col items-center justify-between gap-4 rounded-lg border border-border/60 bg-card p-5 sm:flex-row">
      <div className="text-sm font-medium text-muted-foreground">
        Showing <span className="font-semibold text-foreground">{start}</span> to <span className="font-semibold text-foreground">{end}</span> of <span className="font-semibold text-foreground">{total}</span> {itemLabel}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <GatepassPageSizeSelect pageSize={pageSize} onPageSizeChange={onPageSizeChange} />

        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" onClick={() => onPageChange(1)} disabled={safePage === 1} className="size-8" aria-label="First page">
            <ChevronsLeft className="size-4" />
          </Button>

          <Button variant="outline" size="icon" onClick={() => onPageChange(safePage - 1)} disabled={safePage === 1} className="size-8" aria-label="Previous page">
            <ChevronLeft className="size-4" />
          </Button>

          <div className="flex items-center gap-1 px-1">
            {pageItems.map((item, index) =>
              typeof item === "number" ? (
                <Button
                  key={item}
                  variant={safePage === item ? "default" : "outline"}
                  onClick={() => onPageChange(item)}
                  className={cn("size-8 text-xs font-bold", safePage === item && "bg-sky-600 text-white hover:bg-sky-700")}
                >
                  {item}
                </Button>
              ) : (
                <span key={`${item}-${index}`} className="select-none px-1 text-xs text-muted-foreground/60">
                  ..
                </span>
              )
            )}
          </div>

          <Button variant="outline" size="icon" onClick={() => onPageChange(safePage + 1)} disabled={safePage === totalPages} className="size-8" aria-label="Next page">
            <ChevronRight className="size-4" />
          </Button>

          <Button variant="outline" size="icon" onClick={() => onPageChange(totalPages)} disabled={safePage === totalPages} className="size-8" aria-label="Last page">
            <ChevronsRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
