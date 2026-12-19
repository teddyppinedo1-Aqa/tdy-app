import {
  BCRP_MAX_MORATORY_TEM,
  calculateHistoryShieldExpiration,
  generateLoanSummarySheet,
  roundUpToTen,
} from "@/lib/financial-engine";
import {
  evaluateFriendlyRescueEligibility,
  evaluateGroupApprovalQuorum,
  evaluateLiberatingPaymentWithReport,
  evaluateLoanSecurityRequirement,
  evaluateVideoRetentionStatus,
} from "@/lib/security-solidarity-engine";
import { generateAuditHash } from "@/lib/utils";
import type {
  LoanRecord,
  PendingGroupLoanRequest,
  TdyAppState,
  TdyUserProfile,
} from "@/lib/types";

export function applyVerifiedLoanRequest(
  state: TdyAppState,
  currentUser: TdyUserProfile,
  params: {
    amount: number;
    pinEntered: string;
    dynamicCode: string;
    videoSentConfirmed: boolean;
  }
): { ok: boolean; message: string; nextState?: TdyAppState } {
  if (currentUser.creditStatus === "CII") {
    return {
      ok: false,
      message: "Cuenta Inhabilitada por Incumplimiento (CII): no elegible para nuevos desembolsos.",
    };
  }
  if ((currentUser.blockedBySubrogationSoles || 0) > 0) {
    return {
      ok: false,
      message: `Cuenta bloqueada por Subrogación (Art. 1260 C.C.): debes reembolsar S/ ${currentUser.blockedBySubrogationSoles?.toFixed(2)} a tus ex-compañeros antes de solicitar reincorporación.`,
    };
  }
  if (currentUser.creditStatus === "POC") {
    return {
      ok: false,
      message:
        "Como Participante en Observación Crediticia (POC), activa una Línea Consolidada (LCCR) con un Titular Garante en POC & VIP.",
    };
  }
  if (currentUser.creditStatus === "MIEMBRO_DUPLA_DISUELTA") {
    return {
      ok: false,
      message:
        "Tu dupla está disuelta (blindaje 90d). Usa el Préstamo Puente Individual (1 mes) o la Bolsa de Re-emparejamiento Limpio.",
    };
  }

  const roundedAmount = roundUpToTen(params.amount);
  if (roundedAmount < 50 || roundedAmount > currentUser.currentCreditLimit) {
    return {
      ok: false,
      message: `El monto debe estar entre S/ 50 y tu tope vigente de S/ ${currentUser.currentCreditLimit}.`,
    };
  }

  const sec = evaluateLoanSecurityRequirement({
    borrowerName: currentUser.fullName,
    amount: roundedAmount,
    isBridgeLoan: false,
    isLccr: false,
    strictPilotMode: state.strictPilotVideoMode,
    walletRecentlyChanged: false,
    accountFrozen: Boolean(currentUser.accountFrozen),
    dateLabel: new Date().toISOString().slice(0, 10),
    dynamicCode: params.dynamicCode,
  });

  if (sec.blocked) {
    return { ok: false, message: sec.blockReason || "Cuenta congelada preventivamente." };
  }
  if (params.pinEntered.trim() !== currentUser.pin) {
    return {
      ok: false,
      message: "PIN Transaccional incorrecto (en modo demo es 123456). Solicitud rechazada por seguridad.",
    };
  }
  if (sec.requiresVideo5s && !params.videoSentConfirmed) {
    return {
      ok: false,
      message:
        "Confirma que enviaste tu Video-Confirmación de 5 seg por WhatsApp con el código dinámico antes de continuar.",
    };
  }

  const nowIso = new Date().toISOString();

  // Si pertenece a un grupo solidario, pasa primero a Co-Aprobación Solidaria Pre-Desembolso
  if (currentUser.groupId && currentUser.groupCategory) {
    const quorum = evaluateGroupApprovalQuorum(currentUser.groupCategory, 0, false);
    const req: PendingGroupLoanRequest = {
      id: `req-${Date.now()}`,
      requesterId: currentUser.id,
      requesterName: currentUser.fullName,
      groupId: currentUser.groupId,
      groupName: currentUser.groupName || "Grupo Solidario TDY",
      groupCategory: currentUser.groupCategory,
      amount: roundedAmount,
      temRate: currentUser.currentTem,
      requiresVideo5s: sec.requiresVideo5s,
      dynamicVideoCode: params.dynamicCode,
      approverIds: [],
      createdAt: nowIso.slice(0, 16).replace("T", " "),
      status: "PENDIENTE_APROBACION",
    };

    const nextState: TdyAppState = {
      ...state,
      pendingGroupLoanRequests: [req, ...(state.pendingGroupLoanRequests || [])],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: req.createdAt,
          actorName: currentUser.fullName,
          eventType: "SOLICITUD_COAPROBACION_GRUPAL",
          summary: `Solicitud S/ ${roundedAmount} verificada con PIN${sec.requiresVideo5s ? ` + Video 5s (código ${params.dynamicCode})` : ""}. Pendiente ${quorum.requiredApprovals} aprobación(es) solidaria(s) (${quorum.ruleLabel}).`,
          hash: generateAuditHash(`${req.id}|${params.dynamicCode}|${roundedAmount}`),
        },
        ...state.auditLogs,
      ],
    };

    return {
      ok: true,
      message: `Solicitud por S/ ${roundedAmount} enviada a Co-Aprobación Solidaria (${quorum.ruleLabel}). Avisa a tu grupo por WhatsApp para que la aprueben.`,
      nextState,
    };
  }

  // Fallback si no tiene grupo asignado
  const summary = generateLoanSummarySheet(
    roundedAmount,
    currentUser.currentTem,
    currentUser.paymentFrequency
  );
  const due = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const newLoan: LoanRecord = {
    id: `ln-${Date.now()}`,
    borrowerId: currentUser.id,
    borrowerName: currentUser.fullName,
    groupId: currentUser.groupId,
    principalAmount: summary.principal,
    temRate: summary.tem,
    moratoryTemRate: BCRP_MAX_MORATORY_TEM,
    graceDays: 1,
    paymentFrequency: currentUser.paymentFrequency,
    disbursedDate: nowIso.slice(0, 10),
    dueDate: due,
    elapsedDays: 1,
    daysLate: 0,
    paidAmount: 0,
    status: "VIGENTE",
    isLccr: false,
    summarySheetHash: summary.auditHash,
    videoProofCode: sec.requiresVideo5s ? params.dynamicCode : undefined,
    videoStorageRef: sec.requiresVideo5s
      ? `TDY_Videos_Confirmacion/Vigentes/ln__${nowIso.slice(0, 10)}__${currentUser.dni}.mp4`
      : undefined,
    videoPurged: false,
  };

  return {
    ok: true,
    message: `Desembolso de S/ ${summary.principal} verificado y aprobado (${summary.auditHash}).`,
    nextState: {
      ...state,
      loans: [newLoan, ...state.loans],
    },
  };
}

export function applyApproveGroupLoan(
  state: TdyAppState,
  approverUser: TdyUserProfile,
  requestId: string
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const req = (state.pendingGroupLoanRequests || []).find((r) => r.id === requestId);
  if (!req || req.status === "APROBADO_DESEMBOLSADO") {
    return { ok: false, message: "Esta solicitud ya fue aprobada." };
  }

  const nextApprovers = Array.from(new Set([...req.approverIds, approverUser.id]));
  const quorum = evaluateGroupApprovalQuorum(req.groupCategory, nextApprovers.length, false);
  const nowIso = new Date().toISOString();

  let addedLoans: LoanRecord[] = [];
  if (quorum.isApproved) {
    const requester = state.users.find((u) => u.id === req.requesterId);
    const freq = requester?.paymentFrequency || "SEMANAL";
    const summary = generateLoanSummarySheet(req.amount, req.temRate, freq);
    const due = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    addedLoans = [
      {
        id: `ln-coap-${Date.now()}`,
        borrowerId: req.requesterId,
        borrowerName: req.requesterName,
        groupId: req.groupId,
        principalAmount: summary.principal,
        temRate: summary.tem,
        moratoryTemRate: BCRP_MAX_MORATORY_TEM,
        graceDays: 1,
        paymentFrequency: freq,
        disbursedDate: nowIso.slice(0, 10),
        dueDate: due,
        elapsedDays: 1,
        daysLate: 0,
        paidAmount: 0,
        status: "VIGENTE",
        isLccr: false,
        summarySheetHash: summary.auditHash,
        videoProofCode: req.requiresVideo5s ? req.dynamicVideoCode : undefined,
        videoStorageRef: req.requiresVideo5s
          ? `TDY_Videos_Confirmacion/Vigentes/ln-coap__${nowIso.slice(0, 10)}__${requester?.dni || "00000000"}.mp4`
          : undefined,
        videoPurged: false,
      },
    ];
  }

  const nextState: TdyAppState = {
    ...state,
    pendingGroupLoanRequests: (state.pendingGroupLoanRequests || []).map((r) =>
      r.id === requestId
        ? {
            ...r,
            approverIds: nextApprovers,
            status: quorum.isApproved ? "APROBADO_DESEMBOLSADO" : "PENDIENTE_APROBACION",
          }
        : r
    ),
    loans: [...addedLoans, ...state.loans],
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowIso.slice(0, 16).replace("T", " "),
        actorName: approverUser.fullName,
        eventType: quorum.isApproved
          ? "COAPROBACION_COMPLETA_DESEMBOLSO"
          : "VOTO_COAPROBACION_REGISTRADO",
        summary: quorum.isApproved
          ? `Quórum alcanzado (${nextApprovers.length}/${quorum.requiredApprovals}) para préstamo de ${req.requesterName} por S/ ${req.amount}. Desembolso habilitado.`
          : `Voto solidario registrado (${nextApprovers.length}/${quorum.requiredApprovals}) para solicitud de ${req.requesterName}.`,
        hash: generateAuditHash(`${requestId}|${approverUser.id}|${nextApprovers.length}`),
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: quorum.isApproved
      ? `¡Quórum solidario alcanzado (${nextApprovers.length}/${quorum.requiredApprovals})! El préstamo de S/ ${req.amount} para ${req.requesterName} fue aprobado y desembolsado.`
      : `Aprobación registrada (${nextApprovers.length}/${quorum.requiredApprovals}). Falta(n) ${quorum.pendingCount} compañero(s).`,
    nextState,
  };
}

export function applyRejectGroupLoan(
  state: TdyAppState,
  reviewerUser: TdyUserProfile,
  requestId: string
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const req = (state.pendingGroupLoanRequests || []).find((r) => r.id === requestId);
  if (!req || req.status !== "PENDIENTE_APROBACION") {
    return { ok: false, message: "Esta solicitud ya fue atendida." };
  }

  const nowIso = new Date().toISOString();
  const auditHash = generateAuditHash(`REJECT|${requestId}|${reviewerUser.id}|${nowIso}`);

  const nextState: TdyAppState = {
    ...state,
    pendingGroupLoanRequests: (state.pendingGroupLoanRequests || []).map((r) =>
      r.id === requestId ? { ...r, status: "RECHAZADO_POR_GRUPO" } : r
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowIso.slice(0, 16).replace("T", " "),
        actorName: reviewerUser.fullName,
        eventType: "SOLICITUD_NO_APROBADA_POR_GRUPO",
        summary: `${reviewerUser.fullName} marcó NO APROBAR la solicitud de ${req.requesterName} por S/ ${req.amount} en "${req.groupName}". Desembolso detenido preventivamente.`,
        hash: auditHash,
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: `Solicitud de ${req.requesterName} (S/ ${req.amount}) marcada como No aprobada. El desembolso quedó detenido.`,
    nextState,
  };
}

export function applyResolveGroupPeerAlert(
  state: TdyAppState,
  rescuerUser: TdyUserProfile,
  alertId: string,
  modality: "RESCATE_AMISTOSO" | "PAGO_LIBERADOR_CON_REPORTE"
): { ok: boolean; message: string; nextState?: TdyAppState } {
  const alert = (state.groupPeerAlerts || []).find((a) => a.id === alertId);
  if (!alert || alert.status !== "ACTIVA") {
    return { ok: false, message: "Esta alerta grupal ya fue atendida." };
  }

  const nowIso = new Date().toISOString();
  const auditHash = generateAuditHash(`${alertId}|${modality}|${rescuerUser.dni}|${nowIso}`);

  if (modality === "RESCATE_AMISTOSO") {
    const elig = evaluateFriendlyRescueEligibility(alert.friendlyRescuesUsedThisCycle);
    if (!elig.allowed) {
      return { ok: false, message: elig.reason };
    }

    const nextState: TdyAppState = {
      ...state,
      groupPeerAlerts: (state.groupPeerAlerts || []).map((a) =>
        a.id === alertId
          ? {
              ...a,
              status: "RESCATE_AMISTOSO",
              friendlyRescuesUsedThisCycle: a.friendlyRescuesUsedThisCycle + 1,
              resolvedByName: rescuerUser.fullName,
              resolvedHash: auditHash,
            }
          : a
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: nowIso.slice(0, 16).replace("T", " "),
          actorName: rescuerUser.fullName,
          eventType: "RESCATE_SOLIDARIO_AMISTOSO",
          summary: `${rescuerUser.fullName} cubrió S/ ${alert.overdueAmountSoles.toFixed(2)} de ${alert.peerName} como apoyo solidario amistoso. El grupo conserva 100% de su tasa, puntos y ranking.`,
          hash: auditHash,
        },
        ...state.auditLogs,
      ],
    };

    return {
      ok: true,
      message: `Rescate Solidario Amistoso registrado (${auditHash}). Cubriste S/ ${alert.overdueAmountSoles.toFixed(2)} y el grupo conserva intactos su tasa y beneficios.`,
      nextState,
    };
  }

  // Modalidad B: Pago Liberador con Reporte de Mora y Desvinculación (Subrogación Art. 1260 C.C.)
  const wasDupla =
    alert.groupCategory === "DUPLA_SOLIDARIA" || alert.groupCategory === "DUPLA_VIP";
  const evalLib = evaluateLiberatingPaymentWithReport(0, alert.overdueAmountSoles, wasDupla);
  const shieldUntil = calculateHistoryShieldExpiration(nowIso.slice(0, 10));

  const nextState: TdyAppState = {
    ...state,
    groupPeerAlerts: (state.groupPeerAlerts || []).map((a) =>
      a.id === alertId
        ? {
            ...a,
            status: "PAGO_LIBERADOR_REPORTADO",
            resolvedByName: rescuerUser.fullName,
            resolvedHash: auditHash,
          }
        : a
    ),
    users: state.users.map((u) => {
      if (u.id === rescuerUser.id) {
        return {
          ...u,
          rewardPoints: u.rewardPoints + evalLib.rescuersIntegrityBonusPoints,
          creditStatus: wasDupla ? "MIEMBRO_DUPLA_DISUELTA" : u.creditStatus,
          historyShieldExpiresAt: wasDupla ? shieldUntil : u.historyShieldExpiresAt,
        };
      }
      if (u.id === alert.peerUserId) {
        return {
          ...u,
          creditStatus: evalLib.defaulterNextStatus,
          incidencesCount: evalLib.defaulterNextIncidences,
          blockedBySubrogationSoles: evalLib.subrogationDebtToRescuers,
        };
      }
      return u;
    }),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowIso.slice(0, 16).replace("T", " "),
        actorName: rescuerUser.fullName,
        eventType: "PAGO_LIBERADOR_SUBROGACION_ART1260",
        summary: `${rescuerUser.fullName} pagó S/ ${alert.overdueAmountSoles.toFixed(2)} y reportó mora de ${alert.peerName}. Rescatador conserva beneficios +100 pts Integridad y se desvincula; moroso pasa a ${evalLib.defaulterNextStatus} bloqueado hasta reembolsar.`,
        hash: auditHash,
      },
      ...state.auditLogs,
    ],
  };

  return {
    ok: true,
    message: `Pago Liberador y Desvinculación registrados (${auditHash}). Conservas tu nivel y tasa, ganaste +${evalLib.rescuersIntegrityBonusPoints} pts de Integridad y ${alert.peerName} quedó reportado (${evalLib.defaulterNextStatus}) bajo subrogación Art. 1260.`,
    nextState,
  };
}

export function applyPurgeExpiredVideos(
  state: TdyAppState,
  actorName: string
): { purgedCount: number; nextState: TdyAppState } {
  const todayIso = new Date().toISOString().slice(0, 10);
  const toPurgeIds = new Set<string>();

  for (const loan of state.loans) {
    const evalRet = evaluateVideoRetentionStatus({
      hasVideo: Boolean(loan.videoStorageRef),
      alreadyPurged: Boolean(loan.videoPurged),
      loanStatus: loan.status,
      paidDateIso: loan.paidDate,
      retentionDays: state.videoRetentionDays,
      todayIso,
    });
    if (evalRet.canPurgeNow) {
      toPurgeIds.add(loan.id);
    }
  }

  if (toPurgeIds.size === 0) {
    return { purgedCount: 0, nextState: state };
  }

  const nextState: TdyAppState = {
    ...state,
    loans: state.loans.map((l) =>
      toPurgeIds.has(l.id) ? { ...l, videoPurged: true } : l
    ),
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
        actorName,
        eventType: "PURGA_VIDEOS_LEY_29733",
        summary: `Purga automática ejecutada (${state.videoRetentionDays}d): ${toPurgeIds.size} video(s) de préstamos ya pagados eliminados de Google Drive. Se conserva solo Hash Audit Trail.`,
        hash: generateAuditHash(`PURGE|${toPurgeIds.size}|${todayIso}`),
      },
      ...state.auditLogs,
    ],
  };

  return { purgedCount: toPurgeIds.size, nextState };
}
