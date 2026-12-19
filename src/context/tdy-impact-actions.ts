import { normalizeOperationNumber } from "@/lib/financial-engine";
import {
  POINT_ACCELERATORS_CATALOG,
  applyEquitableSemesterCap,
  applyImpactContributionMath,
  calculateStudentGradePoints,
  isDuplicateImpactOperation,
} from "@/lib/impact-engine";
import { generateAuditHash } from "@/lib/utils";
import type {
  ImpactContribution,
  TdyAppState,
  TdyUserProfile,
  WalletProvider,
} from "@/lib/types";

export function applyAcceleratorClaim(
  state: TdyAppState,
  currentUser: TdyUserProfile,
  acceleratorId: string
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const item = POINT_ACCELERATORS_CATALOG.find((a) => a.id === acceleratorId);
  if (!item) return { ok: false, message: "Acción aceleradora no encontrada." };

  if (item.vertical !== "TODAS" && item.vertical !== currentUser.vertical) {
    return {
      ok: false,
      message: "Esta acción corresponde a otra vertical elegible.",
    };
  }
  if ((currentUser.completedAcceleratorIds || []).includes(acceleratorId)) {
    return {
      ok: false,
      message: "Ya registraste esta acción aceleradora en este semestre.",
    };
  }

  const capResult = applyEquitableSemesterCap(
    currentUser.semesterSocialBonusPoints || 0,
    item.points
  );
  if (capResult.awarded <= 0) {
    return {
      ok: false,
      message:
        "Ya alcanzaste el tope semestral equitativo de 500 pts por acciones sociales (¡compites al máximo para el sorteo!).",
    };
  }

  const nowIso = new Date().toISOString().slice(0, 16).replace("T", " ");
  const nextState: TdyAppState = {
    ...state,
    users: state.users.map((u) =>
      u.id === currentUser.id
        ? {
            ...u,
            rewardPoints: u.rewardPoints + capResult.awarded,
            semesterSocialBonusPoints: capResult.newSemesterTotal,
            completedAcceleratorIds: [...(u.completedAcceleratorIds || []), acceleratorId],
          }
        : u
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowIso,
        actorName: currentUser.fullName,
        eventType: "ACELERADOR_PUNTOS_AGENTE5",
        summary: `Acción "${item.title}": +${capResult.awarded} pts acreditados (${capResult.newSemesterTotal}/500 tope semestral equitativo).`,
        hash: generateAuditHash(`${currentUser.dni}|${acceleratorId}|${capResult.awarded}`),
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: capResult.capped
      ? `+${capResult.awarded} pts sumados (llegaste al tope equitativo de 500 pts/semestre).`
      : `+${capResult.awarded} pts sumados por "${item.title}".`,
    nextState,
  };
}

export function applyStudentGradeBonus(
  state: TdyAppState,
  currentUser: TdyUserProfile,
  currentAverage: number,
  previousAverage?: number
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const gradeEval = calculateStudentGradePoints(currentAverage, previousAverage);
  if (gradeEval.rawTotalPoints <= 0) {
    return {
      ok: false,
      message:
        "Tu promedio es menor a 13.0: sigues manteniendo acceso normal a créditos TDY, y al subir a 13+ o mejorar +1.0 pt ganarás puntos extra.",
    };
  }

  const capResult = applyEquitableSemesterCap(
    currentUser.semesterSocialBonusPoints || 0,
    gradeEval.rawTotalPoints
  );
  if (capResult.awarded <= 0) {
    return {
      ok: false,
      message: "Ya alcanzaste el tope semestral equitativo de 500 pts en este semestre.",
    };
  }

  const nextState: TdyAppState = {
    ...state,
    users: state.users.map((u) =>
      u.id === currentUser.id
        ? {
            ...u,
            rewardPoints: u.rewardPoints + capResult.awarded,
            semesterSocialBonusPoints: capResult.newSemesterTotal,
          }
        : u
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
        actorName: currentUser.fullName,
        eventType: "BONO_ACADEMICO_GRADUAL",
        summary: `Promedio ${currentAverage.toFixed(1)} (${gradeEval.tierLabel}) + superación ${gradeEval.improvementBonus} pts => +${capResult.awarded} pts acreditados.`,
        hash: generateAuditHash(`${currentUser.dni}|GRADE|${currentAverage}|${capResult.awarded}`),
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: `¡Excelente! ${gradeEval.tierLabel}: sumaste +${capResult.awarded} pts para el Sorteo Top 10% (${capResult.newSemesterTotal}/500 pts semestrales).`,
    nextState,
  };
}

export function applyImpactContribution(
  state: TdyAppState,
  params: {
    caseId: string;
    patronName: string;
    isAnonymous: boolean;
    patronPhone?: string;
    walletProvider: WalletProvider;
    operationNumber: string;
    amount: number;
    utmSource?: string;
  }
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const cleanOp = normalizeOperationNumber(params.operationNumber);
  if (!cleanOp || cleanOp.length < 4) {
    return { ok: false, message: "Ingresa un Número de Operación válido (Yape, Plin o Bim)." };
  }
  if (isDuplicateImpactOperation(state.impactContributions || [], params.walletProvider, cleanOp)) {
    return {
      ok: false,
      message: `BLOQUEO ANTI-DUPLICADOS: La operación ${cleanOp} en ${params.walletProvider} ya fue registrada en Casos de Impacto.`,
    };
  }
  const targetCase = (state.impactCases || []).find((c) => c.id === params.caseId);
  if (!targetCase || targetCase.status === "CUMPLIDO_CERTIFICADO") {
    return { ok: false, message: "Este caso ya fue cerrado y certificado." };
  }
  if (!Number.isFinite(params.amount) || params.amount < 5) {
    return { ok: false, message: "El aporte mínimo solidario es de S/ 5.00." };
  }

  const math = applyImpactContributionMath(targetCase, params.amount);
  const nowIso = new Date().toISOString();
  const newContrib: ImpactContribution = {
    id: `imp-c-${Date.now()}`,
    caseId: targetCase.id,
    patronName: params.isAnonymous ? "Mecenas Anónimo" : params.patronName.trim() || "Mecenas Solidario",
    isAnonymous: params.isAnonymous,
    patronPhone: params.patronPhone?.trim() || undefined,
    walletProvider: params.walletProvider,
    operationNumber: cleanOp,
    amount: params.amount,
    contributedAt: nowIso.slice(0, 16).replace("T", " "),
    utmSource: params.utmSource,
    receiptSentToPatron: false,
  };

  const nextState: TdyAppState = {
    ...state,
    impactContributions: [newContrib, ...(state.impactContributions || [])],
    solidarityReserveFundSoles: Number(
      ((state.solidarityReserveFundSoles || 0) + math.overflowToSolidarityFund).toFixed(2)
    ),
    impactCases: (state.impactCases || []).map((c) =>
      c.id === targetCase.id ? { ...c, raisedSoles: math.newRaisedSoles } : c
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowIso.slice(0, 16).replace("T", " "),
        actorName: newContrib.patronName,
        eventType: "APORTE_CASO_IMPACTO_ONG",
        summary: `Aporte ${params.walletProvider} (${cleanOp}) por S/ ${params.amount.toFixed(2)} a "${targetCase.title}" (Cuenta Separada ONG). Excedente a Fondo Solidario: S/ ${math.overflowToSolidarityFund.toFixed(2)}.`,
        hash: generateAuditHash(`${targetCase.id}|${cleanOp}|${params.amount}`),
      },
      ...state.auditLogs,
    ],
  };

  const extraNote =
    math.overflowToSolidarityFund > 0
      ? ` Meta 100% alcanzada: S/ ${math.overflowToSolidarityFund.toFixed(2)} pasaron al Fondo Solidario TDY del mes siguiente.`
      : ` El caso ahora lleva ${math.progressPct}% (${math.unlockedMilestonesCount}/${targetCase.milestones.length} hitos desbloqueados).`;

  return {
    ok: true,
    message: `¡Gracias! Aporte ${cleanOp} por S/ ${params.amount.toFixed(2)} registrado en Cuenta Separada ONG.${extraNote}`,
    nextState,
  };
}

export function applyCertifyImpactPayment(
  state: TdyAppState,
  actorName: string,
  caseId: string,
  proofRef: string,
  proofNote: string
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const target = (state.impactCases || []).find((c) => c.id === caseId);
  if (!target) return { ok: false, message: "Caso de impacto no encontrado." };
  const cleanRef = proofRef.trim() || `BOL-ONG-${String(Date.now()).slice(-5)}`;

  const nextState: TdyAppState = {
    ...state,
    impactCases: (state.impactCases || []).map((c) =>
      c.id === caseId
        ? {
            ...c,
            status: "CUMPLIDO_CERTIFICADO",
            providerPaymentProofRef: cleanRef,
            providerPaymentNote: proofNote.trim() || "Pago directo ejecutado al proveedor y verificado en campo.",
          }
        : c
    ),
    impactContributions: (state.impactContributions || []).map((ic) =>
      ic.caseId === caseId ? { ...ic, receiptSentToPatron: true } : ic
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
        actorName,
        eventType: "CERTIFICACION_PAGO_PROVEEDOR_ONG",
        summary: `Caso "${target.title}" certificado con pago directo al proveedor (${cleanRef}). Comprobantes habilitados para mecenas.`,
        hash: generateAuditHash(`${caseId}|${cleanRef}|CERTIFIED`),
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: `Pago directo al proveedor (${cleanRef}) certificado. El caso pasó a la vitrina pública de "Casos Cumplidos".`,
    nextState,
  };
}
