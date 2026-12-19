import { evaluateIncidenceTransition, roundCurrency } from "./financial-engine";
import type { GroupCategory, LoanRecord, TdyCreditStatus } from "./types";

// ============================================================================
// BLINDAJE ANTIFRAUDE EN 4 CAPAS + RETENCIÓN DE VIDEOS (LEY 29733)
// + CO-APROBACIÓN GRUPAL + ALERTAS TEMPRANAS + RESCATE SOLIDARIO (2 MODALIDADES)
// ============================================================================

export const VIDEO_CONFIRMATION_THRESHOLD_SOLES = 200; // > S/ 200 exige video 5 seg (o siempre en Modo Piloto Estricto)
export const MAX_FRIENDLY_RESCUES_PER_CYCLE = 1; // Máx. 1 rescate amistoso por ciclo de 4 meses por beneficiario
export const INTEGRITY_BONUS_POINTS = 100; // Bono por honrar garantía solidaria en Pago Liberador
export const DEFAULT_VIDEO_RETENTION_DAYS = 60; // Configurable 30 / 60 / 90 días tras pago total
export const MINOR_MIN_AGE = 16;
export const MINOR_MAX_INITIAL_CAP = 400; // Tope prudencial sugerido hasta cumplir 18 años

export interface LoanSecurityCheckInput {
  borrowerName: string;
  amount: number;
  isBridgeLoan: boolean;
  isLccr: boolean;
  strictPilotMode: boolean;
  walletRecentlyChanged: boolean;
  accountFrozen: boolean;
  dateLabel: string;
  dynamicCode: string;
}

export interface LoanSecurityRequirement {
  blocked: boolean;
  blockReason?: string;
  requiresPin: boolean;
  requiresVideo5s: boolean;
  dynamicVideoPhrase: string;
  reason: string;
}

/**
 * Capa 1–4 Antifraude: Determina si la solicitud requiere solo PIN + WA rápido
 * o además Video-Confirmación de 5 seg con código dinámico irrepetible.
 */
export function evaluateLoanSecurityRequirement(
  input: LoanSecurityCheckInput
): LoanSecurityRequirement {
  const dynamicVideoPhrase = `Soy ${input.borrowerName}, hoy ${input.dateLabel}, solicito mi préstamo TDY de S/ ${input.amount}, código ${input.dynamicCode}.`;

  if (input.accountFrozen) {
    return {
      blocked: true,
      blockReason:
        "Cuenta congelada preventivamente (reporte de celular perdido/robado). Contacta al Backoffice TDY para reactivar tras validar tu identidad.",
      requiresPin: true,
      requiresVideo5s: true,
      dynamicVideoPhrase,
      reason: "Bloqueo preventivo activo.",
    };
  }

  const requiresVideo5s =
    input.strictPilotMode ||
    input.amount > VIDEO_CONFIRMATION_THRESHOLD_SOLES ||
    input.isBridgeLoan ||
    input.isLccr ||
    input.walletRecentlyChanged;

  const reason = input.strictPilotMode
    ? "Modo Piloto Estricto activo: se requiere PIN Transaccional + Video-Confirmación de 5 seg con código dinámico."
    : requiresVideo5s
      ? "Monto > S/ 200, operación especial (Puente/LCCR) o cambio de billetera: se requiere PIN + Video-Confirmación de 5 seg con código dinámico."
      : "Monto recurrente ≤ S/ 200 a tu billetera verificada: basta PIN Transaccional + Co-Aprobación Solidaria del grupo.";

  return {
    blocked: false,
    requiresPin: true,
    requiresVideo5s,
    dynamicVideoPhrase,
    reason,
  };
}

/**
 * Política de Retención y Borrado Automático de Videos en Google Drive (Ley 29733 — Minimización de datos).
 */
export type VideoRetentionState =
  | "SIN_VIDEO"
  | "PROTEGIDO_VIGENTE"
  | "BORRADO_PROGRAMADO"
  | "LISTO_PARA_PURGA"
  | "PURGADO_SOLO_HASH";

export interface VideoRetentionAssessment {
  state: VideoRetentionState;
  daysSincePaid: number;
  daysRemainingUntilPurge: number;
  canPurgeNow: boolean;
  label: string;
}

export function evaluateVideoRetentionStatus(params: {
  hasVideo: boolean;
  alreadyPurged: boolean;
  loanStatus: LoanRecord["status"];
  paidDateIso?: string;
  retentionDays: 30 | 60 | 90;
  todayIso: string;
}): VideoRetentionAssessment {
  if (!params.hasVideo) {
    return {
      state: "SIN_VIDEO",
      daysSincePaid: 0,
      daysRemainingUntilPurge: 0,
      canPurgeNow: false,
      label: "Sin video asociado",
    };
  }

  if (params.alreadyPurged) {
    return {
      state: "PURGADO_SOLO_HASH",
      daysSincePaid: params.retentionDays,
      daysRemainingUntilPurge: 0,
      canPurgeNow: false,
      label: "Video purgado (Ley 29733) — Se conserva solo Hash Audit Trail",
    };
  }

  const isClosed = params.loanStatus === "PAGADO" || params.loanStatus === "PREPAGADO";
  if (!isClosed || !params.paidDateIso) {
    return {
      state: "PROTEGIDO_VIGENTE",
      daysSincePaid: 0,
      daysRemainingUntilPurge: params.retentionDays,
      canPurgeNow: false,
      label: "Retención Legal Activa (préstamo vigente o impago — bloqueado contra borrado)",
    };
  }

  const paidMs = new Date(`${params.paidDateIso.slice(0, 10)}T00:00:00Z`).getTime();
  const todayMs = new Date(`${params.todayIso.slice(0, 10)}T00:00:00Z`).getTime();
  const daysSincePaid = Math.max(0, Math.floor((todayMs - paidMs) / (24 * 60 * 60 * 1000)));
  const daysRemaining = Math.max(0, params.retentionDays - daysSincePaid);

  if (daysSincePaid >= params.retentionDays) {
    return {
      state: "LISTO_PARA_PURGA",
      daysSincePaid,
      daysRemainingUntilPurge: 0,
      canPurgeNow: true,
      label: `Listo para borrado automático (${daysSincePaid}d desde pago ≥ ${params.retentionDays}d)`,
    };
  }

  return {
    state: "BORRADO_PROGRAMADO",
    daysSincePaid,
    daysRemainingUntilPurge: daysRemaining,
    canPurgeNow: false,
    label: `Borrado programado en ${daysRemaining} día(s) (plazo ${params.retentionDays}d)`,
  };
}

/**
 * Mecanismo A — Quórum de Co-Aprobación Solidaria Pre-Desembolso (evita cuello de botella en grupos grandes).
 */
export interface GroupQuorumResult {
  requiredApprovals: number;
  peersCount: number;
  isApproved: boolean;
  pendingCount: number;
  ruleLabel: string;
}

export function evaluateGroupApprovalQuorum(
  category: GroupCategory | null,
  currentApprovals: number,
  isBridgeLoan: boolean = false
): GroupQuorumResult {
  if (isBridgeLoan || !category) {
    return {
      requiredApprovals: 0,
      peersCount: 0,
      isApproved: true,
      pendingCount: 0,
      ruleLabel: "Préstamo individual / puente: validado por PIN + Video 5 seg",
    };
  }

  let peersCount = 1;
  let requiredApprovals = 1;
  let ruleLabel = "Dupla Solidaria: 100% (1 de 1 compañero)";

  if (category === "CUARTETO_SOLIDARIO") {
    peersCount = 3;
    requiredApprovals = 2;
    ruleLabel = "Cuarteto Solidario: quórum 2 de 3 compañeros";
  } else if (category === "SEXTETO_SOLIDARIO") {
    peersCount = 5;
    requiredApprovals = 3;
    ruleLabel = "Sexteto Solidario: mayoría 3 de 5 compañeros";
  } else if (category === "OCTETO_CONSOLIDADO") {
    peersCount = 7;
    requiredApprovals = 4;
    ruleLabel = "Octeto Consolidado: mayoría 4 de 7 compañeros";
  } else if (category === "DUPLA_VIP") {
    peersCount = 1;
    requiredApprovals = 1;
    ruleLabel = "Dupla VIP: 100% (1 de 1 compañero)";
  }

  const safeCurrent = Math.max(0, Math.floor(currentApprovals));
  return {
    requiredApprovals,
    peersCount,
    isApproved: safeCurrent >= requiredApprovals,
    pendingCount: Math.max(0, requiredApprovals - safeCurrent),
    ruleLabel,
  };
}

/**
 * Mecanismo B — Alerta Temprana Privada al Grupo ante Atraso (Día de gracia vs. Incidencia activa).
 */
export interface GroupDelayAlertResult {
  level: "SIN_ALERTA" | "ALERTA_DIA_GRACIA" | "INCIDENCIA_ACTIVA";
  notifyGroupPrivately: boolean;
  rescueOptionsEnabled: boolean;
  message: string;
}

export function evaluateGroupDelayAlert(
  daysLate: number,
  graceDays: number = 1
): GroupDelayAlertResult {
  if (daysLate <= 0) {
    return {
      level: "SIN_ALERTA",
      notifyGroupPrivately: false,
      rescueOptionsEnabled: false,
      message: "Pagos al día.",
    };
  }
  if (daysLate <= graceDays) {
    return {
      level: "ALERTA_DIA_GRACIA",
      notifyGroupPrivately: true,
      rescueOptionsEnabled: true,
      message:
        "Alerta solidaria (Día de Gracia): un compañero vence hoy su día de gracia técnico. Contáctalo para apoyarlo antes de que afecte los beneficios del grupo.",
    };
  }
  return {
    level: "INCIDENCIA_ACTIVA",
    notifyGroupPrivately: true,
    rescueOptionsEnabled: true,
    message:
      "Alerta de atraso activa: puedes apoyar mediante Rescate Solidario Amistoso o ejercer Pago Liberador con Reporte de Mora y Desvinculación.",
  };
}

/**
 * Mecanismo C1 — Rescate Solidario Amistoso (máx. 1 por ciclo de 4 meses para evitar abuso).
 */
export function evaluateFriendlyRescueEligibility(
  friendlyRescuesUsedThisCycle: number
): { allowed: boolean; reason: string } {
  if (friendlyRescuesUsedThisCycle >= MAX_FRIENDLY_RESCUES_PER_CYCLE) {
    return {
      allowed: false,
      reason: `Tope alcanzado: máximo ${MAX_FRIENDLY_RESCUES_PER_CYCLE} Rescate Solidario Amistoso por ciclo de 4 meses para este compañero. Si el incumplimiento persiste, usa Pago Liberador con Reporte de Mora.`,
    };
  }
  return {
    allowed: true,
    reason:
      "Elegible para Rescate Solidario Amistoso: el grupo conserva el 100% de sus beneficios, tasa VIP y ranking.",
  };
}

/**
 * Mecanismo C2 — Pago Liberador con Reporte de Mora y Desvinculación (Subrogación Art. 1260 C.C.).
 */
export interface LiberatingRescueResult {
  rescuersKeepAllBenefits: true;
  rescuersIntegrityBonusPoints: number;
  rescuersMoveTo90DayShield: boolean;
  defaulterNextStatus: TdyCreditStatus;
  defaulterNextIncidences: 1 | 2 | 3;
  subrogationDebtToRescuers: number;
  defaulterBlockedUntilReimbursed: true;
  legalBasis: string;
}

export function evaluateLiberatingPaymentWithReport(
  defaulterCurrentIncidences: number,
  amountCoveredSoles: number,
  wasDupla: boolean
): LiberatingRescueResult {
  const transition = evaluateIncidenceTransition(defaulterCurrentIncidences);
  return {
    rescuersKeepAllBenefits: true,
    rescuersIntegrityBonusPoints: INTEGRITY_BONUS_POINTS,
    rescuersMoveTo90DayShield: wasDupla,
    defaulterNextStatus: transition.nextStatus,
    defaulterNextIncidences: transition.nextIncidencesCount,
    subrogationDebtToRescuers: roundCurrency(Math.max(0, amountCoveredSoles)),
    defaulterBlockedUntilReimbursed: true,
    legalBasis:
      "Pago por subrogación legal (Art. 1260 Código Civil Perú): los miembros puntuales conservan nivel/tasa/puntos y se desvinculan; el moroso registra incidencia y queda bloqueado hasta confirmar reembolso a sus ex-compañeros.",
  };
}
