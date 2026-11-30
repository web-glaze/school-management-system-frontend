import {
  Activity,
  ArrowLeftRight,
  BookOpenText,
  BookUser,
  Briefcase,
  BriefcaseBusiness,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardClock,
  ClipboardList,
  ClipboardMinus,
  Clock,
  DoorOpen,
  GraduationCap,
  Hammer,
  Landmark,
  MapPin,
  NotebookTabs,
  Plus,
  School,
  Scroll,
  ShoppingCart,
  Ticket,
  TriangleAlert,
  User,
  UserCheck,
  Users,
  VectorSquare,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { HR_ADMIN_PERMISSIONS } from "@/lib/hrPermissions";

/* =========================
   TYPES
========================= */

export type Tone = "indigo" | "amber" | "sky" | "emerald" | "slate" | "rose";

/** Any ONE of the listed permissions is enough. */
export interface DashboardAction {
  title: string;
  desc: string;
  href: string;
  icon: LucideIcon;
  permissions: string[];
}

export interface DashboardStat {
  key: string;
  label: string;
  hint: string;
  href: string;
  icon: LucideIcon;
  tone: Tone;
  permissions: string[];
}

export interface DashboardTask {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  permissions: string[];
}

export interface DashboardModule {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: Tone;
  /** The module shows up when the user has at least one of these. */
  access: string[];
  /** One live number shown under the module name, e.g. "12 open tickets". */
  metric?: { key: string; label: string; permissions: string[] };
  actions: DashboardAction[];
  stats: DashboardStat[];
  tasks: DashboardTask[];
  comingSoon?: boolean;
}

/** Pale tinted icon chip, the same look as the stat cards on the Tickets page. */
export const TONE_CLASSES: Record<Tone, { chip: string }> = {
  indigo: { chip: "bg-indigo-50 border-indigo-100 text-indigo-600" },
  amber: { chip: "bg-amber-50 border-amber-100 text-amber-600" },
  sky: { chip: "bg-sky-50 border-sky-100 text-sky-600" },
  emerald: { chip: "bg-emerald-50 border-emerald-100 text-emerald-600" },
  slate: { chip: "bg-slate-100 border-slate-200 text-slate-600" },
  rose: { chip: "bg-rose-50 border-rose-100 text-rose-600" },
};

/** Every logged-in user has this, so the dashboard is never empty. */
export const ACCOUNT_ACTIONS: DashboardAction[] = [{ title: "My Profile", desc: "Your account & password", href: "/my-profile", icon: User, permissions: [] }];

/* =========================
   MODULE REGISTRY
   Add a new module = add one entry here. Nothing else changes.
   Only link to pages that exist in the sidebar.
========================= */

const ACADEMIC_ACTIONS: DashboardAction[] = [
  { title: "Student Attendance", desc: "Mark & review attendance", href: "/academic/student-attendance", icon: ClipboardClock, permissions: ["student-attendance.read"] },
  { title: "Students", desc: "Student records", href: "/academic/students", icon: BookUser, permissions: ["student.read"] },
  { title: "Timetable", desc: "Class timetables", href: "/academic/timetables", icon: CalendarDays, permissions: ["timetable.read"] },
  { title: "Exam Marks", desc: "Enter & view marks", href: "/academic/exam-mark", icon: ClipboardCheck, permissions: ["marks.read"] },
  { title: "Assignments", desc: "Homework & assignments", href: "/academic/assignments", icon: NotebookTabs, permissions: ["assignment.read"] },
  { title: "Exams", desc: "Exam schedule", href: "/academic/exams", icon: ClipboardList, permissions: ["exam.read"] },
  { title: "Teachers", desc: "Teacher records", href: "/academic/teachers", icon: Briefcase, permissions: ["teacher.read"] },
  { title: "Classes", desc: "Manage classes", href: "/academic/classes", icon: School, permissions: ["class.read"] },
  { title: "Sections", desc: "Manage sections", href: "/academic/sections", icon: Landmark, permissions: ["section.read"] },
  { title: "Subjects", desc: "Manage subjects", href: "/academic/subjects", icon: BookOpenText, permissions: ["section.read"] },
  { title: "Academic Sessions", desc: "Session setup", href: "/academic/sessions", icon: CalendarDays, permissions: ["academic-session.read"] },
  { title: "Academic Schedule", desc: "Term schedule", href: "/academic/schedule", icon: CalendarDays, permissions: ["schedule.read"] },
  { title: "Student Enrollment", desc: "Enroll students", href: "/academic/enrollment", icon: BookUser, permissions: ["student-enrollment.read"] },
  { title: "Subject Allocation", desc: "Allocate subjects", href: "/academic/subject-allocation", icon: BookOpenText, permissions: ["subject-allocation.read"] },
  { title: "Student Subject Allocation", desc: "Per-student subjects", href: "/academic/student-subject-allocation", icon: BookOpenText, permissions: ["student-subject-allocation.read"] },
  { title: "Teacher Assignment", desc: "Class teachers", href: "/academic/teacher-assignment", icon: Briefcase, permissions: ["teacher-assignment.read"] },
  { title: "Teacher Transfer", desc: "Transfer history", href: "/academic/teacher-transfer", icon: Briefcase, permissions: ["teacher-transfer.read"] },
  { title: "Report Cards", desc: "View report cards", href: "/academic/report-card", icon: ClipboardCheck, permissions: ["reportcard.read"] },
];

const GATEPASS_ACCESS = ["movement.request", "movement.approve", "movement.finalize", "gate.scan", "gate.dashboard", "gatepass.config"];

export const MODULES: DashboardModule[] = [
  {
    id: "maintenance",
    title: "Maintenance",
    description: "Tickets, assignments & resolution workflow",
    icon: Wrench,
    tone: "amber",
    access: ["ticket.create", "ticket.read", "department.read", "technician.read", "location.read", "report.read"],
    metric: { key: "tickets.open", label: "open tickets", permissions: ["ticket.read"] },
    actions: [
      { title: "Create Ticket", desc: "Raise a new maintenance request", href: "/maintenance/tickets/create", icon: Plus, permissions: ["ticket.create"] },
      { title: "Tickets", desc: "View & manage tickets", href: "/maintenance/tickets", icon: Ticket, permissions: ["ticket.read"] },
      { title: "Reports", desc: "Ticket analytics", href: "/maintenance/reports", icon: ClipboardMinus, permissions: ["report.read"] },
      { title: "Technicians", desc: "Manage technicians", href: "/maintenance/technician", icon: Hammer, permissions: ["technician.read"] },
      { title: "Departments", desc: "Manage departments", href: "/maintenance/departments", icon: VectorSquare, permissions: ["department.read"] },
      { title: "Locations", desc: "Campus locations", href: "/maintenance/location", icon: MapPin, permissions: ["location.read"] },
    ],
    stats: [
      { key: "tickets.open", label: "Open Tickets", hint: "Pending, assigned or in progress", href: "/maintenance/tickets", icon: Clock, tone: "amber", permissions: ["ticket.read"] },
      { key: "tickets.pending", label: "Awaiting Assignment", hint: "Not assigned to anyone yet", href: "/maintenance/tickets", icon: Ticket, tone: "rose", permissions: ["ticket.read"] },
      { key: "tickets.resolved", label: "Resolved", hint: "Resolved or closed", href: "/maintenance/tickets", icon: CheckCircle2, tone: "emerald", permissions: ["ticket.read"] },
      { key: "tickets.total", label: "Total Tickets", hint: "All tickets you can see", href: "/maintenance/tickets", icon: ClipboardList, tone: "indigo", permissions: ["ticket.read"] },
    ],
    tasks: [
      { key: "tasks.tickets.assign", label: "tickets waiting to be assigned", href: "/maintenance/tickets", icon: Ticket, permissions: ["ticket.assign"] },
      { key: "tasks.tickets.resolve", label: "tickets waiting to be resolved", href: "/maintenance/tickets", icon: Activity, permissions: ["ticket.resolve"] },
    ],
  },
  {
    id: "academic",
    title: "Academic",
    description: "Students, attendance, timetable, exams & more",
    icon: GraduationCap,
    tone: "sky",
    access: ACADEMIC_ACTIONS.flatMap((a) => a.permissions),
    metric: { key: "students.total", label: "students", permissions: ["student.read"] },
    actions: ACADEMIC_ACTIONS,
    stats: [
      { key: "students.total", label: "Students", hint: "Active student records", href: "/academic/students", icon: BookUser, tone: "sky", permissions: ["student.read"] },
      { key: "teachers.total", label: "Teachers", hint: "Teacher records", href: "/academic/teachers", icon: Briefcase, tone: "indigo", permissions: ["teacher.read"] },
    ],
    tasks: [],
  },
  {
    id: "gatepass",
    title: "Gate Pass",
    description: "Movement requests, approvals & gate scanning",
    icon: ArrowLeftRight,
    tone: "indigo",
    access: GATEPASS_ACCESS,
    metric: { key: "gate.outNow", label: "students out now", permissions: ["gate.dashboard"] },
    actions: [{ title: "Open Gate Pass", desc: "Requests, approvals, gate scan & records", href: "/gatepass", icon: ArrowLeftRight, permissions: GATEPASS_ACCESS }],
    stats: [
      { key: "gate.outNow", label: "Out Now", hint: "Students currently out", href: "/gatepass", icon: DoorOpen, tone: "sky", permissions: ["gate.dashboard"] },
      { key: "gate.visitorsInside", label: "Visitors Inside", hint: "Visitors on campus", href: "/gatepass", icon: Users, tone: "indigo", permissions: ["gate.dashboard"] },
      { key: "gate.overdue", label: "Overdue", hint: "Not back on time", href: "/gatepass", icon: TriangleAlert, tone: "rose", permissions: ["gate.dashboard"] },
      { key: "gate.todayExits", label: "Exits Today", hint: "Recorded today", href: "/gatepass", icon: ArrowLeftRight, tone: "slate", permissions: ["gate.dashboard"] },
      { key: "movement.mine", label: "My Requests", hint: "Requests you raised", href: "/gatepass", icon: ClipboardList, tone: "indigo", permissions: ["movement.request"] },
    ],
    tasks: [
      { key: "tasks.movement.housemother", label: "movement requests awaiting your approval", href: "/gatepass", icon: UserCheck, permissions: ["movement.approve"] },
      { key: "tasks.movement.final", label: "movement requests awaiting final approval", href: "/gatepass", icon: UserCheck, permissions: ["movement.finalize"] },
    ],
  },
  {
    id: "hr",
    title: "HR & Payroll",
    description: "Employees, attendance, leaves & payroll",
    icon: BriefcaseBusiness,
    tone: "emerald",
    access: [...HR_ADMIN_PERMISSIONS, "hr-self.read"],
    metric: { key: "employees.total", label: "employees", permissions: ["employee.read"] },
    actions: [
      { title: "HR & Payroll", desc: "Employees, leaves & payroll", href: "/hr", icon: BriefcaseBusiness, permissions: [...HR_ADMIN_PERMISSIONS] },
      { title: "My Attendance", desc: "Your attendance & leaves", href: "/hr/my", icon: CalendarCheck2, permissions: ["hr-self.read"] },
    ],
    stats: [{ key: "employees.total", label: "Employees", hint: "Employee records", href: "/hr", icon: Users, tone: "emerald", permissions: ["employee.read"] }],
    tasks: [],
  },
  {
    id: "admin",
    title: "Administration",
    description: "Users, roles & permissions",
    icon: Users,
    tone: "slate",
    access: ["user.read", "role.read"],
    metric: { key: "users.total", label: "users", permissions: ["user.read"] },
    actions: [
      { title: "Users", desc: "User accounts", href: "/user", icon: Users, permissions: ["user.read"] },
      { title: "Roles & Permissions", desc: "Access control", href: "/roles", icon: Scroll, permissions: ["role.read"] },
    ],
    stats: [{ key: "users.total", label: "Users", hint: "User accounts", href: "/user", icon: Users, tone: "slate", permissions: ["user.read"] }],
    tasks: [],
  },
  {
    id: "tuckshop",
    title: "Tuck Shop / POS",
    description: "Inventory, sales records & POS",
    icon: ShoppingCart,
    tone: "rose",
    access: ["product.manage", "pos.operate", "wallet.credit", "inventory.manage", "sales.report"],
    actions: [],
    stats: [],
    tasks: [],
    comingSoon: true,
  },
];
