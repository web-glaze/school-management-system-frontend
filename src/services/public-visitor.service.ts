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
  idProofType: string;
  idProofNumber?: string;
  idProofUrl: string;
}

export async function submitPublicVisitorRequest(payload: Omit<PublicVisitorRequest, "idProofUrl">, idProofFile: File) {
  const formData = new FormData();
  formData.append("file", idProofFile);

  const uploadResponse = await apiClient.post("/uploads/public-visitor-id-proof", formData);

  const idProofUrl = uploadResponse.data?.data?.url ?? uploadResponse.data?.url;

  if (!idProofUrl) {
    throw new Error("ID proof upload failed");
  }

  const response = await apiClient.post("/gatepass/movement/public-visitor-requests", {
    ...payload,
    idProofUrl,
  });

  return response.data?.data ?? response.data;
}
