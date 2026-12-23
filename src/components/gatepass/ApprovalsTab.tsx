"use client";

import { usePermissions } from "@/hooks/usePermission";
import PendingList from "./PendingList";

export default function ApprovalsTab() {
  const { ready, has } = usePermissions();

  if (!ready || !has("movement.approve")) {
    return null;
  }

  return <PendingList mode="housemistress" />;
}