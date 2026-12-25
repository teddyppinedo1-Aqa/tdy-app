import {
  GRADUATION_COMPLETION_BONUS_POINTS,
  calculateGraduationSplit,
  calculateSponsorNetworkStatus,
  getBadgeTitles,
} from "@/lib/graduation-engine";
import { generateAuditHash } from "@/lib/utils";
import type {
  BadgeTheme,
  GraduationSponsorPledge,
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
  customSponsorName?: string,
  monthlyAmountSoles?: number,
  monthsCommitted?: 1 | 2 | 3 | 4,
  isAnonymous: boolean = false,
  isBrand: boolean = false
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const target = (state.graduationCases || []).find((c) => c.id === caseId);
  if (!target || target.status === "GRADUADO") {
    return { ok: false, message: "Este caso ya completó su graduación." };
  }

  const split = calculateGraduationSplit(
    target.monthlyAmountSoles,
    target.currentMonth,
    target.initialCommitmentPct
  );
  const currentNet = calculateSponsorNetworkStatus(
    split.sponsorAmountSoles,
    target.sponsors || [],
    target.currentMonth
  );

  const sponsorLabel = isAnonymous
    ? "Impulsor Anónimo"
    : (customSponsorName?.trim() || sponsorUser.fullName).trim();
  const months: 1 | 2 | 3 | 4 =
    monthsCommitted ?? (modality === "CICLO_COMPLETO" ? 4 : 1);
  const amountPerMonth =
    monthlyAmountSoles && monthlyAmountSoles > 0
      ? monthlyAmountSoles
      : currentNet.remainingThisMonthSoles > 0
        ? currentNet.remainingThisMonthSoles
        : 20;

  const nowIso = new Date().toISOString();
  const auditHash = generateAuditHash(`SPONSOR|${caseId}|${amountPerMonth}|${months}|${nowIso}`);
  const titles = getBadgeTitles(target.badgeTheme, target.gender);

  const newPledge: GraduationSponsorPledge = {
    id: `plg-${Date.now()}`,
    sponsorName: sponsorLabel,
    isAnonymous,
    isBrand: !isAnonymous && isBrand,
    monthlyAmountSoles: amountPerMonth,
    monthsCommitted: months,
    joinedMonth: Math.min(4, target.currentMonth) as 1 | 2 | 3 | 4,
    joinedAt: nowIso.slice(0, 10),
  };

  const nextSponsors = [...(target.sponsors || []), newPledge];
  const afterNet = calculateSponsorNetworkStatus(
    split.sponsorAmountSoles,
    nextSponsors,
    target.currentMonth
  );
  const extraReserve = Math.max(0, afterNet.surplusToReserveSoles - currentNet.surplusToReserveSoles);

  const nextState: TdyAppState = {
    ...state,
    solidarityReserveFundSoles: Number(
      ((state.solidarityReserveFundSoles || 0) + extraReserve).toFixed(2)
    ),
    graduationCases: (state.graduationCases || []).map((c) =>
      c.id === caseId
        ? {
            ...c,
            sponsorName:
              nextSponsors.length > 1
                ? `Red de ${nextSponsors.length} Impulsores`
                : sponsorLabel,
            sponsorModality: modality,
            sponsorFundedMonths: Math.min(4, Math.max(c.sponsorFundedMonths, months)),
            sponsors: nextSponsors,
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
        eventType: "RED_IMPULSORES_ETAPA1",
        summary: `${sponsorLabel} se unió a la Red de Impulsores de ${target.beneficiaryName} (${titles.stage1Title}) con S/ ${amountPerMonth.toFixed(2)}/mes por ${months} mes(es).${extraReserve > 0 ? ` Excedente S/ ${extraReserve.toFixed(2)} al Fondo Solidario.` : ""}`,
        hash: auditHash,
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message:
      extraReserve > 0
        ? `¡Te uniste a la Red de Impulsores con S/ ${amountPerMonth.toFixed(2)}/mes × ${months}m! Como el mes ya estaba cubierto, S/ ${extraReserve.toFixed(2)} refuerza los siguientes meses / Fondo Solidario.`
        : `¡Te uniste a la Red de Impulsores de ${target.beneficiaryName} con S/ ${amountPerMonth.toFixed(2)}/mes por ${months} mes(es)!`,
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
