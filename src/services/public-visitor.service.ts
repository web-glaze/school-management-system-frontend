import apiClient from "./api";

export type VisitorRecipient = "HR" | "ADMISSION_HEAD" | "GATE_MANAGER";

export interface PublicVisitorRequest {
  visitorName: string;
  phone: string;
  email: string;
  organisation?: string;
  staffMember: string;
  recipient: VisitorRecipient;
  purpose: string;
  visitDate: string;
  visitorCount: number;
}

export async function submitPublicVisitorRequest(payload: PublicVisitorRequest) {
  const response = await apiClient.post("/gatepass/movement/public-visitor-requests", payload);
  return response.data?.data ?? response.data;
}
