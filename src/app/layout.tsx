import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "600"],
});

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
    <html lang="id" className={`${jakarta.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-[#f7f5f2] text-[#18181b] antialiased">
        {children}
      </body>
    </html>
  );
}
