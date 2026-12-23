import { create } from "zustand";

import {
  gatepassService,
  type CreateHostelPayload,
  type CreateHousemotherPayload,
  type CreateMovementRequestPayload,
  type CreateExtensionRequestPayload,
  type CreateDropOffRequestPayload,
  type DecisionPayload,
  type Gate,
  type GateDashboard,
  type GateDashboardParams,
  type Hostel,
  type Housemother,
  type ListParams,
  type MovementRequest,
  type UpdateHostelPayload,
  type UpdateHousemotherPayload,
} from "@/services/gatepass.service";

/* =========================
   TYPES
========================= */

type LoadKey = "myRequests" | "allRequests" | "approvals" | "dashboard" | "gates" | "hostels" | "housemothers";

interface GatepassStore {
  /* Requests */
  myRequests: MovementRequest[];
  myTotal: number;
  allRequests: MovementRequest[];
  allTotal: number;

  /* Approvals */
  pendingHousemother: MovementRequest[];
  pendingPublicVisitors: MovementRequest[];

  /* Gate */
  dashboard: GateDashboard | null;

  /* Setup */
  gates: Gate[];
  hostels: Hostel[];
  housemothers: Housemother[];

  loading: Record<LoadKey, boolean>;

  /* Requests */
  fetchMyRequests: (params?: ListParams) => Promise<void>;
  fetchAllRequests: (params?: ListParams) => Promise<void>;
  createRequest: (data: CreateMovementRequestPayload) => Promise<MovementRequest>;
  createExtensionRequest: (id: string, data: CreateExtensionRequestPayload) => Promise<MovementRequest>;
  createDropOffRequest: (id: string, data: CreateDropOffRequestPayload) => Promise<MovementRequest>;
  cancelRequest: (id: string) => Promise<void>;
  revokeRequest: (id: string) => Promise<void>;

  /* Approvals */
  fetchPendingHousemother: () => Promise<void>;
  housemotherDecision: (id: string, data: DecisionPayload) => Promise<void>;
  fetchPendingPublicVisitors: () => Promise<void>;
  publicVisitorDecision: (id: string, data: DecisionPayload) => Promise<void>;
  dropOffDecision: (id: string, data: DecisionPayload) => Promise<void>;

  /* Gate */
  fetchDashboard: (params?: GateDashboardParams) => Promise<void>;

  /* Gates setup */
  fetchGates: () => Promise<void>;
  createGate: (data: { name: string; location?: string; type: Gate["type"] }) => Promise<void>;
  updateGate: (id: string, data: { name?: string; location?: string; type?: Gate["type"]; isActive?: boolean }) => Promise<void>;

  /* Hostels */
  fetchHostels: () => Promise<void>;
  createHostel: (data: CreateHostelPayload) => Promise<void>;
  updateHostel: (id: string, data: UpdateHostelPayload) => Promise<void>;
  setHostelHousemother: (id: string, housemotherId: string) => Promise<void>;
  assignHostelUsers: (id: string, userIds: string[]) => Promise<void>;
  removeHostel: (id: string) => Promise<void>;
  assignStudents: (data: { hostelId: string | null; studentIds: string[] }) => Promise<number>;

  /* Housemothers */
  fetchHousemothers: () => Promise<void>;
  createHousemother: (data: CreateHousemotherPayload) => Promise<{ userCode: string; userName: string }>;
  updateHousemother: (id: string, data: UpdateHousemotherPayload) => Promise<void>;
  setHousemotherStatus: (id: string, active: boolean) => Promise<void>;

  /* Clear */
  reset: () => void;
}

const initialLoading: Record<LoadKey, boolean> = {
  myRequests: false,
  allRequests: false,
  approvals: false,
  dashboard: false,
  gates: false,
  hostels: false,
  housemothers: false,
};

const initialData = {
  myRequests: [] as MovementRequest[],
  myTotal: 0,
  allRequests: [] as MovementRequest[],
  allTotal: 0,
  pendingHousemother: [] as MovementRequest[],
  pendingPublicVisitors: [] as MovementRequest[],
  dashboard: null as GateDashboard | null,
  gates: [] as Gate[],
  hostels: [] as Hostel[],
  housemothers: [] as Housemother[],
};

/* =========================
   ZUSTAND STORE
========================= */

export const useGatepassStore = create<GatepassStore>((set, get) => {
  /** Runs a fetch with its own loading flag. */
  const track = async <T>(key: LoadKey, task: () => Promise<T>): Promise<T> => {
    set((s) => ({ loading: { ...s.loading, [key]: true } }));

    try {
      return await task();
    } finally {
      set((s) => ({ loading: { ...s.loading, [key]: false } }));
    }
  };

  return {
    ...initialData,
    loading: initialLoading,

    // ======================
    // Requests
    // ======================

    fetchMyRequests: (params) =>
      track("myRequests", async () => {
        const res = await gatepassService.movement.mine(params);
        set({ myRequests: res.items ?? [], myTotal: res.total ?? 0 });
      }),

    fetchAllRequests: (params) =>
      track("allRequests", async () => {
        const res = await gatepassService.movement.all(params);
        set({ allRequests: res.items ?? [], allTotal: res.total ?? 0 });
      }),

    createRequest: async (data) => {
      const created = await gatepassService.movement.create(data);
      await get().fetchMyRequests();
      return created;
    },

    createExtensionRequest: async (id, data) => {
      const created = await gatepassService.movement.createExtension(id, data);
      await get().fetchMyRequests();
      return created;
    },

    createDropOffRequest: async (id, data) => {
      const created = await gatepassService.movement.createDropOff(id, data);
      await get().fetchMyRequests();
      return created;
    },

    cancelRequest: async (id) => {
      await gatepassService.movement.cancel(id);
      await get().fetchMyRequests();
    },

    revokeRequest: async (id) => {
      await gatepassService.movement.revoke(id);
      await get().fetchAllRequests();
    },

    // ======================
    // Approvals
    // ======================

    fetchPendingHousemother: () =>
      track("approvals", async () => {
        set({ pendingHousemother: (await gatepassService.movement.pendingHousemother()) ?? [] });
      }),

    housemotherDecision: async (id, data) => {
      await gatepassService.movement.housemotherDecision(id, data);
      await get().fetchPendingHousemother();
    },

    fetchPendingPublicVisitors: () =>
      track("approvals", async () => {
        set({ pendingPublicVisitors: (await gatepassService.movement.pendingPublicVisitors()) ?? [] });
      }),

    publicVisitorDecision: async (id, data) => {
      await gatepassService.movement.publicVisitorDecision(id, data);
      await get().fetchPendingPublicVisitors();
    },

    dropOffDecision: async (id, data) => {
      await gatepassService.movement.dropOffDecision(id, data);
      await get().fetchAllRequests();
    },

    // ======================
    // Gate
    // ======================

    fetchDashboard: (params) =>
      track("dashboard", async () => {
        set({
          dashboard: await gatepassService.gate.dashboard(params),
        });
      }),

    // ======================
    // Gates setup
    // ======================

    fetchGates: () =>
      track("gates", async () => {
        set({ gates: (await gatepassService.gates.getAll()) ?? [] });
      }),

    createGate: async (data) => {
      await gatepassService.gates.create(data);
      await get().fetchGates();
    },

    updateGate: async (id, data) => {
      await gatepassService.gates.update(id, data);
      await get().fetchGates();
    },

    // ======================
    // Hostels
    // ======================

    fetchHostels: () =>
      track("hostels", async () => {
        set({ hostels: (await gatepassService.hostel.hostels.getAll()) ?? [] });
      }),

    createHostel: async (data) => {
      await gatepassService.hostel.hostels.create(data);
      await get().fetchHostels();
    },

    updateHostel: async (id, data) => {
      await gatepassService.hostel.hostels.update(id, data);
      await get().fetchHostels();
    },

    setHostelHousemother: async (id, housemotherId) => {
      await gatepassService.hostel.hostels.setHousemother(id, housemotherId);
      await Promise.all([get().fetchHostels(), get().fetchHousemothers()]);
    },

    assignHostelUsers: async (id, userIds) => {
      await gatepassService.hostel.hostels.assignUsers(id, userIds);
      await get().fetchHostels();
    },

    removeHostel: async (id) => {
      await gatepassService.hostel.hostels.remove(id);
      await get().fetchHostels();
    },

    assignStudents: async (data) => {
      const res = await gatepassService.hostel.students.assign(data);
      await get().fetchHostels();
      return res.moved;
    },

    // ======================
    // Housemothers
    // ======================

    fetchHousemothers: () =>
      track("housemothers", async () => {
        set({ housemothers: (await gatepassService.hostel.housemothers.getAll()) ?? [] });
      }),

    createHousemother: async (data) => {
      const res = await gatepassService.hostel.housemothers.create(data);
      await get().fetchHousemothers();
      return res.credentials;
    },

    updateHousemother: async (id, data) => {
      await gatepassService.hostel.housemothers.update(id, data);
      await get().fetchHousemothers();
    },

    setHousemotherStatus: async (id, active) => {
      await gatepassService.hostel.housemothers.setStatus(id, active);
      await Promise.all([get().fetchHousemothers(), get().fetchHostels()]);
    },

    // ======================
    // Clear
    // ======================

    reset: () => set({ ...initialData, loading: initialLoading }),
  };
});
