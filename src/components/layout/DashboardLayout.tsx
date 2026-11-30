"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "../ui/breadcrumb";
import { NavUser } from "../nav-user";
import GlobalSearch from "../search/GlobalSearch";

interface User {
  name?: string;
  email: string;
  role: string;
}

function getBreadcrumb(pathname: string): { parent: string | null; parentHref: string; current: string } {
  if (pathname === "/dashboard") return { parent: null, parentHref: "/dashboard", current: "Dashboard" };
  if (pathname === "/search") return { parent: "Dashboard", parentHref: "/dashboard", current: "Search" };
  if (pathname === "/maintenance") return { parent: "Dashboard", parentHref: "/dashboard", current: "Maintenance" };
  if (pathname === "/maintenance/tickets") return { parent: "Maintenance", parentHref: "/maintenance", current: "Tickets" };
  if (pathname === "/maintenance/tickets/create") return { parent: "Tickets", parentHref: "/maintenance/tickets", current: "Create Ticket" };
  if (pathname.startsWith("/maintenance/tickets/")) return { parent: "Tickets", parentHref: "/maintenance/tickets", current: "Ticket Detail" };
  if (pathname === "/maintenance/generator") return { parent: "Maintenance", parentHref: "/maintenance", current: "Generator Management" };
  if (pathname === "/maintenance/departments") return { parent: "Maintenance", parentHref: "/maintenance", current: "Departments" };
  if (pathname === "/maintenance/technician") return { parent: "Maintenance", parentHref: "/maintenance", current: "Technicians" };
  if (pathname === "/maintenance/location") return { parent: "Maintenance", parentHref: "/maintenance", current: "Locations" };
  if (pathname === "/maintenance/reports") return { parent: "Maintenance", parentHref: "/maintenance", current: "Reports" };
  if (pathname === "/academic") return { parent: "Dashboard", parentHref: "/dashboard", current: "Academic" };
  if (pathname === "/academic/sessions") return { parent: "Academic", parentHref: "/academic", current: "Sessions" };
  if (pathname === "/academic/schedule") return { parent: "Academic", parentHref: "/academic", current: "Schedule" };
  if (pathname === "/academic/classes") return { parent: "Academic", parentHref: "/academic", current: "Classes" };
  if (pathname === "/academic/sections") return { parent: "Academic", parentHref: "/academic", current: "Sections" };
  if (pathname === "/academic/subjects") return { parent: "Academic", parentHref: "/academic", current: "Subjects" };
  if (pathname === "/academic/teachers") return { parent: "Academic", parentHref: "/academic", current: "Teachers" };
  if (pathname === "/academic/teacher-transfer") return { parent: "Academic", parentHref: "/academic", current: "Teacher Transfer" };
  if (pathname === "/academic/students") return { parent: "Academic", parentHref: "/academic", current: "Students" };
  if (pathname === "/academic/enrollment") return { parent: "Academic", parentHref: "/academic", current: "Student Enrollment" };
  if (pathname === "/academic/subject-allocation") return { parent: "Academic", parentHref: "/academic", current: "Subject Allocation" };
  if (pathname === "/academic/student-subject-allocation") return { parent: "Academic", parentHref: "/academic", current: "Student Subject Allocation" };
  if (pathname === "/academic/assignments") return { parent: "Academic", parentHref: "/academic", current: "Assignments" };
  if (pathname === "/academic/exams") return { parent: "Academic", parentHref: "/academic", current: "Exams" };
  if (pathname === "/academic/exam-mark") return { parent: "Academic", parentHref: "/academic", current: "Exam Marks" };
  if (pathname === "/academic/report-card") return { parent: "Academic", parentHref: "/academic", current: "Report Card" };
  if (pathname === "/academic/teacher-assignment") return { parent: "Academic", parentHref: "/academic", current: "Teacher Assignment" };
  if (pathname === "/academic/timetables") return { parent: "Academic", parentHref: "/academic", current: "Timetables" };
  if (pathname === "/academic/student-attendance") return { parent: "Academic", parentHref: "/academic", current: "Student Attendance" };
  if (pathname === "/hr") return { parent: "Dashboard", parentHref: "/dashboard", current: "HR" };
  if (pathname === "/hr/my") return { parent: "HR", parentHref: "/dashboard", current: "My Attendance" };
  if (pathname === "/my-profile") return { parent: "Settings", parentHref: "/settings", current: "My Profile" };
  if (pathname === "/user") return { parent: "Settings", parentHref: "/settings", current: "Users" };
  if (pathname === "/roles") return { parent: "Settings", parentHref: "/settings", current: "Roles & Permissions" };
  if (pathname === "/gatepass") return { parent: "Dashboard", parentHref: "/dashboard", current: "Gatepass" };
  if (pathname === "/gatepass/configuration") return { parent: "Gatepass", parentHref: "/gatepass", current: "Configuration" };
  if (pathname === "/gatepass/configuration/request-types") return { parent: "Configuration", parentHref: "/gatepass/configuration", current: "Request Types" };
  if (pathname === "/gatepass/configuration/gates") return { parent: "Configuration", parentHref: "/gatepass/configuration", current: "Gates" };
  if (pathname === "/gatepass/configuration/devices") return { parent: "Configuration", parentHref: "/gatepass/configuration", current: "Devices" };
  if (pathname === "/gatepass/configuration/visiting-slots") return { parent: "Configuration", parentHref: "/gatepass/configuration", current: "Visiting Slots" };
  if (pathname === "/gatepass/configuration/blacklist") return { parent: "Configuration", parentHref: "/gatepass/configuration", current: "Blacklist" };
  if (pathname === "/gatepass/movement") return { parent: "Gatepass", parentHref: "/gatepass", current: "Movement" };
  if (pathname === "/gatepass/movement/requests") return { parent: "Movement", parentHref: "/gatepass/movement", current: "Movement Requests" };
  if (pathname === "/gatepass/movement/approvals") return { parent: "Movement", parentHref: "/gatepass/movement", current: "Approvals" };
  if (pathname === "/gatepass/movement/passes") return { parent: "Movement", parentHref: "/gatepass/movement", current: "Gate Passes" };
  if (pathname === "/gatepass/visitor") return { parent: "Gatepass", parentHref: "/gatepass", current: "Visitors" };
  if (pathname === "/gatepass") return { parent: "Gatepass", parentHref: "/gatepass", current: "Gate Scan" };
  if (pathname === "/gatepass/pickup") return { parent: "Gatepass", parentHref: "/gatepass", current: "Pickup" };
  return { parent: null, parentHref: "/dashboard", current: "Dashboard" };
}

const ROLE_COLORS: Record<string, string> = {
  superadmin: "bg-purple-500",
  admin: "bg-sky-500",
  manager: "bg-amber-500",
  user: "bg-emerald-500",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (!storedUser || !token) {
      window.location.href = "/login";
      return;
    }

    queueMicrotask(() => {
      setUser(JSON.parse(storedUser));
    });
  }, []);

  if (!user) return null;

  const { parent, parentHref, current } = getBreadcrumb(pathname);
  const role = (user.role || "user").toLowerCase();
  const roleColor = ROLE_COLORS[role] ?? "bg-gray-400";

  const data = {
    user: {
      name: user.name || "",
      email: user.email || "",
      avatar: "",
    },
  };

  return (
    <SidebarProvider>
      <AppSidebar role={user.role} />

      <SidebarInset>
        <header className="flex h-20 items-center justify-between gap-2 border-b px-4 sticky top-0 z-40 bg-white">
          <div className="flex-1 flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Breadcrumb>
              <BreadcrumbList>
                {parent && (
                  <>
                    <BreadcrumbItem className="hidden md:block">
                      <BreadcrumbLink href={parentHref}>{parent}</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator className="hidden md:block" />
                  </>
                )}
                <BreadcrumbItem>
                  <BreadcrumbPage>{current}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-3">
            <GlobalSearch />
            <div className="w-14 shrink-0">
              <NavUser user={data.user} />
            </div>
          </div>
        </header>

        <main className="flex flex-1 flex-col gap-4 p-6 bg-gray-100">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
