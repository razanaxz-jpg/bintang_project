"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  CarFront,
  Cloud,
  CloudOff,
  Download,
  FileText,
  Landmark,
  LogOut,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  Trash2,
  CheckCircle2,
  LayoutGrid,
  Table as TableIcon,
} from "lucide-react";
import {
  BRANCH_LIST,
  INITIAL_FINANCE,
  INITIAL_SALES,
  INITIAL_SYNC_LOGS,
  INITIAL_VEHICLES,
  hybridService,
} from "@/lib/hybridService";
import { supabase } from "@/lib/supabase";
import SplitAuthView from "./SplitAuthView";
import type {
  BranchName,
  FinanceLedger,
  SalesOrder,
  SyncLogEntry,
  UserProfile,
  UserRole,
  VehicleUnit,
} from "@/types/dealer";

type TabId = "overview" | "inventory" | "sales" | "finance" | "hybrid";

const formatRupiah = (amount: number) =>
  "Rp " + Math.round(amount).toLocaleString("id-ID");

export default function BintangAutoApp() {
  const cloudReady = hybridService.isCloudReady();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showAuthScreen, setShowAuthScreen] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [demoRole, setDemoRole] = useState<UserRole>("manager");
  const [edgeOffline, setEdgeOffline] = useState(false);
  const [invViewMode, setInvViewMode] = useState<"table" | "grid">("table");

  const [vehicles, setVehicles] = useState<VehicleUnit[]>(INITIAL_VEHICLES);
  const [sales, setSales] = useState<SalesOrder[]>(INITIAL_SALES);
  const [finance, setFinance] = useState<FinanceLedger[]>(INITIAL_FINANCE);
  const [syncLogs, setSyncLogs] = useState<SyncLogEntry[]>(INITIAL_SYNC_LOGS);

  const [invSearch, setInvSearch] = useState("");
  const [invBranch, setInvBranch] = useState<string>("ALL");
  const [salesBranch, setSalesBranch] = useState<string>("ALL");
  const [finType, setFinType] = useState<string>("ALL");

  const [modalOpen, setModalOpen] = useState<
    "vehicle" | "sale" | "finance" | null
  >(null);
  const [toast, setToast] = useState<string | null>(null);

  // Form states
  const [vVin, setVVin] = useState("");
  const [vModel, setVModel] = useState("");
  const [vBranch, setVBranch] = useState<BranchName>("Jakarta Pusat");
  const [vPrice, setVPrice] = useState("465000000");

  const [sCustomer, setSCustomer] = useState("");
  const [sVehicleId, setSVehicleId] = useState("");
  const [sMethod, setSMethod] =
    useState<SalesOrder["payment_method"]>("Cash Keras");
  const [sStatus, setSStatus] = useState<SalesOrder["status"]>("Lunas");

  const [fBranch, setFBranch] = useState<BranchName>("Jakarta Pusat");
  const [fDesc, setFDesc] = useState("");
  const [fType, setFType] = useState<FinanceLedger["tx_type"]>("Masuk");
  const [fAmount, setFAmount] = useState("15000000");

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const bundle = await hybridService.fetchAll();
      setVehicles(bundle.vehicles);
      setSales(bundle.sales);
      setFinance(bundle.finance);
      setSyncLogs(bundle.syncLogs);
    } catch {
      notify("Gagal memuat data dari Cloud, menampilkan cache lokal.");
    }
  }, [notify]);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      if (cloudReady) {
        const sessionUser = await hybridService.getSessionProfile();
        if (!mounted) return;
        if (sessionUser) {
          setProfile(sessionUser);
          setDemoRole(sessionUser.role);
          setShowAuthScreen(false);
          await loadData();
        } else {
          setShowAuthScreen(true);
        }
      } else {
        setProfile({
          id: "demo-manager",
          email: "bintang@bintangjaya.co.id",
          full_name: "Muhamad Bintang Razana",
          role: "manager",
          branch: "Jakarta Pusat",
        });
      }
      if (mounted) setAuthChecked(true);
    };
    init();

    if (cloudReady && supabase) {
      const channel = supabase
        .channel("bintangauto-realtime")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "vehicles" },
          () => {
            void loadData();
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "sales_spk" },
          () => {
            void loadData();
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "finance_ledger" },
          () => {
            void loadData();
          }
        )
        .subscribe();

      return () => {
        mounted = false;
        void supabase?.removeChannel(channel);
      };
    }

    return () => {
      mounted = false;
    };
  }, [cloudReady, loadData]);

  const activeRole: UserRole = cloudReady
    ? profile?.role ?? "staff"
    : demoRole;
  const isManager = activeRole === "manager";

  const queuedCount = useMemo(
    () =>
      vehicles.filter((v) => v.sync_status !== "SYNCED").length +
      sales.filter((s) => s.sync_status !== "SYNCED").length,
    [vehicles, sales]
  );

  const metrics = useMemo(() => {
    const totalSalesValue = sales.reduce((acc, s) => acc + Number(s.amount), 0);
    const availableUnits = vehicles.filter((v) => v.status === "Tersedia").length;
    const cashIn = finance
      .filter((f) => f.tx_type === "Masuk")
      .reduce((acc, f) => acc + Number(f.amount), 0);
    const cashOut = finance
      .filter((f) => f.tx_type === "Keluar")
      .reduce((acc, f) => acc + Number(f.amount), 0);
    return {
      totalSalesValue,
      availableUnits,
      cashIn,
      cashOut,
      netBalance: cashIn - cashOut,
    };
  }, [sales, vehicles, finance]);

  const handleToggleEdge = () => {
    setEdgeOffline((prev) => {
      const next = !prev;
      notify(
        next
          ? "Edge BKS-02 (Bekasi) offline: transaksi Bekasi akan ditahan di Antrean Edge."
          : "Edge BKS-02 kembali online. Klik Sync Edge -> Cloud untuk kirim antrean."
      );
      return next;
    });
  };

  const handleFlushSync = async () => {
    try {
      if (cloudReady) {
        await hybridService.flushQueuedToCloud();
      }
      setVehicles((prev) => prev.map((v) => ({ ...v, sync_status: "SYNCED" })));
      setSales((prev) => prev.map((s) => ({ ...s, sync_status: "SYNCED" })));
      setSyncLogs((prev) => [
        {
          id: "l-" + Date.now(),
          node_name: "Cloud Master Hub",
          module_name: "Hybrid Queue Reconciler",
          activity:
            queuedCount > 0
              ? `Sinkronisasi massal ${queuedCount} antrean Edge ke Cloud berhasil`
              : "Verifikasi heartbeat seluruh node cabang 100% sinkron",
          latency_ms: 41,
          status: "SYNCED",
          created_at: new Date().toISOString(),
        },
        ...prev.map((l) => ({ ...l, status: "SYNCED" as const })),
      ]);
      setEdgeOffline(false);
      if (cloudReady) await loadData();
      notify("Semua node Edge dealer telah 100% sinkron dengan Cloud Master!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal melakukan sync.");
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const isQueued = edgeOffline && vBranch === "Bekasi";
    const sync_status = isQueued ? "QUEUED_EDGE" : "SYNCED";
    try {
      const created = await hybridService.createVehicle({
        vin: vVin.trim(),
        model: vModel.trim(),
        branch: vBranch,
        price: Number(vPrice),
        status: "Tersedia",
        sync_status,
      });
      setVehicles((prev) => [created, ...prev]);

      const log = await hybridService.createSyncLog({
        node_name: `Edge ${vBranch.slice(0, 3).toUpperCase()}`,
        module_name: "Inventory",
        activity: `Tambah unit ${created.model} (${created.vin})`,
        latency_ms: isQueued ? 0 : 39,
        status: sync_status,
      });
      setSyncLogs((prev) => [log, ...prev]);
      setModalOpen(null);
      setVVin("");
      setVModel("");
      notify(
        isQueued
          ? "Unit disimpan di Antrean Edge Bekasi (Offline Mode)."
          : "Unit kendaraan berhasil ditambahkan & disinkronkan!"
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menambah unit.");
    }
  };

  const handleDeleteVehicle = async (id: string) => {
    if (!isManager) {
      notify("Akses RBAC ditolak: Hapus unit hanya untuk Manager.");
      return;
    }
    try {
      await hybridService.deleteVehicle(id);
      setVehicles((prev) => prev.filter((v) => v.id !== id));
      notify("Unit kendaraan berhasil dihapus.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghapus unit.");
    }
  };

  const openSaleModal = () => {
    const firstAvail = vehicles.find((v) => v.status === "Tersedia");
    setSVehicleId(firstAvail ? firstAvail.id : "");
    setModalOpen("sale");
  };

  const handleAddSale = async (e: React.FormEvent) => {
    e.preventDefault();
    const unit = vehicles.find((v) => v.id === sVehicleId);
    if (!unit) return;
    const isQueued = edgeOffline && unit.branch === "Bekasi";
    const sync_status = isQueued ? "QUEUED_EDGE" : "SYNCED";
    const spk_number = `SPK-2026-${String(83 + sales.length).padStart(3, "0")}`;
    const nextUnitStatus: VehicleUnit["status"] =
      sStatus === "Lunas" ? "Terjual" : "Booking/SPK";
    const kasAmount =
      sStatus === "Lunas" ? unit.price : Math.round(unit.price * 0.25);

    try {
      const createdSale = await hybridService.createSale({
        spk_number,
        customer_name: sCustomer.trim(),
        vehicle_id: unit.id,
        vehicle_model: unit.model,
        branch: unit.branch,
        payment_method: sMethod,
        amount: unit.price,
        status: sStatus,
        sync_status,
      });
      setSales((prev) => [createdSale, ...prev]);

      await hybridService.updateVehicleSyncAndStatus(
        unit.id,
        nextUnitStatus,
        sync_status
      );
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === unit.id
            ? { ...v, status: nextUnitStatus, sync_status }
            : v
        )
      );

      const createdFin = await hybridService.createFinance({
        journal_code: `JRN-${904 + finance.length}`,
        tx_date: new Date().toISOString().slice(0, 10),
        branch: unit.branch,
        description: `${
          sStatus === "Lunas" ? "Pelunasan" : "DP 25%"
        } ${spk_number} (${unit.model})`,
        tx_type: "Masuk",
        amount: kasAmount,
        reconciled: sStatus === "Lunas" && !isQueued,
      });
      setFinance((prev) => [createdFin, ...prev]);

      const log = await hybridService.createSyncLog({
        node_name: `Edge ${unit.branch.slice(0, 3).toUpperCase()}`,
        module_name: "Sales -> Stock -> Finance",
        activity: `${spk_number} otomatis ubah stok ${unit.vin} -> ${nextUnitStatus} & catat kas ${formatRupiah(
          kasAmount
        )}`,
        latency_ms: isQueued ? 0 : 42,
        status: sync_status,
      });
      setSyncLogs((prev) => [log, ...prev]);

      setModalOpen(null);
      setSCustomer("");
      notify(
        isQueued
          ? "SPK tersimpan di Edge Bekasi! Stok & jurnal lokal ter-update."
          : "SPK berhasil! Stok unit & Jurnal Keuangan otomatis terintegrasi."
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memproses SPK.");
    }
  };

  const handleAddFinance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await hybridService.createFinance({
        journal_code: `JRN-${904 + finance.length}`,
        tx_date: new Date().toISOString().slice(0, 10),
        branch: fBranch,
        description: fDesc.trim(),
        tx_type: fType,
        amount: Number(fAmount),
        reconciled: false,
      });
      setFinance((prev) => [created, ...prev]);
      setModalOpen(null);
      setFDesc("");
      notify("Jurnal keuangan berhasil dicatat.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal mencatat jurnal.");
    }
  };

  const handleToggleReconcile = async (item: FinanceLedger) => {
    if (!isManager) {
      notify("Akses RBAC ditolak: Rekonsiliasi khusus Cloud & Finance Manager.");
      return;
    }
    try {
      await hybridService.toggleReconcile(item.id, !item.reconciled);
      setFinance((prev) =>
        prev.map((f) =>
          f.id === item.id ? { ...f, reconciled: !item.reconciled } : f
        )
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal update rekonsiliasi.");
    }
  };

  const handleDeleteFinance = async (id: string) => {
    if (!isManager) {
      notify("Akses RBAC ditolak: Hapus jurnal khusus Manager.");
      return;
    }
    try {
      await hybridService.deleteFinance(id);
      setFinance((prev) => prev.filter((f) => f.id !== id));
      notify("Jurnal keuangan dihapus.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghapus jurnal.");
    }
  };

  const handleExportCSV = () => {
    const rows = [
      ["No SPK", "Pelanggan", "Model Unit", "Cabang", "Metode", "Nominal", "Status", "Sync"],
      ...sales.map((s) => [
        s.spk_number,
        s.customer_name,
        s.vehicle_model,
        s.branch,
        s.payment_method,
        String(s.amount),
        s.status,
        s.sync_status,
      ]),
    ];
    const csvContent = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "laporan_bintangauto_hybrid.csv";
    link.click();
    URL.revokeObjectURL(url);
    notify("File CSV laporan berhasil diunduh.");
  };

  const handleSignOut = async () => {
    await hybridService.signOut();
    setProfile(null);
    setShowAuthScreen(true);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f5f2] text-sm font-bold text-zinc-600">
        Memuat Arsitektur Hybrid Cloud PT Bintang Jaya...
      </div>
    );
  }

  if (showAuthScreen) {
    return (
      <SplitAuthView
        cloudReady={cloudReady}
        onAuthenticated={async (demoUser) => {
          if (demoUser) {
            setProfile(demoUser);
            setDemoRole(demoUser.role);
          } else {
            const p = await hybridService.getSessionProfile();
            if (p) {
              setProfile(p);
              setDemoRole(p.role);
            }
            await loadData();
          }
          setShowAuthScreen(false);
        }}
        onClosePreview={
          !cloudReady ? () => setShowAuthScreen(false) : undefined
        }
      />
    );
  }

  const filteredVehicles = vehicles.filter(
    (v) =>
      (invBranch === "ALL" || v.branch === invBranch) &&
      (v.model.toLowerCase().includes(invSearch.toLowerCase()) ||
        v.vin.toLowerCase().includes(invSearch.toLowerCase()))
  );

  const filteredSales = sales.filter(
    (s) => salesBranch === "ALL" || s.branch === salesBranch
  );

  const filteredFinance = finance.filter(
    (f) => finType === "ALL" || f.tx_type === finType
  );

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    {
      id: "overview",
      label: "Command Center",
      icon: <Activity className="w-4 h-4" />,
    },
    {
      id: "inventory",
      label: "Stok Unit Dealer",
      icon: <CarFront className="w-4 h-4" />,
    },
    {
      id: "sales",
      label: "Penjualan & SPK",
      icon: <FileText className="w-4 h-4" />,
    },
    {
      id: "finance",
      label: "Keuangan Terintegrasi",
      icon: <Landmark className="w-4 h-4" />,
    },
    {
      id: "hybrid",
      label: "Log Sync & Laporan",
      icon: <Cloud className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f7f5f2] text-[#18181b]">
      {/* TOP CARBON COMMAND HEADER + FLOATING PILL NAV */}
      <header className="sticky top-0 z-40 bg-[#18181b] text-white border-b border-white/10 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#c81e1e] to-rose-700 flex items-center justify-center font-extrabold text-base shadow-lg shadow-red-900/40">
              BJ
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight">
                BintangAuto Hybrid Cloud
              </h1>
              <p className="text-[11px] text-zinc-400">
                PT Bintang Jaya •{" "}
                {cloudReady ? "Supabase Cloud Live" : "Mode Demo Lokal"}
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1 bg-[#27272a] p-1 rounded-full border border-white/10 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  activeTab === item.id
                    ? "bg-[#c81e1e] text-white shadow-md shadow-red-900/40"
                    : "text-zinc-300 hover:text-white hover:bg-white/5"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {!cloudReady ? (
              <select
                value={demoRole}
                onChange={(e) => setDemoRole(e.target.value as UserRole)}
                className="bg-[#27272a] text-white border border-white/15 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                <option value="manager">Role: Cloud &amp; Finance Manager</option>
                <option value="staff">Role: Sales &amp; Admin Cabang</option>
              </select>
            ) : (
              <span className="px-3 py-1.5 rounded-xl bg-[#27272a] border border-white/15 text-xs font-semibold">
                {profile?.full_name} ({isManager ? "Manager" : "Staff"})
              </span>
            )}

            <button
              onClick={
                cloudReady ? handleSignOut : () => setShowAuthScreen(true)
              }
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5"
            >
              {cloudReady ? (
                <>
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </>
              ) : (
                "Preview Login"
              )}
            </button>
          </div>
        </div>

        {/* HYBRID CLOUD TOPOLOGY STRIP */}
        <div className="bg-[#22201e] border-t border-white/5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-red-300">HYBRID TOPOLOGY:</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Cloud Master Hub
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Edge JKT-01
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold">
                <span
                  className={`w-2 h-2 rounded-full ${
                    edgeOffline ? "bg-amber-400" : "bg-emerald-400"
                  }`}
                />
                Edge BKS-02 {edgeOffline ? "(Offline)" : ""}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Edge TNG-03
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Edge BDG-04
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-amber-200">
                Antrean Edge: {queuedCount} item
              </span>
              <button
                onClick={handleToggleEdge}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 ${
                  edgeOffline
                    ? "bg-amber-700 border-amber-500 text-white"
                    : "bg-zinc-700 border-amber-500/40 text-amber-100"
                }`}
              >
                <CloudOff className="w-3.5 h-3.5" />
                {edgeOffline
                  ? "Edge BKS-02: OFFLINE (Pulihkan)"
                  : "Simulasi Edge BKS-02 Offline"}
              </button>
              <button
                onClick={handleFlushSync}
                className="px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sync Edge → Cloud
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* TAB: OVERVIEW */}
        {activeTab === "overview" && (
          <>
            <section className="rounded-2xl bg-gradient-to-br from-[#18181b] via-[#2b1414] to-[#7f1d1d] text-white p-6 sm:p-7 shadow-xl flex flex-wrap items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-200 text-[11px] font-bold uppercase tracking-wider mb-3">
                  Arsitektur Cloud Hibrida Real-Time • 4 Cabang Aktif
                </div>
                <h2 className="text-2xl font-extrabold tracking-tight mb-2">
                  Selamat Datang, {profile?.full_name ?? "Muhamad Bintang Razana"}
                </h2>
                <p className="text-sm text-zinc-200">
                  Integrasi otomatis transaksi penjualan (SPK), inventaris unit
                  kendaraan lintas cabang, dan jurnal keuangan{" "}
                  <strong>PT Bintang Jaya</strong> berbasis Edge-to-Cloud Sync.
                </p>
              </div>
              <div className="bg-black/45 border border-white/15 rounded-2xl p-4 min-w-[260px] text-xs space-y-1.5">
                <div className="flex justify-between gap-4">
                  <span className="text-zinc-400">Penyusun</span>
                  <strong>Muhamad Bintang Razana</strong>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-zinc-400">NIM</span>
                  <strong className="font-mono">241011701206</strong>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-zinc-400">Studi Kasus</span>
                  <strong>PT Bintang Jaya</strong>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-zinc-400">Role RBAC</span>
                  <strong className="text-red-300">
                    {isManager ? "Cloud & Finance Manager" : "Sales & Admin Cabang"}
                  </strong>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-[#e5e0d8] border-t-4 border-t-[#c81e1e] p-5 shadow-sm">
                <div className="text-xs font-semibold text-zinc-500">
                  Nilai Penjualan (SPK Aktif)
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {formatRupiah(metrics.totalSalesValue)}
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  {sales.length} transaksi lintas cabang
                </div>
              </div>
              <div className="bg-white rounded-xl border border-[#e5e0d8] border-t-4 border-t-[#b45309] p-5 shadow-sm">
                <div className="text-xs font-semibold text-zinc-500">
                  Stok Tersedia Lintas Dealer
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {metrics.availableUnits} / {vehicles.length} Unit
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  Real-time 4 node cabang
                </div>
              </div>
              <div className="bg-white rounded-xl border border-[#e5e0d8] border-t-4 border-t-emerald-700 p-5 shadow-sm">
                <div className="text-xs font-semibold text-zinc-500">
                  Kas Masuk Terintegrasi
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {formatRupiah(metrics.cashIn)}
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  Auto-jurnal dari SPK dealer
                </div>
              </div>
              <div className="bg-white rounded-xl border border-[#e5e0d8] border-t-4 border-t-[#18181b] p-5 shadow-sm">
                <div className="text-xs font-semibold text-zinc-500">
                  Status Cloud Hibrida
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {queuedCount === 0 ? "100% Sync" : `${queuedCount} Antrean`}
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  Edge ↔ Supabase Master Hub
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-[#e5e0d8] p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-extrabold">
                      Kontribusi Penjualan &amp; Stok per Cabang
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Integrasi real-time node edge dealer ke Cloud Master Hub
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                    Latensi Avg: 41 ms
                  </span>
                </div>
                <div className="space-y-4">
                  {BRANCH_LIST.map((b) => {
                    const bSales = sales
                      .filter((s) => s.branch === b)
                      .reduce((acc, s) => acc + Number(s.amount), 0);
                    const bUnits = vehicles.filter((v) => v.branch === b).length;
                    const pct = Math.min(
                      100,
                      Math.max(8, Math.round((bSales / 700000000) * 100))
                    );
                    return (
                      <div key={b}>
                        <div className="flex justify-between text-xs font-bold mb-1.5">
                          <span>
                            {b} ({bUnits} unit)
                          </span>
                          <span>{formatRupiah(bSales)}</span>
                        </div>
                        <div className="h-2.5 bg-[#efebe6] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#c81e1e] to-[#d97706] rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-2xl border border-[#e5e0d8] p-5 shadow-sm">
                <h3 className="text-base font-extrabold">
                  Stream Sinkronisasi Terakhir
                </h3>
                <p className="text-xs text-zinc-500 mb-4">
                  Alur otomatis Penjualan → Potong Stok → Jurnal Kas
                </p>
                <div className="space-y-2.5">
                  {syncLogs.slice(0, 4).map((l) => (
                    <div
                      key={l.id}
                      className="p-3 rounded-xl border border-[#e5e0d8] bg-[#faf8f5]"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <strong className="text-xs">
                          {l.node_name} • {l.module_name}
                        </strong>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            l.status === "SYNCED"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {l.status}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600">{l.activity}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* TAB: INVENTORY */}
        {activeTab === "inventory" && (
          <section className="bg-white rounded-2xl border border-[#e5e0d8] p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-extrabold">
                  Stok Unit Kendaraan Lintas Cabang
                </h2>
                <p className="text-xs text-zinc-500">
                  Otomatis ter-update saat SPK masuk status Lunas atau Booking
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Cari model atau VIN..."
                  className="px-3 py-2 rounded-xl border border-[#e5e0d8] text-xs"
                />
                <select
                  value={invBranch}
                  onChange={(e) => setInvBranch(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#e5e0d8] text-xs bg-white"
                >
                  <option value="ALL">Semua Cabang</option>
                  {BRANCH_LIST.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() =>
                    setInvViewMode((m) => (m === "table" ? "grid" : "table"))
                  }
                  className="px-3 py-2 rounded-xl border border-[#e5e0d8] text-xs font-bold flex items-center gap-1.5"
                >
                  {invViewMode === "table" ? (
                    <>
                      <LayoutGrid className="w-3.5 h-3.5" /> Grid
                    </>
                  ) : (
                    <>
                      <TableIcon className="w-3.5 h-3.5" /> Tabel
                    </>
                  )}
                </button>
                <button
                  onClick={() => setModalOpen("vehicle")}
                  className="px-3.5 py-2 rounded-xl bg-[#c81e1e] hover:bg-[#a51414] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Unit
                </button>
              </div>
            </div>

            {invViewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredVehicles.map((v) => (
                  <div
                    key={v.id}
                    className="p-4 rounded-xl border border-[#e5e0d8] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-mono text-[11px] text-zinc-500">
                          {v.vin}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            v.status === "Tersedia"
                              ? "bg-emerald-50 text-emerald-700"
                              : v.status === "Terjual"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {v.status}
                        </span>
                      </div>
                      <div className="font-extrabold text-sm">{v.model}</div>
                      <div className="text-xs text-zinc-500">
                        Cabang: {v.branch}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#efebe6]">
                      <strong className="text-sm text-[#c81e1e]">
                        {formatRupiah(v.price)}
                      </strong>
                      <button
                        disabled={!isManager}
                        onClick={() => handleDeleteVehicle(v.id)}
                        className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-bold disabled:opacity-40 flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#efebe6] text-zinc-600 uppercase text-[11px]">
                      <th className="text-left p-3">VIN</th>
                      <th className="text-left p-3">Model Kendaraan</th>
                      <th className="text-left p-3">Cabang</th>
                      <th className="text-left p-3">Harga OTR</th>
                      <th className="text-left p-3">Status</th>
                      <th className="text-left p-3">Sync</th>
                      <th className="text-left p-3">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVehicles.map((v) => (
                      <tr key={v.id} className="border-b border-[#e5e0d8]">
                        <td className="p-3 font-mono">{v.vin}</td>
                        <td className="p-3 font-bold">{v.model}</td>
                        <td className="p-3">{v.branch}</td>
                        <td className="p-3">{formatRupiah(v.price)}</td>
                        <td className="p-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              v.status === "Tersedia"
                                ? "bg-emerald-50 text-emerald-700"
                                : v.status === "Terjual"
                                ? "bg-red-50 text-red-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {v.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              v.sync_status === "SYNCED"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {v.sync_status}
                          </span>
                        </td>
                        <td className="p-3">
                          <button
                            disabled={!isManager}
                            onClick={() => handleDeleteVehicle(v.id)}
                            className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 font-bold disabled:opacity-40"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB: SALES */}
        {activeTab === "sales" && (
          <section className="bg-white rounded-2xl border border-[#e5e0d8] p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-extrabold">
                  Penjualan &amp; SPK Real-Time
                </h2>
                <p className="text-xs text-zinc-500">
                  Pembuatan SPK otomatis memotong stok unit dan mencatat kas
                  masuk keuangan
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={salesBranch}
                  onChange={(e) => setSalesBranch(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#e5e0d8] text-xs bg-white"
                >
                  <option value="ALL">Semua Cabang</option>
                  {BRANCH_LIST.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <button
                  onClick={openSaleModal}
                  className="px-3.5 py-2 rounded-xl bg-[#c81e1e] hover:bg-[#a51414] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Buat SPK Baru
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#efebe6] text-zinc-600 uppercase text-[11px]">
                    <th className="text-left p-3">No. SPK</th>
                    <th className="text-left p-3">Pelanggan</th>
                    <th className="text-left p-3">Unit</th>
                    <th className="text-left p-3">Cabang</th>
                    <th className="text-left p-3">Metode</th>
                    <th className="text-left p-3">Nominal</th>
                    <th className="text-left p-3">Status</th>
                    <th className="text-left p-3">Sync</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSales.map((s) => (
                    <tr key={s.id} className="border-b border-[#e5e0d8]">
                      <td className="p-3 font-mono font-bold">
                        {s.spk_number}
                      </td>
                      <td className="p-3">{s.customer_name}</td>
                      <td className="p-3 font-semibold">{s.vehicle_model}</td>
                      <td className="p-3">{s.branch}</td>
                      <td className="p-3">{s.payment_method}</td>
                      <td className="p-3 font-bold">
                        {formatRupiah(s.amount)}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            s.status === "Lunas"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            s.sync_status === "SYNCED"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {s.sync_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB: FINANCE */}
        {activeTab === "finance" && (
          <>
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl border border-[#e5e0d8] border-t-4 border-t-emerald-700 p-5">
                <div className="text-xs font-semibold text-zinc-500">
                  Total Kas Masuk
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {formatRupiah(metrics.cashIn)}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-[#e5e0d8] border-t-4 border-t-[#c81e1e] p-5">
                <div className="text-xs font-semibold text-zinc-500">
                  Total Kas Keluar
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {formatRupiah(metrics.cashOut)}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-[#e5e0d8] border-t-4 border-t-[#b45309] p-5">
                <div className="text-xs font-semibold text-zinc-500">
                  Saldo Bersih Terkonsolidasi
                </div>
                <div className="text-2xl font-extrabold mt-1 flex items-center gap-2">
                  {isManager ? (
                    formatRupiah(metrics.netBalance)
                  ) : (
                    <span className="text-sm text-amber-700 inline-flex items-center gap-1">
                      <ShieldAlert className="w-4 h-4" /> Terkunci (Manager Only)
                    </span>
                  )}
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-[#e5e0d8] p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-base font-extrabold">
                    Buku Kas &amp; Jurnal Keuangan Terintegrasi
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Rekonsiliasi &amp; penghapusan jurnal dilindungi RBAC khusus
                    Manager
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={finType}
                    onChange={(e) => setFinType(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#e5e0d8] text-xs bg-white"
                  >
                    <option value="ALL">Semua Jenis</option>
                    <option value="Masuk">Kas Masuk</option>
                    <option value="Keluar">Kas Keluar</option>
                  </select>
                  <button
                    onClick={() => setModalOpen("finance")}
                    className="px-3.5 py-2 rounded-xl bg-[#c81e1e] hover:bg-[#a51414] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Catat Jurnal
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#efebe6] text-zinc-600 uppercase text-[11px]">
                      <th className="text-left p-3">Kode</th>
                      <th className="text-left p-3">Tanggal</th>
                      <th className="text-left p-3">Cabang</th>
                      <th className="text-left p-3">Keterangan</th>
                      <th className="text-left p-3">Jenis</th>
                      <th className="text-left p-3">Nominal</th>
                      <th className="text-left p-3">Status</th>
                      <th className="text-left p-3">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFinance.map((f) => (
                      <tr key={f.id} className="border-b border-[#e5e0d8]">
                        <td className="p-3 font-mono">{f.journal_code}</td>
                        <td className="p-3">{f.tx_date}</td>
                        <td className="p-3">{f.branch}</td>
                        <td className="p-3">{f.description}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              f.tx_type === "Masuk"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {f.tx_type}
                          </span>
                        </td>
                        <td className="p-3 font-bold">
                          {formatRupiah(f.amount)}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              f.reconciled
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {f.reconciled ? "Terekonsiliasi" : "Menunggu Pusat"}
                          </span>
                        </td>
                        <td className="p-3 flex items-center gap-1.5">
                          <button
                            disabled={!isManager}
                            onClick={() => handleToggleReconcile(f)}
                            className="px-2.5 py-1 rounded-lg border border-[#e5e0d8] font-bold disabled:opacity-40 flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Rekonsiliasi
                          </button>
                          <button
                            disabled={!isManager}
                            onClick={() => handleDeleteFinance(f.id)}
                            className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 font-bold disabled:opacity-40"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* TAB: HYBRID LOGS & REPORTS */}
        {activeTab === "hybrid" && (
          <section className="bg-white rounded-2xl border border-[#e5e0d8] p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-extrabold">
                  Audit Log Sinkronisasi Hybrid Cloud &amp; Ekspor Laporan
                </h2>
                <p className="text-xs text-zinc-500">
                  Jejak sinkronisasi real-time antar Edge Server cabang dan
                  Cloud Master Hub
                </p>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  onClick={handleExportCSV}
                  className="px-3.5 py-2 rounded-xl border border-[#e5e0d8] text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-[#18181b] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Cetak PDF
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#efebe6] text-zinc-600 uppercase text-[11px]">
                    <th className="text-left p-3">Waktu</th>
                    <th className="text-left p-3">Node Cabang</th>
                    <th className="text-left p-3">Modul Terintegrasi</th>
                    <th className="text-left p-3">Aktivitas</th>
                    <th className="text-left p-3">Latensi</th>
                    <th className="text-left p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {syncLogs.map((l) => (
                    <tr key={l.id} className="border-b border-[#e5e0d8]">
                      <td className="p-3 font-mono">
                        {new Date(l.created_at).toLocaleTimeString("id-ID")}
                      </td>
                      <td className="p-3 font-bold">{l.node_name}</td>
                      <td className="p-3">{l.module_name}</td>
                      <td className="p-3">{l.activity}</td>
                      <td className="p-3 font-mono">
                        {l.latency_ms > 0 ? `${l.latency_ms} ms` : "Pending"}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            l.status === "SYNCED"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* MODALS */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold">
                {modalOpen === "vehicle"
                  ? "Tambah Unit Kendaraan"
                  : modalOpen === "sale"
                  ? "Buat SPK Penjualan Baru"
                  : "Catat Jurnal Keuangan"}
              </h3>
              <button
                onClick={() => setModalOpen(null)}
                className="px-2.5 py-1 rounded-lg border border-[#e5e0d8] text-xs font-bold"
              >
                Tutup
              </button>
            </div>

            {modalOpen === "vehicle" && (
              <form onSubmit={handleAddVehicle} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Kode VIN / Rangka
                  </label>
                  <input
                    required
                    value={vVin}
                    onChange={(e) => setVVin(e.target.value)}
                    placeholder="MHF-BJ-2026-09"
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Model Kendaraan
                  </label>
                  <input
                    required
                    value={vModel}
                    onChange={(e) => setVModel(e.target.value)}
                    placeholder="Innova Zenix Hybrid Q"
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Cabang Dealer
                  </label>
                  <select
                    value={vBranch}
                    onChange={(e) => setVBranch(e.target.value as BranchName)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm bg-white"
                  >
                    {BRANCH_LIST.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Harga OTR (Rp)
                  </label>
                  <input
                    required
                    type="number"
                    value={vPrice}
                    onChange={(e) => setVPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#c81e1e] text-white text-sm font-bold"
                >
                  Simpan Unit ke Node Cabang
                </button>
              </form>
            )}

            {modalOpen === "sale" && (
              <form onSubmit={handleAddSale} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Nama Pelanggan
                  </label>
                  <input
                    required
                    value={sCustomer}
                    onChange={(e) => setSCustomer(e.target.value)}
                    placeholder="PT Harmoni Logistik"
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Pilih Unit Tersedia
                  </label>
                  <select
                    required
                    value={sVehicleId}
                    onChange={(e) => setSVehicleId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm bg-white"
                  >
                    {vehicles
                      .filter((v) => v.status === "Tersedia")
                      .map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.model} — {v.branch} ({formatRupiah(v.price)})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Metode Pembayaran
                  </label>
                  <select
                    value={sMethod}
                    onChange={(e) =>
                      setSMethod(e.target.value as SalesOrder["payment_method"])
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm bg-white"
                  >
                    <option value="Cash Keras">Cash Keras</option>
                    <option value="Kredit Leasing">Kredit Leasing</option>
                    <option value="DP Booking">DP Booking</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Status SPK
                  </label>
                  <select
                    value={sStatus}
                    onChange={(e) =>
                      setSStatus(e.target.value as SalesOrder["status"])
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm bg-white"
                  >
                    <option value="Lunas">
                      Lunas (Stok Terjual + Kas Penuh)
                    </option>
                    <option value="Proses Leasing">
                      Proses Leasing (Booking + DP 25%)
                    </option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#c81e1e] text-white text-sm font-bold"
                >
                  Proses SPK &amp; Integrasikan
                </button>
              </form>
            )}

            {modalOpen === "finance" && (
              <form onSubmit={handleAddFinance} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Cabang
                  </label>
                  <select
                    value={fBranch}
                    onChange={(e) => setFBranch(e.target.value as BranchName)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm bg-white"
                  >
                    {BRANCH_LIST.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Keterangan Jurnal
                  </label>
                  <input
                    required
                    value={fDesc}
                    onChange={(e) => setFDesc(e.target.value)}
                    placeholder="Biaya Towing Antar Cabang"
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Jenis Arus Kas
                  </label>
                  <select
                    value={fType}
                    onChange={(e) =>
                      setFType(e.target.value as FinanceLedger["tx_type"])
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm bg-white"
                  >
                    <option value="Masuk">Kas Masuk</option>
                    <option value="Keluar">Kas Keluar</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Nominal (Rp)
                  </label>
                  <input
                    required
                    type="number"
                    value={fAmount}
                    onChange={(e) => setFAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5e0d8] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#c81e1e] text-white text-sm font-bold"
                >
                  Simpan Jurnal Keuangan
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#18181b] text-white px-4 py-3 rounded-xl text-xs font-semibold shadow-xl border border-white/10 no-print">
          {toast}
        </div>
      )}
    </div>
  );
}
