import { NextResponse } from "next/server";
import { getAmplifyServerBackend } from "@/lib/amplify-backend";
import type { GraduationCaseRecord, GraduationSponsorPledge } from "@/lib/types";

interface DbCaseRow {
  id: string;
  beneficiary_user_id: string;
  beneficiary_name: string;
  vertical: GraduationCaseRecord["vertical"];
  district: string;
  badge_theme: GraduationCaseRecord["badgeTheme"];
  gender: GraduationCaseRecord["gender"];
  need_summary: string;
  monthly_amount_soles: number;
  current_month: 1 | 2 | 3 | 4 | 5;
  initial_commitment_pct: 0 | 10 | 20;
  provider_name: string;
  provider_proof_ref: string | null;
  status: GraduationCaseRecord["status"];
  utm_slug: string;
}

interface DbPledgeRow {
  id: number;
  case_id: string;
  sponsor_name: string;
  is_anonymous: boolean;
  is_brand: boolean;
  monthly_amount_soles: number;
  months_committed: 1 | 2 | 3 | 4;
  joined_month: 1 | 2 | 3 | 4;
  verification_status?: "PENDIENTE_VERIFICACION" | "VERIFICADO" | "RECHAZADO";
  operation_reference?: string | null;
  created_at: string;
}

export async function GET() {
  const backend = getAmplifyServerBackend();
  if (!backend) {
    return NextResponse.json({
      source: "DEMO_FALLBACK",
      cases: [],
      pendingPledgesCount: 0,
    });
  }

  const [casesRes, pledgesRes] = await Promise.all([
    backend.from("tdy_graduation_cases").select("*").order("created_at", { ascending: true }),
    backend.from("tdy_sponsor_pledges").select("*").order("created_at", { ascending: true }),
  ]);

  if (casesRes.error || pledgesRes.error) {
    return NextResponse.json(
      {
        source: "ERROR",
        error: casesRes.error?.message || pledgesRes.error?.message || "Database error",
      },
      { status: 500 }
    );
  }

  const verifiedPledgesByCase = new Map<string, GraduationSponsorPledge[]>();
  let pendingPledgesCount = 0;

  for (const p of (pledgesRes.data || []) as DbPledgeRow[]) {
    const status = p.verification_status || "VERIFICADO";
    if (status === "PENDIENTE_VERIFICACION") {
      pendingPledgesCount += 1;
      continue;
    }
    if (status !== "VERIFICADO") continue;

    const list = verifiedPledgesByCase.get(p.case_id) || [];
    list.push({
      id: `db-plg-${p.id}`,
      sponsorName: p.is_anonymous ? "Impulsor Anónimo" : p.sponsor_name,
      isAnonymous: p.is_anonymous,
      isBrand: p.is_brand && !p.is_anonymous,
      monthlyAmountSoles: Number(p.monthly_amount_soles),
      monthsCommitted: p.months_committed,
      joinedMonth: p.joined_month,
      joinedAt: p.created_at.slice(0, 10),
    });
    verifiedPledgesByCase.set(p.case_id, list);
  }

  const mapped: GraduationCaseRecord[] = ((casesRes.data || []) as DbCaseRow[]).map((c) => {
    const sponsors = verifiedPledgesByCase.get(c.id) || [];
    const maxMonths = sponsors.reduce((acc, s) => Math.max(acc, s.monthsCommitted), 0);
    return {
      id: c.id,
      beneficiaryUserId: c.beneficiary_user_id,
      beneficiaryName: c.beneficiary_name,
      vertical: c.vertical,
      district: c.district,
      badgeTheme: c.badge_theme,
      gender: c.gender,
      needSummary: c.need_summary,
      monthlyAmountSoles: Number(c.monthly_amount_soles),
      currentMonth: c.current_month,
      initialCommitmentPct: c.initial_commitment_pct,
      sponsorName:
        sponsors.length > 1
          ? `Red de ${sponsors.length} Impulsores`
          : sponsors[0]?.sponsorName,
      sponsorFundedMonths: maxMonths,
      sponsors,
      memberPaidCurrentMonth: false,
      providerName: c.provider_name,
      providerProofRef: c.provider_proof_ref || undefined,
      status: c.status,
      utmSlug: c.utm_slug,
    };
  });

  return NextResponse.json({
    source: "AMPLIFY_GEN3_POSTGRES",
    cases: mapped,
    pendingPledgesCount,
  });
}

export async function POST(request: Request) {
  const backend = getAmplifyServerBackend();
  if (!backend) {
    return NextResponse.json({ ok: true, source: "DEMO_FALLBACK" });
  }

  try {
    const body = (await request.json()) as {
      caseId?: string;
      sponsorName?: string;
      isAnonymous?: boolean;
      isBrand?: boolean;
      monthlyAmountSoles?: number;
      monthsCommitted?: number;
      joinedMonth?: number;
      operationReference?: string;
    };

    const caseId = (body.caseId || "").trim();
    const monthlyAmount = Number(body.monthlyAmountSoles || 0);
    const monthsCommitted = Math.min(4, Math.max(1, Math.floor(Number(body.monthsCommitted || 1))));
    const joinedMonth = Math.min(4, Math.max(1, Math.floor(Number(body.joinedMonth || 1))));
    const isAnonymous = Boolean(body.isAnonymous);
    const isBrand = !isAnonymous && Boolean(body.isBrand);
    const sponsorName = isAnonymous
      ? "Impulsor Anónimo"
      : (body.sponsorName || "Impulsor TDY").trim().slice(0, 80);

    if (!caseId || monthlyAmount < 20 || monthlyAmount > 5000) {
      return NextResponse.json(
        { ok: false, error: "Monto mínimo S/ 20 y caso válido requeridos." },
        { status: 400 }
      );
    }

    // Seguridad RLS: todo aporte nuevo entra SIEMPRE como PENDIENTE_VERIFICACION hasta conciliación humana
    const { data, error } = await backend
      .from("tdy_sponsor_pledges")
      .insert({
        case_id: caseId,
        sponsor_name: sponsorName,
        is_anonymous: isAnonymous,
        is_brand: isBrand,
        monthly_amount_soles: monthlyAmount,
        months_committed: monthsCommitted,
        joined_month: joinedMonth,
        verification_status: "PENDIENTE_VERIFICACION",
        operation_reference: body.operationReference?.trim().slice(0, 40) || null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      source: "AMPLIFY_GEN3_POSTGRES",
      verificationStatus: "PENDIENTE_VERIFICACION",
      message:
        "Aporte registrado como PENDIENTE DE VERIFICACIÓN. Se reflejará en el caso y Top de Sellos una vez conciliado en Backoffice.",
      pledge: data,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error interno" },
      { status: 500 }
    );
  }
}
