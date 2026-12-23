"use client";

import { usePermissions } from "@/hooks/usePermission";
import PendingList from "./PendingList";

export default function ApprovalsTab() {
  const { ready, has } = usePermissions();

  if (!ready) return null;

  return (
    <div className="space-y-8">
      {has("movement.approve") && <PendingList mode="housemistress" />}
      {has("visitor.approve") && <PendingList mode="publicVisitor" />}
    </div>
  );
}