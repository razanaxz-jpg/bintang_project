import { supabase, isSupabaseConfigured } from "./supabase";
import type {
  BranchName,
  FinanceLedger,
  SalesOrder,
  SyncLogEntry,
  UserProfile,
  UserRole,
  VehicleUnit,
} from "@/types/dealer";

export const BRANCH_LIST: BranchName[] = [
  "Jakarta Pusat",
  "Bekasi",
  "Tangerang",
  "Bandung",
];

export const INITIAL_VEHICLES: VehicleUnit[] = [
  {
    id: "v-101",
    vin: "MHF-BJ-2026-01",
    model: "Fortuner 2.8 GR Sport",
    branch: "Jakarta Pusat",
    price: 645000000,
    status: "Tersedia",
    sync_status: "SYNCED",
  },
  {
    id: "v-102",
    vin: "MHF-BJ-2026-02",
    model: "Innova Zenix Hybrid V",
    branch: "Bekasi",
    price: 542000000,
    status: "Tersedia",
    sync_status: "SYNCED",
  },
  {
    id: "v-103",
    vin: "MHF-BJ-2026-03",
    model: "Brio RS Urbanite CVT",
    branch: "Tangerang",
    price: 248000000,
    status: "Terjual",
    sync_status: "SYNCED",
  },
  {
    id: "v-104",
    vin: "MHF-BJ-2026-04",
    model: "HR-V SE Turbo 2026",
    branch: "Bandung",
    price: 418000000,
    status: "Booking/SPK",
    sync_status: "SYNCED",
  },
  {
    id: "v-105",
    vin: "MHF-BJ-2026-05",
    model: "Avanza Veloz Q TSS",
    branch: "Jakarta Pusat",
    price: 325000000,
    status: "Tersedia",
    sync_status: "SYNCED",
  },
  {
    id: "v-106",
    vin: "MHF-BJ-2026-06",
    model: "Xpander Ultimate CVT",
    branch: "Bekasi",
    price: 318000000,
    status: "Tersedia",
    sync_status: "SYNCED",
  },
];

export const INITIAL_SALES: SalesOrder[] = [
  {
    id: "s-101",
    spk_number: "SPK-2026-081",
    customer_name: "Andi Wijaya",
    vehicle_id: "v-103",
    vehicle_model: "Brio RS Urbanite CVT",
    branch: "Tangerang",
    payment_method: "Cash Keras",
    amount: 248000000,
    status: "Lunas",
    sync_status: "SYNCED",
  },
  {
    id: "s-102",
    spk_number: "SPK-2026-082",
    customer_name: "CV Karya Mandiri",
    vehicle_id: "v-104",
    vehicle_model: "HR-V SE Turbo 2026",
    branch: "Bandung",
    payment_method: "Kredit Leasing",
    amount: 418000000,
    status: "Proses Leasing",
    sync_status: "SYNCED",
  },
];

export const INITIAL_FINANCE: FinanceLedger[] = [
  {
    id: "f-101",
    journal_code: "JRN-901",
    tx_date: "2026-12-01",
    branch: "Tangerang",
    description: "Pelunasan SPK-2026-081 (Brio RS Urbanite CVT)",
    tx_type: "Masuk",
    amount: 248000000,
    reconciled: true,
  },
  {
    id: "f-102",
    journal_code: "JRN-902",
    tx_date: "2026-12-02",
    branch: "Bandung",
    description: "DP 25% SPK-2026-082 (HR-V SE Turbo 2026)",
    tx_type: "Masuk",
    amount: 104500000,
    reconciled: true,
  },
  {
    id: "f-103",
    journal_code: "JRN-903",
    tx_date: "2026-12-03",
    branch: "Jakarta Pusat",
    description: "Restok 2 Unit ATPM & Biaya Ekspedisi",
    tx_type: "Keluar",
    amount: 185000000,
    reconciled: false,
  },
];

export const INITIAL_SYNC_LOGS: SyncLogEntry[] = [
  {
    id: "l-101",
    node_name: "Edge TNG-03",
    module_name: "Sales -> Stock -> Finance",
    activity: "SPK-2026-081 Lunas memicu potong stok & jurnal kas Rp 248 Jt",
    latency_ms: 38,
    status: "SYNCED",
    created_at: new Date().toISOString(),
  },
  {
    id: "l-102",
    node_name: "Edge BDG-04",
    module_name: "Sales -> Stock -> Finance",
    activity: "SPK-2026-082 Booking mengunci stok & catat DP Rp 104,5 Jt",
    latency_ms: 44,
    status: "SYNCED",
    created_at: new Date().toISOString(),
  },
  {
    id: "l-103",
    node_name: "Edge JKT-01",
    module_name: "Finance Ledger",
    activity: "Input jurnal restok unit ATPM Jakarta Pusat",
    latency_ms: 36,
    status: "SYNCED",
    created_at: new Date().toISOString(),
  },
];

export interface HybridBundle {
  vehicles: VehicleUnit[];
  sales: SalesOrder[];
  finance: FinanceLedger[];
  syncLogs: SyncLogEntry[];
}

export const hybridService = {
  isCloudReady(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  async getSessionProfile(): Promise<UserProfile | null> {
    if (!supabase) return null;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email, full_name, role, branch")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (profile) {
      return {
        id: profile.id,
        email: profile.email ?? userData.user.email ?? "",
        full_name: profile.full_name ?? "Pengguna BintangAuto",
        role: (profile.role as UserRole) ?? "staff",
        branch: (profile.branch as BranchName) ?? "Jakarta Pusat",
      };
    }

    const meta = userData.user.user_metadata ?? {};
    return {
      id: userData.user.id,
      email: userData.user.email ?? "",
      full_name: String(meta.full_name ?? "Pengguna BintangAuto"),
      role: (meta.role as UserRole) ?? "staff",
      branch: (meta.branch as BranchName) ?? "Jakarta Pusat",
    };
  },

  async signIn(email: string, password: string): Promise<{ error: string | null }> {
    if (!supabase) return { error: "Supabase belum dikonfigurasi." };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? error.message : null };
  },

  async signUp(params: {
    email: string;
    password: string;
    fullName: string;
    role: UserRole;
    branch: BranchName;
  }): Promise<{ error: string | null }> {
    if (!supabase) return { error: "Supabase belum dikonfigurasi." };
    const { data, error } = await supabase.auth.signUp({
      email: params.email,
      password: params.password,
      options: {
        data: {
          full_name: params.fullName,
          role: params.role,
          branch: params.branch,
        },
      },
    });
    if (error) return { error: error.message };

    if (data.user) {
      await supabase.from("profiles").upsert({
        id: data.user.id,
        email: params.email,
        full_name: params.fullName,
        role: params.role,
        branch: params.branch,
      });
    }
    return { error: null };
  },

  async signOut(): Promise<void> {
    if (supabase) {
      await supabase.auth.signOut();
    }
  },

  async fetchAll(): Promise<HybridBundle> {
    if (!supabase) {
      return {
        vehicles: INITIAL_VEHICLES,
        sales: INITIAL_SALES,
        finance: INITIAL_FINANCE,
        syncLogs: INITIAL_SYNC_LOGS,
      };
    }

    const [vRes, sRes, fRes, lRes] = await Promise.all([
      supabase.from("vehicles").select("*").order("created_at", { ascending: false }),
      supabase.from("sales_spk").select("*").order("created_at", { ascending: false }),
      supabase.from("finance_ledger").select("*").order("created_at", { ascending: false }),
      supabase
        .from("hybrid_sync_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    return {
      vehicles: (vRes.data as VehicleUnit[] | null) ?? INITIAL_VEHICLES,
      sales: (sRes.data as SalesOrder[] | null) ?? INITIAL_SALES,
      finance: (fRes.data as FinanceLedger[] | null) ?? INITIAL_FINANCE,
      syncLogs: (lRes.data as SyncLogEntry[] | null) ?? INITIAL_SYNC_LOGS,
    };
  },

  async createVehicle(payload: Omit<VehicleUnit, "id" | "created_at">): Promise<VehicleUnit> {
    if (!supabase) {
      return {
        ...payload,
        id: "v-" + Date.now(),
        created_at: new Date().toISOString(),
      };
    }
    const { data, error } = await supabase
      .from("vehicles")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as VehicleUnit;
  },

  async deleteVehicle(id: string): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.from("vehicles").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async updateVehicleSyncAndStatus(
    id: string,
    status: VehicleUnit["status"],
    sync_status: VehicleUnit["sync_status"]
  ): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase
      .from("vehicles")
      .update({ status, sync_status })
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  async createSale(payload: Omit<SalesOrder, "id" | "created_at">): Promise<SalesOrder> {
    if (!supabase) {
      return {
        ...payload,
        id: "s-" + Date.now(),
        created_at: new Date().toISOString(),
      };
    }
    const { data, error } = await supabase
      .from("sales_spk")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as SalesOrder;
  },

  async createFinance(payload: Omit<FinanceLedger, "id" | "created_at">): Promise<FinanceLedger> {
    if (!supabase) {
      return {
        ...payload,
        id: "f-" + Date.now(),
        created_at: new Date().toISOString(),
      };
    }
    const { data, error } = await supabase
      .from("finance_ledger")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as FinanceLedger;
  },

  async toggleReconcile(id: string, reconciled: boolean): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase
      .from("finance_ledger")
      .update({ reconciled })
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  async deleteFinance(id: string): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.from("finance_ledger").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async createSyncLog(payload: Omit<SyncLogEntry, "id" | "created_at">): Promise<SyncLogEntry> {
    if (!supabase) {
      return {
        ...payload,
        id: "l-" + Date.now(),
        created_at: new Date().toISOString(),
      };
    }
    const { data, error } = await supabase
      .from("hybrid_sync_logs")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as SyncLogEntry;
  },

  async flushQueuedToCloud(): Promise<void> {
    if (!supabase) return;
    await Promise.all([
      supabase
        .from("vehicles")
        .update({ sync_status: "SYNCED" })
        .eq("sync_status", "QUEUED_EDGE"),
      supabase
        .from("sales_spk")
        .update({ sync_status: "SYNCED" })
        .eq("sync_status", "QUEUED_EDGE"),
      supabase
        .from("hybrid_sync_logs")
        .update({ status: "SYNCED" })
        .eq("status", "QUEUED_EDGE"),
    ]);
  },
};
