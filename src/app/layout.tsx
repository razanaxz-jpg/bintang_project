import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BintangAuto Hybrid Cloud — PT Bintang Jaya",
  description:
    "Implementasi Arsitektur Cloud Hibrida pada Jaringan Dealer Otomotif guna Mengintegrasikan Data Penjualan, Stok, dan Keuangan secara Real-Time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#f7f5f2] text-[#18181b] antialiased">
        {children}
      </body>
    </html>
  );
}
