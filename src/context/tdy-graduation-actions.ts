import {
  GRADUATION_COMPLETION_BONUS_POINTS,
  calculateGraduationSplit,
  getBadgeTitles,
} from "@/lib/graduation-engine";
import { generateAuditHash } from "@/lib/utils";
import type {
  BadgeTheme,
  SponsorModality,
  TdyAppState,
  TdyUserProfile,
  UserGender,
} from "@/lib/types";

export function applySponsorGraduationCase(
  state: TdyAppState,
  sponsorUser: TdyUserProfile,
  caseId: string,
  modality: SponsorModality,
  customSponsorName?: string
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const target = (state.graduationCases || []).find((c) => c.id === caseId);
  if (!target || target.status === "GRADUADO") {
    return { ok: false, message: "Este caso ya completó su graduación." };
  }

  const sponsorLabel = (customSponsorName || sponsorUser.fullName).trim();
  const monthsAdded = modality === "CICLO_COMPLETO" ? 4 : 1;
  const nowIso = new Date().toISOString();
  const auditHash = generateAuditHash(`SPONSOR|${caseId}|${modality}|${nowIso}`);
  const titles = getBadgeTitles(target.badgeTheme, target.gender);

  const nextState: TdyAppState = {
    ...state,
    graduationCases: (state.graduationCases || []).map((c) =>
      c.id === caseId
        ? {
            ...c,
            sponsorName: sponsorLabel,
            sponsorModality: modality,
            sponsorFundedMonths: Math.min(4, c.sponsorFundedMonths + monthsAdded),
            status: "EN_GRADUACION",
            providerProofRef: c.providerProofRef || `PROV-${auditHash.slice(-6)}`,
          }
        : c
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowIso.slice(0, 16).replace("T", " "),
        actorName: sponsorLabel,
        eventType: "IMPULSO_GRADUAL_ETAPA1",
        summary: `${sponsorLabel} activó apoyo (${modality}) para ${target.beneficiaryName} (${titles.stage1Title}). Pago directo supervisado a ${target.providerName}.`,
        hash: auditHash,
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message:
      modality === "CICLO_COMPLETO"
        ? `¡Gracias! Impulsaste el ciclo completo (4 meses) de ${target.beneficiaryName}. Recibirás los comprobantes de pago a ${target.providerName}.`
        : `¡Gracias! Registraste tu aporte solidario para ${target.beneficiaryName}. TDY supervisará el gasto directo en ${target.providerName}.`,
    nextState,
  };
}

export function applyPayGraduationMemberShare(
  state: TdyAppState,
  memberUser: TdyUserProfile,
  caseId: string
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const target = (state.graduationCases || []).find((c) => c.id === caseId);
  if (!target || target.status === "GRADUADO") {
    return { ok: false, message: "Este caso ya se graduó a Etapa 2." };
  }

  const split = calculateGraduationSplit(
    target.monthlyAmountSoles,
    target.currentMonth,
    target.initialCommitmentPct
  );
  const nextMonth = Math.min(5, target.currentMonth + 1) as 1 | 2 | 3 | 4 | 5;
  const graduatedNow = nextMonth === 5;
  const nowIso = new Date().toISOString();
  const auditHash = generateAuditHash(`GRADPAY|${caseId}|M${target.currentMonth}|${nowIso}`);
  const titles = getBadgeTitles(target.badgeTheme, target.gender);

  const nextState: TdyAppState = {
    ...state,
    graduationCases: (state.graduationCases || []).map((c) =>
      c.id === caseId
        ? {
            ...c,
            currentMonth: nextMonth,
            memberPaidCurrentMonth: !graduatedNow ? false : true,
            status: graduatedNow ? "GRADUADO" : "EN_GRADUACION",
          }
        : c
    ),
    users: state.users.map((u) => {
      if (u.id !== memberUser.id) return u;
      return {
        ...u,
        rewardPoints:
          u.rewardPoints + (graduatedNow ? GRADUATION_COMPLETION_BONUS_POINTS : 60),
        graduationStage: graduatedNow ? "ETAPA_2_CREDITO" : "ETAPA_1_IMPULSO",
        completedPunctualCycles: graduatedNow
          ? Math.max(1, u.completedPunctualCycles)
          : u.completedPunctualCycles,
      };
    }),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowIso.slice(0, 16).replace("T", " "),
        actorName: memberUser.fullName,
        eventType: graduatedNow ? "GRADUACION_TDY_ETAPA2" : "PAGO_PARCIAL_ETAPA1",
        summary: graduatedNow
          ? `¡Graduación TDY completada! ${memberUser.fullName} ascendió de ${titles.stage1Title} a ${titles.stage2Title} (100% autónomo en Etapa 2). Impulsor liberado con Certificado de Impacto.`
          : `${memberUser.fullName} pagó su parte de Mes ${target.currentMonth} (${split.memberPct}% = S/ ${split.memberAmountSoles.toFixed(2)}) y avanza al Mes ${nextMonth} de 4.`,
        hash: auditHash,
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: graduatedNow
      ? `¡Felicidades! Te graduaste como ${titles.stage2Title} (+${GRADUATION_COMPLETION_BONUS_POINTS} pts) y ya pasaste a Etapa 2 (Crédito Solidario 100% autónomo).`
      : `Pago de tu parte (S/ ${split.memberAmountSoles.toFixed(2)}) registrado (+60 pts). ¡Avanzas al Mes ${nextMonth} de 4 rumbo a tu Graduación!`,
    nextState,
  };
}

export function applyUpdateUserIdentity(
  state: TdyAppState,
  userId: string,
  badgeTheme: BadgeTheme,
  gender: UserGender
): TdyAppState {
  return {
    ...state,
    users: state.users.map((u) =>
      u.id === userId ? { ...u, badgeTheme, gender } : u
    ),
  };
}
