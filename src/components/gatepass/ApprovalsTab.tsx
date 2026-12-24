"use client";

import { useState } from "react";
import { usePermissions } from "@/hooks/usePermission";
import PendingList from "./PendingList";
import { PillTabs } from "./shared";

export default function ApprovalsTab() {
  const { ready, has } = usePermissions();
  const [view, setView] = useState("");

  if (!ready) return null;

  const views: { value: string; label: string }[] = [];

  if (has("movement.approve")) {
    views.push({
      value: "housemistress",
      label: "Housemistress",
    });
  }

  if (has("visitor.approve")) {
    views.push({
      value: "visitors",
      label: "Visitor Requests",
    });
  }

  if (views.length === 0) return null;

  const active = views.some((item) => item.value === view) ? view : views[0].value;

  return (
    <div className="space-y-4">
      {views.length > 1 && <PillTabs size="sub" tabs={views} value={active} onChange={setView} />}

      {active === "housemistress" && <PendingList mode="housemistress" />}

      {active === "visitors" && <PendingList mode="publicVisitor" />}
    </div>
  );
}
