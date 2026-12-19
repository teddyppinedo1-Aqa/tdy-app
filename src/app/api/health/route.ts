import { NextResponse } from "next/server";

export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);

  return NextResponse.json({
    ok: true,
    app: "TDY Fintech Social Piloto (Iquitos, Perú)",
    mode: supabaseConfigured ? "SUPABASE_CONNECTED" : "DEMO_LOCAL_PERSISTENT",
    geminiOcrReady: geminiConfigured,
    legalCaps: {
      maxTem: 0.0648,
      maxMoratoryTem: 0.0097,
      graceDays: 1,
      privacyLaw: "Ley 32183 & Ley 29733 (Perú)",
    },
    timestamp: new Date().toISOString(),
  });
}
