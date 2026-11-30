import { ArrowLeftRight, BriefcaseBusiness, GraduationCap, Search, Users, Wrench, type LucideIcon } from "lucide-react";

export const MIN_QUERY = 2;

/**
 * The search bar is only shown to users who hold at least one of these.
 * The backend is the real gatekeeper: it checks the same permissions on every request.
 */
export const SEARCH_PERMISSIONS = ["ticket.read", "student.read", "teacher.read", "employee.read", "movement.request", "movement.approve", "movement.finalize", "user.read"];

export const MODULE_ICONS: Record<string, LucideIcon> = {
  maintenance: Wrench,
  academic: GraduationCap,
  gatepass: ArrowLeftRight,
  hr: BriefcaseBusiness,
  admin: Users,
};

export const moduleIcon = (id: string): LucideIcon => MODULE_ICONS[id] ?? Search;

export const prettyStatus = (status?: string | null) => (status ? status.replace(/_/g, " ") : "");
