export type UserRole = "manager" | "staff";

export type BranchName =
  | "Jakarta Pusat"
  | "Bekasi"
  | "Tangerang"
  | "Bandung";

export type SyncStatus = "SYNCED" | "QUEUED_EDGE";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  branch: BranchName;
}

export interface VehicleUnit {
  id: string;
  vin: string;
  model: string;
  branch: BranchName;
  price: number;
  status: "Tersedia" | "Booking/SPK" | "Terjual" | "Mutasi";
  sync_status: SyncStatus;
  created_at?: string;
}

export interface SalesOrder {
  id: string;
  spk_number: string;
  customer_name: string;
  vehicle_id: string | null;
  vehicle_model: string;
  branch: BranchName;
  payment_method: "Cash Keras" | "Kredit Leasing" | "DP Booking";
  amount: number;
  status: "Lunas" | "Proses Leasing" | "SPK Baru";
  sync_status: SyncStatus;
  created_at?: string;
}

export interface FinanceLedger {
  id: string;
  journal_code: string;
  tx_date: string;
  branch: BranchName;
  description: string;
  tx_type: "Masuk" | "Keluar";
  amount: number;
  reconciled: boolean;
  created_at?: string;
}

export interface SyncLogEntry {
  id: string;
  node_name: string;
  module_name: string;
  activity: string;
  latency_ms: number;
  status: SyncStatus;
  created_at: string;
}
