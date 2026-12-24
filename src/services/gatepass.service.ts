import type { AxiosResponse } from "axios";
import apiClient from "./api";

/* =========================
   HELPERS
========================= */

/** The API wraps responses as { data }, so this returns the inner payload. */
const unwrap = <T>(request: Promise<AxiosResponse>) => request.then((res) => (res.data?.data ?? res.data) as T);

/* =========================
   TYPES
========================= */

export type MovementType = "OUTPASS" | "EVENT_TRIP" | "VISITOR";

export type MovementStatus = "PENDING_HOUSEMISTRESS" | "APPROVED" | "REJECTED" | "CANCELLED" | "OUT" | "RETURNED" | "OVERDUE" | "EXPIRED" | "INSIDE" | "COMPLETED";

export interface Option {
  id: string;
  name: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ListParams {
  page?: number;
  limit?: number;
  q?: string;
  sessionId?: string;
}

/** What the raise-request screen shows after the admission number is entered. */
export interface StudentCard {
  id: string;
  admissionNo: string;
  name: string;
  photoUrl: string | null;
  className: string | null;
  sectionName: string | null;
  hostelName: string | null;
  roomNo: string | null;
  housemotherName: string | null;
}

export interface StudentLookupParams {
  admissionNo: string;
}

export interface PickupPersonPayload {
  name: string;
  relation: string;
  phone?: string;
  idProofType: string;
  idProofNumber?: string;
  idProofUrl: string;
}

export interface CreateMovementRequestPayload {
  type: MovementType;
  studentIds: string[];
  requestedFrom?: string;
  requestedTo?: string;
  visitDate?: string;
  purpose?: string;
  destination?: string;
  accompanyingPerson?: string;
  hostName?: string;
  pickupPersons?: PickupPersonPayload[];
}

export interface DecisionPayload {
  action: "APPROVED" | "REJECTED";
  remarks?: string;
}

export interface CreateExtensionRequestPayload {
  requestedTo: string;
  reason?: string;
}

export interface CreateDropOffRequestPayload {
  plannedDropOffAt?: string;
  reason?: string;
}

export interface RequestStudent {
  id: string;
  studentId: string;
  student: {
    id: string;
    admissionNo: string;
    firstName: string;
    lastName: string;
    photoUrl?: string | null;
    hostel?: {
      id: string;
      name: string;
      warden?: { firstName: string; lastName: string } | null;
    } | null;
    room?: { roomNo: string } | null;
    enrollments?: {
      class: { name: string };
      section: { name: string };
    }[];
  };
}

export interface PickupPerson {
  id: string;
  name: string;
  relation: string;
  phone?: string | null;
  idProofType: string;
  idProofNumber?: string | null;
  idProofUrl: string;
}

export interface RequestApproval {
  id: string;
  stage: "HOUSEMISTRESS" | "PCH";
  action: "PENDING" | "APPROVED" | "REJECTED";
  remarks?: string | null;
  actedAt?: string | null;
  assignedApprover?: { id: string; name: string | null } | null;
  housemotherUser?: { id: string; name: string | null } | null;
  approver?: { id: string; name: string | null } | null;
}

export type MovementRequestKind = "STANDARD" | "EXTENSION" | "DROP_OFF";

export interface MovementRequest {
  id: string;
  requestNo: string;
  type: MovementType;
  status: MovementStatus;
  requestedFrom: string;
  requestedTo: string;
  purpose?: string | null;
  destination?: string | null;
  accompanyingPerson?: string | null;
  hostName?: string | null;
  visitorEmail?: string | null;
  visitorOrganisation?: string | null;
  visitorCount?: number | null;
  visitorRecipient?: string | null;
  kind: MovementRequestKind;
  parentRequestId?: string | null;
  parentRequest?: {
    id: string;
    requestNo: string;
    kind: MovementRequestKind;
    status: MovementStatus;
    requestedTo: string;
    originalRequestedTo?: string | null;
    graceExpiresAt?: string | null;
  } | null;
  originalRequestedTo?: string | null;
  graceExpiresAt?: string | null;
  plannedDropOffAt?: string | null;
  followUpRequests?: {
    id: string;
    requestNo: string;
    kind: MovementRequestKind;
    status: MovementStatus;
    requestedTo: string;
    plannedDropOffAt?: string | null;
    createdAt: string;
  }[];
  approvedAt?: string | null;
  closeNote?: string | null;
  actualExitAt?: string | null;
  actualReturnAt?: string | null;
  createdAt: string;
  raisedBy?: { id: string; name: string | null } | null;
  raisedByName?: string | null;
  students: RequestStudent[];
  pickupPersons?: PickupPerson[];
  approvals?: RequestApproval[];
  pass?: {
    id: string;
    status: string;
    validFrom?: string;
    validTo?: string;
  } | null;
}

export interface QrResponse {
  requestId: string;
  requestNo: string;
  passId: string;
  qrToken: string;
  validFrom: string;
  validTo: string;
  status: string;
  manualCode: string;
}

export interface DecisionResult {
  requestId: string;
  status: MovementStatus;
}

/* gate */

export interface Gate {
  id: string;
  name: string;
  location?: string | null;
  type: "MAIN" | "HOSTEL" | "SERVICE";
  isActive?: boolean;
}

export interface GateRequestSummary {
  requestId: string;
  requestNo: string;
  type: MovementType;
  status: MovementStatus;
  purpose?: string | null;
  destination?: string | null;
  accompanyingPerson?: string | null;
  hostName?: string | null;
  requestedFrom: string;
  requestedTo: string;
  actualExitAt?: string | null;
  students: StudentCard[];
  pickupPersons: PickupPerson[];
}

export interface GateLookupResult {
  valid: boolean;
  action: "EXIT" | "RETURN" | "ENTRY" | "LEAVE" | null;
  result?: string;
  message: string;
  request: GateRequestSummary | null;
}

/** Recording the return (or a visitor leaving) by hand, when it was not scanned. */
export interface ManualReturnPayload {
  requestId: string;
  remarks: string;
  /** ISO time it really happened. Empty means now. */
  occurredAt?: string;
  gateId?: string;
}

export interface GateScanPayload {
  qrToken: string;
  gateId: string;
  pickupPersonId?: string;
}

export interface GateScanResult {
  allowed: boolean;
  result: string;
  message: string;
  action?: "EXIT" | "RETURN" | "ENTRY" | "LEAVE";
  direction?: "IN" | "OUT";
  late?: boolean;
  logId: string | null;
  requestNo?: string;
  students?: StudentCard[];
  request?: GateRequestSummary | null;
}

export interface DashboardStudentLink {
  id: string;
  studentId: string | null;
  studentName: string;
  admissionNo: string;
  className: string | null;
  sectionName: string | null;
  student: {
    id: string;
    admissionNo: string;
    firstName: string;
    lastName: string;
    photoUrl?: string | null;
  };
}

export interface DashboardRequest {
  id: string;
  requestNo: string;
  type: MovementType;
  status: MovementStatus;
  destination?: string | null;
  purpose?: string | null;
  hostName?: string | null;
  accompanyingPerson?: string | null;
  requestedFrom?: string;
  requestedTo: string;
  actualExitAt?: string | null;
  students: DashboardStudentLink[];
  pickupPersons?: { id: string; name: string; relation: string }[];
}

export interface GateDashboardParams {
  outPage?: number;
  outLimit?: number;
  insidePage?: number;
  insideLimit?: number;
  waitingPage?: number;
  waitingLimit?: number;
  recentPage?: number;
  recentLimit?: number;
}

export interface GateReportFilters {
  sessionId?: string;
  startDate?: string;
  endDate?: string;
  type?: MovementType | "ALL";
  status?: MovementStatus | "ALL";
  classId?: string;
  sectionId?: string;
  hostelId?: string;
  q?: string;
  page?: number;
  limit?: number;
  requestPage?: number;
  requestLimit?: number;
  activityPage?: number;
  activityLimit?: number;
}

export interface GateReportOptions {
  sessions: Option[];
  classes: Option[];
  sections: Option[];
  hostels: Option[];
}

export interface GateReportSummary {
  totalRequests: number;
  uniqueStudents: number;
  completedMovements: number;
  lateReturnRequests: number;
  gateActivity: number;
  byType: { type: MovementType; count: number }[];
  byStatus: { status: MovementStatus; count: number }[];
  monthlyTrend: { month: string; total: number; outpass: number; eventTrip: number; visitor: number }[];
}

export interface GateStudentReportRow {
  id: string;
  name: string;
  admissionNo: string;
  status: string;
  isActive: boolean;
  className: string | null;
  sectionName: string | null;
  sessionName: string | null;
  hostelName: string | null;
  totalRequests: number;
  outpasses: number;
  eventTrips: number;
  visitorPasses: number;
  lateReturns: number;
  lastMovementAt: string | null;
  lastMovementType: MovementType | null;
  lastMovementStatus: MovementStatus | null;
}

export interface GateLateReturnRow {
  id: string;
  requestId: string;
  requestNo: string;
  type: MovementType;
  studentName: string;
  admissionNo: string;
  className: string | null;
  sectionName: string | null;
  requestedTo: string;
  actualReturnAt: string;
  delayMinutes: number;
}

export interface GateActivityReportRow {
  id: string;
  direction: "IN" | "OUT";
  scanTime: string;
  result: string;
  isManual: boolean;
  remarks?: string | null;
  gate?: { name: string } | null;
  scannedBy?: { name: string | null } | null;
  pickupPerson?: { name: string; relation: string } | null;
  pass: {
    movementRequest: {
      requestNo: string;
      type: MovementType;
      status: MovementStatus;
      hostName?: string | null;
      students: {
        id: string;
        studentName: string;
        admissionNo: string;
        className: string | null;
        sectionName: string | null;
        student?: { firstName: string; lastName: string } | null;
      }[];
    };
  };
}

export interface GateStudentReportDetail {
  student: {
    id: string;
    name: string;
    firstName: string;
    lastName: string;
    admissionNo: string;
    status: string;
    photoUrl: string | null;
    className: string | null;
    sectionName: string | null;
    sessionName: string | null;
    hostel: { name: string } | null;
  };
  requests: Paginated<MovementRequest>;
  activity: Paginated<{
    id: string;
    direction: "IN" | "OUT";
    scanTime: string;
    result: string;
    isManual: boolean;
    remarks?: string | null;
    gate?: { name: string } | null;
    scannedBy?: { name: string | null } | null;
    pickupPerson?: { name: string; relation: string } | null;
    pass: { movementRequest: { requestNo: string; type: MovementType } };
  }>;
}

export interface GateDashboard {
  outNow: DashboardRequest[];
  outNowTotal: number;
  visitorsInside: DashboardRequest[];
  visitorsInsideTotal: number;
  waiting: DashboardRequest[];
  waitingTotal: number;
  recentTotal: number;
  overdueCount: number;
  todayExits: number;
  todayReturns: number;
  todayVisitors: number;
  todayDenied: number;
  recent: {
    id: string;
    direction: "IN" | "OUT";
    scanTime: string;
    result: string;
    isManual: boolean;
    remarks?: string | null;
    gate?: { name: string } | null;
    scannedBy?: { name: string | null } | null;
    pickupPerson?: { name: string; relation: string } | null;
    pass?: {
      movementRequest: {
        requestNo: string;
        type: MovementType;
        hostName?: string | null;
        pickupPersons?: { name: string }[];
        students: {
          student: { admissionNo: string; firstName: string; lastName: string };
        }[];
      };
    };
  }[];
}

/* hostel */

export interface Hostel {
  id: string;
  name: string;
  type: "BOYS" | "GIRLS" | "JUNIOR";
  capacity: number;
  studentCount: number;
  housemother?: { id: string; name: string; phone?: string | null } | null;
  assignedUsers?: {
    id?: string;
    userId?: string;
    name?: string | null;
    user?: {
      id: string;
      name: string | null;
    };
  }[];
}

export interface Housemother {
  id: string;
  userId: string;
  employeeNo: string;
  name: string;
  phone?: string | null;
  status: "ACTIVE" | "ON_LEAVE" | "RESIGNED";
  user: {
    id: string;
    userCode: string;
    userName: string | null;
    email: string | null;
    phone: string | null;
    status: string;
    mustResetPassword: boolean;
  };
  hostels: { id: string; name: string }[];
}

export interface HostelStudent {
  id: string;
  admissionNo: string;
  name: string;
  photoUrl: string | null;
  className: string | null;
  sectionName: string | null;
  hostelId: string | null;
  hostelName: string | null;
}

export interface CreateHostelPayload {
  name: string;
  type?: "BOYS" | "GIRLS" | "JUNIOR";
  capacity?: number;
  housemotherId?: string;
}

export interface UpdateHostelPayload {
  name?: string;
  type?: "BOYS" | "GIRLS" | "JUNIOR";
  capacity?: number;
}

export interface CreateHousemotherPayload {
  name: string;
  email: string;
  phone: string;
  userName: string;
  password: string;
}

export interface UpdateHousemotherPayload {
  name: string;
  email: string;
  phone: string;
}

export interface HostelStudentParams extends ListParams {
  hostelId?: string;
  unassigned?: boolean;
  classId?: string;
  sectionId?: string;
}

/* =========================
   SERVICE
========================= */

/** Local storage returns a relative URL, so it needs the backend host in front. */
export const mediaUrl = (url?: string | null) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${process.env.NEXT_PUBLIC_API_URL ?? ""}${url}`;
};

/** Uploads ID proof photos and returns their URLs, in the same order as the files. */
export async function uploadIdProofs(files: File[]): Promise<string[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));

  const response = await apiClient.post("/uploads/media", formData, {
    params: { folder: "gatepass" },
    headers: { "Content-Type": "multipart/form-data" },
  });

  const uploaded = (response.data?.data?.files ?? []) as { url: string }[];

  if (uploaded.length !== files.length) {
    throw new Error("Upload failed");
  }

  return uploaded.map((file) => file.url);
}

export const gatepassService = {
  movement: {
    options: () => unwrap<{ classes: Option[]; sections: Option[] }>(apiClient.get("/gatepass/movement/options")),

    students: (params: StudentLookupParams) => unwrap<StudentCard[]>(apiClient.get("/gatepass/movement/students", { params })),

    create: (data: CreateMovementRequestPayload) => unwrap<MovementRequest>(apiClient.post("/gatepass/movement/requests", data)),

    createExtension: (id: string, data: CreateExtensionRequestPayload) => unwrap<MovementRequest>(apiClient.post(`/gatepass/movement/requests/${id}/extension`, data)),

    createDropOff: (id: string, data: CreateDropOffRequestPayload) => unwrap<MovementRequest>(apiClient.post(`/gatepass/movement/requests/${id}/drop-off`, data)),

    mine: (params?: ListParams) => unwrap<Paginated<MovementRequest>>(apiClient.get("/gatepass/movement/requests/mine", { params })),

    lateMine: () => unwrap<MovementRequest[]>(apiClient.get("/gatepass/movement/requests/mine/late")),
    
    /** Everything, for the final approvers. */
    all: (params?: ListParams) => unwrap<Paginated<MovementRequest>>(apiClient.get("/gatepass/movement/requests", { params })),

    pendingHousemother: () => unwrap<MovementRequest[]>(apiClient.get("/gatepass/movement/requests/pending-housemistress")),

    pendingPublicVisitors: () => unwrap<MovementRequest[]>(apiClient.get("/gatepass/movement/requests/pending-public-visitors")),

    publicVisitorDecision: (id: string, data: DecisionPayload) => unwrap<DecisionResult>(apiClient.post(`/gatepass/movement/requests/${id}/public-visitor-decision`, data)),

    getById: (id: string) => unwrap<MovementRequest>(apiClient.get(`/gatepass/movement/requests/${id}`)),

    getQr: (id: string) => unwrap<QrResponse>(apiClient.get(`/gatepass/movement/requests/${id}/qr`)),

    cancel: (id: string) => unwrap<MovementRequest>(apiClient.post(`/gatepass/movement/requests/${id}/cancel`)),

    housemotherDecision: (id: string, data: DecisionPayload) => unwrap<DecisionResult>(apiClient.post(`/gatepass/movement/requests/${id}/housemistress-decision`, data)),

    dropOffDecision: (id: string, data: DecisionPayload) => unwrap<DecisionResult>(apiClient.post(`/gatepass/movement/requests/${id}/drop-off-decision`, data)),

    revoke: (id: string) => unwrap<MovementRequest>(apiClient.post(`/gatepass/movement/requests/${id}/cancel`)),
  },

  gate: {
    gates: () => unwrap<Gate[]>(apiClient.get("/gate/gates")),

    lookup: (qrToken: string) => unwrap<GateLookupResult>(apiClient.post("/gate/lookup", { qrToken })),

    scan: (data: GateScanPayload) => unwrap<GateScanResult>(apiClient.post("/gate/scan", data)),

    dashboard: (params?: GateDashboardParams) => unwrap<GateDashboard>(apiClient.get("/gate/dashboard", { params })),

    manual: (data: ManualReturnPayload) => unwrap<{ requestId: string; status: MovementStatus }>(apiClient.post("/gate/manual", data)),

    logsForStudent: (studentId: string) => unwrap<GateDashboard["recent"]>(apiClient.get(`/gate/logs/student/${studentId}`)),
  },

  reports: {
    options: () => unwrap<GateReportOptions>(apiClient.get("/gate/reports/options")),
    summary: (params?: GateReportFilters) => unwrap<GateReportSummary>(apiClient.get("/gate/reports/summary", { params })),
    requestDetail: (requestId: string) => unwrap<MovementRequest>(apiClient.get(`/gate/reports/requests/${requestId}`)),
    students: (params?: GateReportFilters) => unwrap<Paginated<GateStudentReportRow>>(apiClient.get("/gate/reports/students", { params })),
    lateReturns: (params?: GateReportFilters) => unwrap<Paginated<GateLateReturnRow>>(apiClient.get("/gate/reports/late-returns", { params })),
    gateActivity: (params?: GateReportFilters) => unwrap<Paginated<GateActivityReportRow>>(apiClient.get("/gate/reports/gate-activity", { params })),
    studentDetail: (studentId: string, params?: GateReportFilters) => unwrap<GateStudentReportDetail>(apiClient.get(`/gate/reports/students/${studentId}`, { params })),
  },

  gates: {
    getAll: () => unwrap<Gate[]>(apiClient.get("/gatepass/configuration/gates")),

    create: (data: { name: string; location?: string; type: Gate["type"] }) => unwrap<Gate>(apiClient.post("/gatepass/configuration/gates", data)),

    update: (
      id: string,
      data: {
        name?: string;
        location?: string;
        type?: Gate["type"];
        isActive?: boolean;
      }
    ) => unwrap<Gate>(apiClient.patch(`/gatepass/configuration/gates/${id}`, data)),
  },

  hostel: {
    hostels: {
      getAll: () => unwrap<Hostel[]>(apiClient.get("/gatepass/hostel/hostels")),

      create: (data: CreateHostelPayload) => unwrap<Hostel>(apiClient.post("/gatepass/hostel/hostels", data)),

      update: (id: string, data: UpdateHostelPayload) => unwrap<Hostel>(apiClient.patch(`/gatepass/hostel/hostels/${id}`, data)),

      setHousemother: (id: string, housemotherId: string) =>
        unwrap<Hostel>(
          apiClient.put(`/gatepass/hostel/hostels/${id}/housemother`, {
            housemotherId,
          })
        ),

      assignUsers: (id: string, userIds: string[]) => unwrap<Hostel>(apiClient.put(`/gatepass/hostel/hostels/${id}/users`, { userIds })),

      remove: (id: string) => unwrap<{ message: string }>(apiClient.delete(`/gatepass/hostel/hostels/${id}`)),
    },

    students: {
      getAll: (params: HostelStudentParams) => unwrap<Paginated<HostelStudent>>(apiClient.get("/gatepass/hostel/students", { params })),

      /** hostelId = null takes the students out of their hostel. */
      assign: (data: { hostelId: string | null; studentIds: string[] }) => unwrap<{ moved: number }>(apiClient.post("/gatepass/hostel/students/assign", data)),
    },

    housemothers: {
      getAll: () => unwrap<Housemother[]>(apiClient.get("/gatepass/hostel/housemothers")),

      create: (data: CreateHousemotherPayload) =>
        unwrap<{
          message: string;
          housemother: Housemother;
          credentials: { userCode: string; userName: string };
        }>(apiClient.post("/gatepass/hostel/housemothers", data)),

      update: (id: string, data: UpdateHousemotherPayload) => unwrap<Housemother>(apiClient.patch(`/gatepass/hostel/housemothers/${id}`, data)),

      setStatus: (id: string, active: boolean) => unwrap<{ message: string }>(apiClient.put(`/gatepass/hostel/housemothers/${id}/status/${active ? "active" : "inactive"}`)),

      generateUserName: (name: string) =>
        unwrap<string>(
          apiClient.get("/gatepass/hostel/housemothers/generate-username", {
            params: { name },
          })
        ),
    },
  },
};
