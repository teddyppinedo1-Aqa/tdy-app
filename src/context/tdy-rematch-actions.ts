import {
  BCRP_MAX_MORATORY_TEM,
  calculateAsymmetricRematch,
  calculateHistoryShieldExpiration,
  calculateLCCR,
  canVipAcceptMentorship,
  clampLegalTem,
  evaluateBridgeLoanEligibility,
  generateLoanSummarySheet,
  roundUpToTen,
} from "@/lib/financial-engine";
import { generateAuditHash } from "@/lib/utils";
import type {
  LoanRecord,
  PocReincorporationOption,
  TdyAppState,
  TdyUserProfile,
} from "@/lib/types";

export function applyVoluntaryDissolution(
  state: TdyAppState,
  currentUser: TdyUserProfile
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const hasActiveDebt = state.loans.some(
    (l) => l.borrowerId === currentUser.id && l.status !== "PAGADO" && l.status !== "PREPAGADO"
  );
  if (hasActiveDebt) {
    return {
      ok: false,
      message:
        "Para disolver tu dupla voluntariamente sin sanción, primero debes cancelar tu préstamo vigente.",
    };
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  const shieldUntil = calculateHistoryShieldExpiration(todayIso);

  const nextState: TdyAppState = {
    ...state,
    users: state.users.map((u) =>
      u.id === currentUser.id
        ? {
            ...u,
            creditStatus: "MIEMBRO_DUPLA_DISUELTA",
            groupId: null,
            groupName: null,
            groupCategory: null,
            availableToSponsorPoc: true,
            historyShieldExpiresAt: shieldUntil,
            bridgeLoanUsedInDissolution: false,
          }
        : u
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
        actorName: currentUser.fullName,
        eventType: "DISOLUCION_VOLUNTARIA_BLINDAJE_90D",
        summary: `Disolución voluntaria sin mora (S1). Historial, cupo S/ ${currentUser.currentCreditLimit} y tasa blindados hasta ${shieldUntil}.`,
        hash: generateAuditHash(`${currentUser.dni}|SHIELD90|${shieldUntil}`),
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: `Disolución voluntaria sin mora registrada (S1). Tu historial y cupo de S/ ${currentUser.currentCreditLimit} quedan blindados por 90 días (hasta ${shieldUntil}).`,
    nextState,
  };
}

export function applyBridgeLoanRequest(
  state: TdyAppState,
  currentUser: TdyUserProfile,
  amount: number
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const elig = evaluateBridgeLoanEligibility(currentUser);
  if (!elig.eligible) {
    return { ok: false, message: elig.reason };
  }
  const rounded = roundUpToTen(amount);
  if (rounded < 50 || rounded > elig.maxBridgeAmount) {
    return {
      ok: false,
      message: `El Préstamo Puente Individual debe estar entre S/ 50 y S/ ${elig.maxBridgeAmount} (${Math.round(elig.ratioApplied * 100)}% de tu cupo).`,
    };
  }

  const summary = generateLoanSummarySheet(
    rounded,
    currentUser.currentTem,
    currentUser.paymentFrequency
  );
  const today = new Date();
  const due = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

  const bridgeLoan: LoanRecord = {
    id: `ln-bridge-${Date.now()}`,
    borrowerId: currentUser.id,
    borrowerName: currentUser.fullName,
    groupId: null,
    principalAmount: summary.principal,
    temRate: summary.tem,
    moratoryTemRate: BCRP_MAX_MORATORY_TEM,
    graceDays: 1,
    paymentFrequency: currentUser.paymentFrequency,
    disbursedDate: today.toISOString().slice(0, 10),
    dueDate: due.toISOString().slice(0, 10),
    elapsedDays: 1,
    daysLate: 0,
    paidAmount: 0,
    status: "VIGENTE",
    isLccr: false,
    isBridgeLoan: true,
    summarySheetHash: summary.auditHash,
  };

  const nextState: TdyAppState = {
    ...state,
    loans: [bridgeLoan, ...state.loans],
    users: state.users.map((u) =>
      u.id === currentUser.id ? { ...u, bridgeLoanUsedInDissolution: true } : u
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: today.toISOString().slice(0, 16).replace("T", " "),
        actorName: currentUser.fullName,
        eventType: "PRESTAMO_PUENTE_INDIVIDUAL_S3",
        summary: `Préstamo Puente Individual (1 mes) por S/ ${summary.principal} al ${(summary.tem * 100).toFixed(2)}% TEM. Compromiso de re-emparejamiento antes del mes siguiente.`,
        hash: summary.auditHash,
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: `Préstamo Puente Individual (1 mes) de S/ ${summary.principal} aprobado vía ${currentUser.walletProvider} (${summary.auditHash}). Recuerda re-emparejarte antes del siguiente ciclo.`,
    nextState,
  };
}

export function applyCleanAsymmetricMatch(
  state: TdyAppState,
  currentUser: TdyUserProfile,
  partnerUserId: string
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const partner = state.users.find((u) => u.id === partnerUserId);
  if (!partner || partner.id === currentUser.id) {
    return { ok: false, message: "Selecciona un compañero válido de la Bolsa Limpia." };
  }
  const calc = calculateAsymmetricRematch(currentUser, partner);
  const nowIso = new Date().toISOString();
  const auditHash = generateAuditHash(
    `${currentUser.dni}|${partner.dni}|REMATCH_S2_S4|${nowIso}`
  );
  const newGroupId = `g-asimetrica-${Date.now()}`;
  const newGroupName = `Dupla Asimétrica (${currentUser.fullName.split(" ")[0]} & ${partner.fullName.split(" ")[0]})`;

  const nextState: TdyAppState = {
    ...state,
    cleanRematches: [
      {
        id: `rm-${Date.now()}`,
        veteranUserId: currentUser.id,
        veteranName: currentUser.fullName,
        veteranCap: calc.veteranKeptCap,
        partnerUserId: partner.id,
        partnerName: partner.fullName,
        partnerCap: calc.partnerKeptCap,
        partnerType: calc.partnerType,
        bonusPointsAwarded: calc.bonusPointsForVeteran,
        crossGuaranteeProtectionActive: calc.crossGuaranteeProtectionActive,
        createdAt: nowIso.slice(0, 16).replace("T", " "),
        auditHash,
      },
      ...(state.cleanRematches || []),
    ],
    users: state.users.map((u) => {
      if (u.id === currentUser.id) {
        return {
          ...u,
          creditStatus: u.currentCycleCode === "FASE_FINAL_VIP" ? "VIP" : "ACTIVO",
          groupId: newGroupId,
          groupName: newGroupName,
          groupCategory: u.currentCycleCode === "FASE_FINAL_VIP" ? "DUPLA_VIP" : "DUPLA_SOLIDARIA",
          partnerName: partner.fullName,
          partnerPhone: partner.walletPhone,
          rewardPoints: u.rewardPoints + calc.bonusPointsForVeteran,
          historyShieldExpiresAt: undefined,
          bridgeLoanUsedInDissolution: false,
        };
      }
      if (u.id === partner.id) {
        return {
          ...u,
          creditStatus: u.currentCycleCode === "FASE_FINAL_VIP" ? "VIP" : "ACTIVO",
          groupId: newGroupId,
          groupName: newGroupName,
          groupCategory: "DUPLA_SOLIDARIA",
          partnerName: currentUser.fullName,
          partnerPhone: currentUser.walletPhone,
          historyShieldExpiresAt: undefined,
          bridgeLoanUsedInDissolution: false,
        };
      }
      return u;
    }),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowIso.slice(0, 16).replace("T", " "),
        actorName: `${currentUser.fullName} + ${partner.fullName}`,
        eventType: "REEMPAREJAMIENTO_ASIMETRICO_S2_S4",
        summary: `${calc.summary} (Hash ${auditHash})`,
        hash: auditHash,
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: `¡Nueva dupla creada sin retroceder nivel! Conservas S/ ${calc.veteranKeptCap}, ${partner.fullName} conserva S/ ${calc.partnerKeptCap}, ganaste +${calc.bonusPointsForVeteran} pts y tienes Protección Antigüedad de Confianza (S4).`,
    nextState,
  };
}

export function applyLccrAgreement(
  state: TdyAppState,
  pocUserId: string,
  titularGaranteId: string,
  option: PocReincorporationOption
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const poc = state.users.find((u) => u.id === pocUserId);
  const guarantor = state.users.find((u) => u.id === titularGaranteId);
  if (!poc || !guarantor) {
    return { ok: false, message: "No se encontraron las partes para el acuerdo voluntario." };
  }
  if (option === "OPCION_C_APADRINAMIENTO_VIP") {
    const check = canVipAcceptMentorship(
      guarantor.activeMentoredPocs,
      guarantor.activeMentoredDuplas,
      "POC"
    );
    if (!check.allowed) {
      return { ok: false, message: check.reason || "Tope prudencial VIP alcanzado." };
    }
  }

  const calc = calculateLCCR(option, guarantor.currentCreditLimit);
  const nowIso = new Date().toISOString();
  const consentHash = generateAuditHash(
    `${poc.dni}|${guarantor.dni}|${option}|${calc.totalLccrAmount}|${nowIso}`
  );
  const due = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const lccrLoan: LoanRecord = {
    id: `ln-lccr-${Date.now()}`,
    borrowerId: guarantor.id,
    borrowerName: guarantor.fullName,
    groupId: guarantor.groupId,
    principalAmount: calc.totalLccrAmount,
    temRate: clampLegalTem(guarantor.currentTem),
    moratoryTemRate: BCRP_MAX_MORATORY_TEM,
    graceDays: 1,
    paymentFrequency: guarantor.paymentFrequency,
    disbursedDate: nowIso.slice(0, 10),
    dueDate: due,
    elapsedDays: 1,
    daysLate: 0,
    paidAmount: 0,
    status: "VIGENTE",
    isLccr: true,
    lccrPocName: poc.fullName,
    lccrOption: option,
    summarySheetHash: consentHash,
  };

  const nextState: TdyAppState = {
    ...state,
    lccrAgreements: [
      {
        id: `lccr-${Date.now()}`,
        pocUserId: poc.id,
        pocName: poc.fullName,
        titularGaranteId: guarantor.id,
        titularGaranteName: guarantor.fullName,
        optionType: option,
        guarantorOwnLimit: calc.guarantorOwnLimit,
        pocBaseLimit: calc.pocBaseLimit,
        totalLccrAmount: calc.totalLccrAmount,
        status: "ACTIVO",
        monthsCompleted: 1,
        vipDoublePointsEligible: calc.doublePointsEligible,
        guarantorConfirmedPocCompliance: null,
        consentHash,
        acceptedAt: nowIso.slice(0, 16).replace("T", " "),
      },
      ...state.lccrAgreements,
    ],
    loans: [lccrLoan, ...state.loans],
    users: state.users.map((u) =>
      u.id === guarantor.id
        ? {
            ...u,
            activeMentoredPocs:
              option === "OPCION_C_APADRINAMIENTO_VIP"
                ? u.activeMentoredPocs + 1
                : u.activeMentoredPocs,
          }
        : u
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowIso.slice(0, 16).replace("T", " "),
        actorName: `${poc.fullName} + ${guarantor.fullName}`,
        eventType: "ACUERDO_VOLUNTARIO_LCCR",
        summary: `LCCR de S/ ${calc.totalLccrAmount} desembolsada a Titular Garante (${guarantor.fullName}) bajo ${option}. Consentimiento voluntario registrado.`,
        hash: consentHash,
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: `Acuerdo voluntario LCCR activado (${consentHash}). Desembolso único de S/ ${calc.totalLccrAmount} asignado al Titular Garante ${guarantor.fullName}.`,
    nextState,
  };
}
