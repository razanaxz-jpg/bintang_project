"use client";

import React, { useState } from "react";
import { CarFront, Cloud, Lock, ShieldCheck, ArrowRight } from "lucide-react";
import { BRANCH_LIST, hybridService } from "@/lib/hybridService";
import type { BranchName, UserProfile, UserRole } from "@/types/dealer";

interface SplitAuthViewProps {
  cloudReady: boolean;
  onAuthenticated: (profile?: UserProfile) => void;
  onClosePreview?: () => void;
}

export default function SplitAuthView({
  cloudReady,
  onAuthenticated,
  onClosePreview,
}: SplitAuthViewProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("Muhamad Bintang Razana");
  const [role, setRole] = useState<UserRole>("manager");
  const [branch, setBranch] = useState<BranchName>("Jakarta Pusat");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setMessage(null);

    if (!cloudReady) {
      onAuthenticated({
        id: "demo-user",
        email: email || "bintang@bintangjaya.co.id",
        full_name: fullName || "Muhamad Bintang Razana",
        role,
        branch,
      });
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const res = await hybridService.signIn(email, password);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          onAuthenticated();
        }
      } else {
        const res = await hybridService.signUp({
          email,
          password,
          fullName,
          role,
          branch,
        });
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          setMessage("Akun berhasil dibuat! Mengarahkan ke Command Center...");
          onAuthenticated();
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#f7f5f2]">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden border border-[#e5e0d8] bg-white shadow-2xl">
        {/* Left Panel — Automotive Carbon & Crimson */}
        <div className="md:col-span-6 bg-gradient-to-br from-[#18181b] via-[#3b0a0a] to-[#991b1b] text-white p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-amber-200 text-xs font-bold tracking-wide uppercase mb-6">
              <Cloud className="w-3.5 h-3.5" />
              PT Bintang Jaya • Hybrid Cloud
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-[#c81e1e] flex items-center justify-center font-extrabold text-lg shadow-lg">
                BJ
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  BintangAuto Cloud
                </h1>
                <p className="text-xs text-zinc-300">
                  Jaringan Dealer Otomotif Terintegrasi
                </p>
              </div>
            </div>
            <p className="text-sm text-zinc-200 leading-relaxed mt-4">
              Platform arsitektur cloud hibrida yang menyinkronkan data{" "}
              <strong className="text-white">Penjualan (SPK)</strong>,{" "}
              <strong className="text-white">Stok Unit Lintas Cabang</strong>,
              dan <strong className="text-white">Keuangan</strong> secara
              real-time dengan ketahanan mode Edge Offline.
            </p>
          </div>

          <div className="mt-8 space-y-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              Node Aktif: JKT-01 • BKS-02 • TNG-03 • BDG-04
            </div>
            <div className="p-3 rounded-xl bg-black/35 border border-white/10 text-zinc-300">
              <div>Penyusun: Muhamad Bintang Razana</div>
              <div className="font-mono text-amber-200">NIM: 241011701206</div>
            </div>
          </div>
        </div>

        {/* Right Panel — Auth Form */}
        <div className="md:col-span-6 p-8 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-extrabold text-zinc-900">
                {mode === "login" ? "Masuk Sistem Dealer" : "Daftar Akun Cabang"}
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                {cloudReady
                  ? "Terhubung ke Supabase Auth & PostgreSQL"
                  : "Mode Demo Lokal aktif (Supabase env belum diisi)"}
              </p>
            </div>
            {onClosePreview && (
              <button
                type="button"
                onClick={onClosePreview}
                className="px-3 py-1.5 rounded-lg border border-[#e5e0d8] text-xs font-semibold hover:bg-zinc-50"
              >
                Tutup
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#efebe6] mb-5">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                mode === "login"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-600"
              }`}
            >
              Masuk (Login)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMsg(null);
              }}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                mode === "register"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-600"
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Muhamad Bintang Razana"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5e0d8] text-sm focus:outline-none focus:ring-2 focus:ring-[#c81e1e]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-zinc-600 mb-1">
                      Role RBAC
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#e5e0d8] text-sm bg-white"
                    >
                      <option value="manager">Cloud &amp; Finance Manager</option>
                      <option value="staff">Sales &amp; Admin Cabang</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-600 mb-1">
                      Node Cabang
                    </label>
                    <select
                      value={branch}
                      onChange={(e) => setBranch(e.target.value as BranchName)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#e5e0d8] text-sm bg-white"
                    >
                      {BRANCH_LIST.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-zinc-600 mb-1">
                Email Pegawai
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="bintang@bintangjaya.co.id"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5e0d8] text-sm focus:outline-none focus:ring-2 focus:ring-[#c81e1e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-600 mb-1">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5e0d8] text-sm focus:outline-none focus:ring-2 focus:ring-[#c81e1e]"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                {errorMsg}
              </div>
            )}
            {message && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-semibold">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#c81e1e] hover:bg-[#a51414] text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              {loading
                ? "Memproses..."
                : mode === "login"
                ? "Masuk ke Command Center"
                : "Daftar & Masuk Sekarang"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {!onClosePreview && (
            <button
              type="button"
              onClick={() =>
                onAuthenticated({
                  id: "demo-manager",
                  email: "bintang@bintangjaya.co.id",
                  full_name: "Muhamad Bintang Razana",
                  role: "manager",
                  branch: "Jakarta Pusat",
                })
              }
              className="mt-3 w-full py-2 px-4 rounded-xl border border-[#e5e0d8] hover:bg-[#f7f5f2] text-zinc-700 text-xs font-bold flex items-center justify-center gap-2"
            >
              <CarFront className="w-4 h-4 text-[#c81e1e]" />
              Masuk Cepat Mode Demo Lokal (Tanpa Login)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
