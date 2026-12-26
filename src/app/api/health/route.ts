import { NextResponse } from "next/server";
import { isAmplifyBackendConfigured } from "@/lib/amplify-backend";

export async function GET() {
  const amplifyPostgresReady = isAmplifyBackendConfigured();
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);

  return NextResponse.json({
    ok: true,
    app: "TDY Finanzas Solidarias (Iquitos, Perú)",
    mode: amplifyPostgresReady ? "AMPLIFY_GEN3_POSTGRES" : "DEMO_LOCAL_PERSISTENT",
    amplifyPostgresReady,
    geminiOcrReady: geminiConfigured,
    legalCaps: {
      maxTem: 0.0648,
      maxMoratoryTem: 0.0097,
      graceDays: 1,
      privacyLaw: "Ley 29733 y D.S. 016-2024-JUS (Perú)",
    },
    timestamp: new Date().toISOString(),
  });
}
