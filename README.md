# BintangAuto Hybrid Cloud — PT Bintang Jaya

**Implementasi Arsitektur Cloud Hibrida pada Jaringan Dealer Otomotif guna Mengintegrasikan Data Penjualan, Stok, dan Keuangan secara Real-Time**

- **Penyusun:** Muhamad Bintang Razana
- **NIM:** 241011701206
- **Program Studi:** Sistem Informasi
- **Studi Kasus:** PT Bintang Jaya (Jakarta Pusat, Bekasi, Tangerang, Bandung)

## Stack Teknologi
- **Frontend:** Next.js 15 (App Router), TypeScript, Tailwind CSS, Lucide Icons
- **Backend & Database:** Supabase (PostgreSQL, Auth, Row-Level Security RBAC, Realtime)
- **Dual-Mode:** Otomatis terhubung ke Supabase jika `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` diisi, dan berjalan lancar di Mode Demo Lokal sebelum env dipasang.
