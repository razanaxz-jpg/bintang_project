import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  return NextResponse.json({
    service: "BintangAuto Hybrid Cloud",
    company: "PT Bintang Jaya",
    cloudConnected: isSupabaseConfigured,
    timestamp: new Date().toISOString(),
  });
}
