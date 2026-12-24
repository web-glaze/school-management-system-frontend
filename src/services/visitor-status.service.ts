import apiClient from "./api";

export interface VisitorStatusResult {
  requestNo: string;
  status: string;
  visitorName: string;
  staffMember: string | null;
  purpose: string | null;
  visitorCount: number;
  visitFrom: string;
  rejectionReason: string | null;
  qrToken: string | null;
  manualCode: string | null;
}

export async function getVisitorStatus(phone: string, requestNo: string) {
  const res = await apiClient.post("/gatepass/movement/public-visitor-requests/status", { phone, requestNo });
  return (res.data?.data ?? res.data) as VisitorStatusResult;
}
