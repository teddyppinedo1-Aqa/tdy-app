import type {
  CycleCode,
  GroupCategory,
  LoanRecord,
  PaymentFrequency,
  PaymentRecord,
  PocReincorporationOption,
  RankingGroupEntry,
  TdyCreditStatus,
  TdyUserProfile,
  VipAmbassadorTier,
  WalletProvider,
} from "./types";

// ============================================================================
// CONSTANTES LEGALES Y PARAMÉTRICAS DE TDY (PERÚ — BCRP / LEY 31143)
// ============================================================================
export const BCRP_MAX_TEM = 0.0648; // 6.48% TEM tope legal compensatorio
export const BCRP_MAX_MORATORY_TEM = 0.0097; // <= 15% del tope legal BCRP (mora legal, prohíbe usura)
export const VIP_MIN_TEM = 0.05; // 5.00% TEM piso mínimo VIP
export const VIP_DISCOUNT_STEP = 0.005; // -0.5% TEM por ciclo de 4 meses puntual
export const VIP_SURCHARGE_STEP = 0.005; // +0.5% TEM por dupla morosa avalada
export const MIN_LOAN_AMOUNT = 50;
export const STANDARD_MAX_LOAN_CAP = 500; // Techo estándar Años 1-2 (amplía base y reduce concentración)
export const MINOR_STUDENT_MAX_CAP = 300; // Techo prudencial estudiantes menores (16-17 años con Padre/Tutor Legal)
export const PILOT_SEED_CAPITAL_SOLES = 1000; // Micro-piloto inicial: 20 clientes x S/ 50
export const VIP_FUND_CONCENTRATION_RATIO = 0.1; // Candado CFO: préstamo VIP > S/ 500 <= 10% del fondo activo
export const POC_BASE_LIMIT = 50;
export const MAX_VIP_OWN_LIMIT = 1000;
export const MAX_LCCR_VIP_AMOUNT = 1050;
export const DEFAULT_GRACE_DAYS = 1; // 1 día de gracia técnico (Yape/Plin/conectividad Iquitos)
export const RAFFLE_MIN_ACTIVE_GROUPS_EXCLUSIVE = 10; // Debe superar (> 10) grupos activos
export const GOTA_A_GOTA_BENCHMARK_TEM = 0.2; // 20% mensual informal (referencia de impacto social)
export const VIP_MAX_ACTIVE_POCS = 1;
export const VIP_MAX_ACTIVE_MENTORED_DUPLAS = 2; // Base Embajador Bronce (escala a 4 en Plata y 6 en Oro)

/**
 * Escalera Estándar v2.0 (6 ciclos puntuales: S/ 50 -> S/ 500, tasa 6.48% -> piso 5.00% TEM).
 */
export const STANDARD_PILOT_LADDER = [
  { cycle: 1, maxCap: 50, tem: 0.0648, label: "Ciclo 1" },
  { cycle: 2, maxCap: 100, tem: 0.0618, label: "Ciclo 2" },
  { cycle: 3, maxCap: 160, tem: 0.0588, label: "Ciclo 3" },
  { cycle: 4, maxCap: 250, tem: 0.0558, label: "Ciclo 4" },
  { cycle: 5, maxCap: 370, tem: 0.0528, label: "Ciclo 5" },
  { cycle: 6, maxCap: 500, tem: 0.05, label: "Ciclo 6 (Máx. estándar)" },
] as const;

// Reglas S1-S4: Protección al Miembro Activo de Dupla Disuelta (Buen Pagador)
export const HISTORY_SHIELD_DAYS = 90; // S1: Blindaje de historial, ciclo y cupo por 90 días
export const BRIDGE_LOAN_MIN_PUNCTUAL_CYCLES = 1; // S3: >= 1 ciclo completo (4 meses) puntual
export const BRIDGE_LOAN_STANDARD_RATIO = 0.8; // S3: 80% cupo vigente redondeado a decena superior (100% VIP)
export const NEW_CLIENT_MENTOR_BONUS_POINTS = 100; // S2: Puntos extra por formar dupla con Cliente Nuevo

export interface CycleProgressionDefinition {
  code: CycleCode;
  label: string;
  category: GroupCategory;
  membersCount: number;
  monthlyCaps: [number, number, number, number];
  baseTem: number;
  nextCycleCode: CycleCode | null;
  ascendLabel: string;
}

/**
 * Redondeo estricto a la decena superior (Math.ceil(valor / 10) * 10).
 * REGLA LEGAL PERÚ: Se aplica EXCLUSIVAMENTE a límites/cupos de préstamo,
 * jamás a intereses ni cuotas (para nunca vulnerar el tope legal de 6.48% TEM).
 */
export function roundUpToTen(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return MIN_LOAN_AMOUNT;
  return Math.ceil(value / 10) * 10;
}

/**
 * Calcula una progresión lineal de 4 meses redondeada a la decena superior.
 */
export function buildRoundedProgression(startCap: number, endCap: number): [number, number, number, number] {
  const step = (endCap - startCap) / 3;
  return [
    roundUpToTen(startCap),
    roundUpToTen(startCap + step),
    roundUpToTen(startCap + step * 2),
    roundUpToTen(endCap),
  ];
}

/**
 * Tabla Exacta de Progresión de TDY v2.0 (6 niveles: techo estándar S/ 500 y piso inamovible 5.00% TEM).
 * Cada valor intermedio coincide con Math.ceil(x / 10) * 10.
 */
export const PROGRESSION_TABLE: Record<CycleCode, CycleProgressionDefinition> = {
  CICLO_1_DUPLA: {
    code: "CICLO_1_DUPLA",
    label: "Nivel 1 — Grupo Inicial (hasta S/ 100)",
    category: "DUPLA_SOLIDARIA",
    membersCount: 2,
    monthlyCaps: buildRoundedProgression(50, 100), // [50, 70, 90, 100]
    baseTem: 0.0648,
    nextCycleCode: "CICLO_2_CUARTETO",
    ascendLabel: "Subir a Nivel 2 (hasta S/ 160 • 6.18% TEM)",
  },
  CICLO_2_CUARTETO: {
    code: "CICLO_2_CUARTETO",
    label: "Nivel 2 — Grupo Consolidado (hasta S/ 160)",
    category: "CUARTETO_SOLIDARIO",
    membersCount: 4,
    monthlyCaps: buildRoundedProgression(100, 160), // [100, 120, 140, 160]
    baseTem: 0.0618,
    nextCycleCode: "CICLO_3A_SEXTETO_NUEVA",
    ascendLabel: "Subir a Nivel 3 (hasta S/ 250 • 5.88% TEM)",
  },
  CICLO_3A_SEXTETO_NUEVA: {
    code: "CICLO_3A_SEXTETO_NUEVA",
    label: "Nivel 3 — Grupo en Crecimiento (hasta S/ 250)",
    category: "SEXTETO_SOLIDARIO",
    membersCount: 6,
    monthlyCaps: buildRoundedProgression(160, 250), // [160, 190, 220, 250]
    baseTem: 0.0588,
    nextCycleCode: "CICLO_3B_SEXTETO_OCTETO",
    ascendLabel: "Subir a Nivel 4 (hasta S/ 370 • 5.58% TEM)",
  },
  CICLO_3B_SEXTETO_OCTETO: {
    code: "CICLO_3B_SEXTETO_OCTETO",
    label: "Nivel 4 — Grupo Avanzado (hasta S/ 370)",
    category: "SEXTETO_SOLIDARIO",
    membersCount: 8,
    monthlyCaps: buildRoundedProgression(250, 370), // [250, 290, 330, 370]
    baseTem: 0.0558,
    nextCycleCode: "CICLO_4_OCTETO",
    ascendLabel: "Subir a Nivel 5 (hasta S/ 500 • 5.28% TEM)",
  },
  CICLO_4_OCTETO: {
    code: "CICLO_4_OCTETO",
    label: "Nivel 5 — Tope Estándar (hasta S/ 500)",
    category: "OCTETO_CONSOLIDADO",
    membersCount: 8,
    monthlyCaps: buildRoundedProgression(370, 500), // [370, 420, 460, 500]
    baseTem: 0.0528,
    nextCycleCode: "FASE_FINAL_VIP",
    ascendLabel: "Graduarse a Embajador VIP (tasa mínima 5.00% TEM)",
  },
  FASE_FINAL_VIP: {
    code: "FASE_FINAL_VIP",
    label: "Nivel 6 — Embajador VIP (5.00% TEM piso)",
    category: "DUPLA_VIP",
    membersCount: 2,
    monthlyCaps: [500, 600, 750, 1000],
    baseTem: VIP_MIN_TEM,
    nextCycleCode: null,
    ascendLabel: "Desbloquear Embajador Plata/Oro guiando duplas puntuales",
  },
};

export function getCycleCap(cycleCode: CycleCode, month: 1 | 2 | 3 | 4): number {
  return PROGRESSION_TABLE[cycleCode].monthlyCaps[month - 1];
}

/**
 * Sanitiza cualquier tasa TEM para garantizar legalmente que jamás supere el tope BCRP (6.48%).
 */
export function clampLegalTem(tem: number): number {
  if (!Number.isFinite(tem)) return BCRP_MAX_TEM;
  const bounded = Math.min(BCRP_MAX_TEM, Math.max(VIP_MIN_TEM, tem));
  return Number(bounded.toFixed(4));
}

/**
 * Tasa Efectiva Diaria (TED) equivalente a una TEM (convención bancaria 30 días / mes).
 */
export function calculateDailyEffectiveRate(tem: number): number {
  const safeTem = clampLegalTem(tem);
  return Math.pow(1 + safeTem, 1 / 30) - 1;
}

/**
 * Tasa Efectiva Anual (TEA) equivalente a una TEM para la Hoja Resumen Pre-Desembolso.
 */
export function calculateAnnualEffectiveRate(tem: number): number {
  const safeTem = clampLegalTem(tem);
  return Number((Math.pow(1 + safeTem, 12) - 1).toFixed(4));
}

export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Cálculo de Prepago Anticipado sin penalidad (interés efectivo proporcional a días reales).
 */
export interface PrepaymentQuote {
  principal: number;
  elapsedDays: number;
  effectiveTem: number;
  proportionalInterest: number;
  fullMonthInterest: number;
  interestSaved: number;
  totalToPayToday: number;
  penaltyFee: 0;
}

export function calculatePrepaymentQuote(
  principal: number,
  tem: number,
  elapsedDays: number
): PrepaymentQuote {
  const safePrincipal = Math.max(MIN_LOAN_AMOUNT, principal);
  const safeTem = clampLegalTem(tem);
  const clampedDays = Math.min(30, Math.max(1, Math.floor(elapsedDays)));
  const ted = calculateDailyEffectiveRate(safeTem);

  const proportionalInterest = roundCurrency(
    safePrincipal * (Math.pow(1 + ted, clampedDays) - 1)
  );
  const fullMonthInterest = roundCurrency(safePrincipal * safeTem);
  const interestSaved = roundCurrency(Math.max(0, fullMonthInterest - proportionalInterest));

  return {
    principal: roundCurrency(safePrincipal),
    elapsedDays: clampedDays,
    effectiveTem: safeTem,
    proportionalInterest,
    fullMonthInterest,
    interestSaved,
    totalToPayToday: roundCurrency(safePrincipal + proportionalInterest),
    penaltyFee: 0,
  };
}

/**
 * Cálculo de atraso y mora estrictamente legal en Perú (Ley 31143 / BCRP):
 * - 1 día de gracia técnico: S/ 0 mora y sin incidencia formal.
 * - Desde día 2: interés compensatorio diario + interés moratorio tope BCRP (<= 0.97% TEM)
 *   + pérdida inmediata de beneficios y reinicio grupal a 6.48% TEM.
 */
export interface LateChargeAssessment {
  daysLate: number;
  graceDays: number;
  inGracePeriod: boolean;
  billableLateDays: number;
  compensatoryLateInterest: number;
  moratoryLegalInterest: number;
  totalLateCharge: number;
  triggersIncidence: boolean;
  resetsGroupTemToMax: boolean;
  effectiveMoratoryTem: number;
}

export function calculateLateCharges(
  overduePrincipal: number,
  compensatoryTem: number,
  daysLate: number,
  graceDays: number = DEFAULT_GRACE_DAYS,
  moratoryTem: number = BCRP_MAX_MORATORY_TEM
): LateChargeAssessment {
  const safeDaysLate = Math.max(0, Math.floor(daysLate));
  const safeGrace = Math.max(0, Math.floor(graceDays));
  const safeCompTem = clampLegalTem(compensatoryTem);
  const safeMoratoryTem = Math.min(BCRP_MAX_MORATORY_TEM, Math.max(0, moratoryTem));

  if (safeDaysLate === 0) {
    return {
      daysLate: 0,
      graceDays: safeGrace,
      inGracePeriod: false,
      billableLateDays: 0,
      compensatoryLateInterest: 0,
      moratoryLegalInterest: 0,
      totalLateCharge: 0,
      triggersIncidence: false,
      resetsGroupTemToMax: false,
      effectiveMoratoryTem: safeMoratoryTem,
    };
  }

  if (safeDaysLate <= safeGrace) {
    return {
      daysLate: safeDaysLate,
      graceDays: safeGrace,
      inGracePeriod: true,
      billableLateDays: 0,
      compensatoryLateInterest: 0,
      moratoryLegalInterest: 0,
      totalLateCharge: 0,
      triggersIncidence: false,
      resetsGroupTemToMax: false,
      effectiveMoratoryTem: safeMoratoryTem,
    };
  }

  const billableLateDays = safeDaysLate - safeGrace;
  const compTed = calculateDailyEffectiveRate(safeCompTem);
  const moraTed = Math.pow(1 + safeMoratoryTem, 1 / 30) - 1;

  const compensatoryLateInterest = roundCurrency(
    overduePrincipal * (Math.pow(1 + compTed, billableLateDays) - 1)
  );
  const moratoryLegalInterest = roundCurrency(
    overduePrincipal * (Math.pow(1 + moraTed, billableLateDays) - 1)
  );

  return {
    daysLate: safeDaysLate,
    graceDays: safeGrace,
    inGracePeriod: false,
    billableLateDays,
    compensatoryLateInterest,
    moratoryLegalInterest,
    totalLateCharge: roundCurrency(compensatoryLateInterest + moratoryLegalInterest),
    triggersIncidence: true,
    resetsGroupTemToMax: true,
    effectiveMoratoryTem: safeMoratoryTem,
  };
}

/**
 * Hoja Resumen Pre-Desembolso (Transparencia Perú / Indecopi).
 */
export interface LoanSummarySheet {
  principal: number;
  tem: number;
  tea: number;
  moratoryTemCap: number;
  graceDays: number;
  frequency: PaymentFrequency;
  installmentsCount: number;
  installmentAmount: number;
  totalInterest: number;
  totalRepayment: number;
  gotaAGotaInterestEquivalent: number;
  savingsVsGotaAGota: number;
  auditHash: string;
}

export function generateLoanSummarySheet(
  principal: number,
  tem: number,
  frequency: PaymentFrequency
): LoanSummarySheet {
  const safePrincipal = Math.max(MIN_LOAN_AMOUNT, roundUpToTen(principal));
  const safeTem = clampLegalTem(tem);
  const tea = calculateAnnualEffectiveRate(safeTem);
  const totalInterest = roundCurrency(safePrincipal * safeTem);
  const totalRepayment = roundCurrency(safePrincipal + totalInterest);
  const installmentsCount = frequency === "SEMANAL" ? 4 : frequency === "QUINCENAL" ? 2 : 1;
  const installmentAmount = roundCurrency(totalRepayment / installmentsCount);

  const gotaAGotaInterestEquivalent = roundCurrency(safePrincipal * GOTA_A_GOTA_BENCHMARK_TEM);
  const savingsVsGotaAGota = roundCurrency(Math.max(0, gotaAGotaInterestEquivalent - totalInterest));

  const rawFingerprint = `${safePrincipal}|${safeTem}|${frequency}|${totalRepayment}|BCRP648`;
  let hashVal = 0;
  for (let i = 0; i < rawFingerprint.length; i++) {
    hashVal = (hashVal * 31 + rawFingerprint.charCodeAt(i)) >>> 0;
  }
  const auditHash = `TDY-HR-${hashVal.toString(16).toUpperCase().padStart(8, "0")}`;

  return {
    principal: safePrincipal,
    tem: safeTem,
    tea,
    moratoryTemCap: BCRP_MAX_MORATORY_TEM,
    graceDays: DEFAULT_GRACE_DAYS,
    frequency,
    installmentsCount,
    installmentAmount,
    totalInterest,
    totalRepayment,
    gotaAGotaInterestEquivalent,
    savingsVsGotaAGota,
    auditHash,
  };
}

/**
 * Motor de Línea de Crédito Consolidada con Respaldo (LCCR) para 1.ª Incidencia (POC).
 */
export interface LccrCalculationResult {
  option: PocReincorporationOption;
  guarantorOwnLimit: number;
  pocBaseLimit: number;
  totalLccrAmount: number;
  doublePointsEligible: boolean;
  legalNote: string;
}

export function calculateLCCR(
  option: PocReincorporationOption,
  guarantorOwnLimit: number
): LccrCalculationResult {
  const roundedGuarantor = roundUpToTen(Math.max(MIN_LOAN_AMOUNT, guarantorOwnLimit));

  if (option === "OPCION_A_CLIENTE_NUEVO") {
    return {
      option,
      guarantorOwnLimit: MIN_LOAN_AMOUNT,
      pocBaseLimit: POC_BASE_LIMIT,
      totalLccrAmount: 100,
      doublePointsEligible: false,
      legalNote:
        "Desembolso único de S/ 100 a nombre del Cliente Nuevo (Titular Garante). Acuerdo interno voluntario; si cumplen, el Cliente Nuevo avanza normalmente sin sanción.",
    };
  }

  if (option === "OPCION_B_DUPLA_DISUELTA") {
    const cappedGuarantor = Math.min(MAX_VIP_OWN_LIMIT, roundedGuarantor);
    const total = roundUpToTen(cappedGuarantor + POC_BASE_LIMIT);
    return {
      option,
      guarantorOwnLimit: cappedGuarantor,
      pocBaseLimit: POC_BASE_LIMIT,
      totalLccrAmount: total,
      doublePointsEligible: false,
      legalNote: `Desembolso único de S/ ${total} a nombre del Miembro Activo de Dupla Disuelta (Titular Garante). Su progresión continúa intacta al pagar puntual.`,
    };
  }

  // Opción C — Apadrinamiento por Cliente VIP (Recomendada)
  const cappedVip = Math.min(MAX_VIP_OWN_LIMIT, roundedGuarantor);
  const totalVipLccr = Math.min(MAX_LCCR_VIP_AMOUNT, roundUpToTen(cappedVip + POC_BASE_LIMIT));
  return {
    option,
    guarantorOwnLimit: cappedVip,
    pocBaseLimit: POC_BASE_LIMIT,
    totalLccrAmount: totalVipLccr,
    doublePointsEligible: true,
    legalNote: `Desembolso único de S/ ${totalVipLccr} (máx. S/ 1,050) al Cliente VIP (Titular Garante). Al completar 4 meses puntuales con conformidad interna, el VIP recibe DOBLE puntaje para el Sorteo Top 10%.`,
  };
}

/**
 * Transiciones oficiales de incidencias (1.ª POC, 2.ª PTS, 3.ª CII).
 */
export interface IncidenceTransitionResult {
  nextIncidencesCount: 1 | 2 | 3;
  nextStatus: TdyCreditStatus;
  frozenCap: number;
  requiresDualGuarantorGroup: boolean;
  permanentBan: boolean;
  guarantorDuplaRepeatsCycle1: boolean;
  description: string;
}

export function evaluateIncidenceTransition(currentIncidences: number): IncidenceTransitionResult {
  const nextCount = Math.min(3, Math.max(1, currentIncidences + 1)) as 1 | 2 | 3;

  if (nextCount === 1) {
    return {
      nextIncidencesCount: 1,
      nextStatus: "POC",
      frozenCap: POC_BASE_LIMIT,
      requiresDualGuarantorGroup: false,
      permanentBan: false,
      guarantorDuplaRepeatsCycle1: false,
      description:
        "1.ª Incidencia: Pasa a Participante en Observación Crediticia (POC). Al liquidar deuda, elige Opción A, B o C con Línea Consolidada (LCCR) por 4 meses congelado en S/ 50.",
    };
  }

  if (nextCount === 2) {
    return {
      nextIncidencesCount: 2,
      nextStatus: "PTS",
      frozenCap: POC_BASE_LIMIT,
      requiresDualGuarantorGroup: true,
      permanentBan: false,
      guarantorDuplaRepeatsCycle1: false,
      description:
        "2.ª Incidencia: Pasa a Participante bajo Tutela Solidaria (PTS). Retrocede a Ciclo 1 congelado en S/ 50 durante 4 meses bajo vigilancia obligatoria de una Dupla Inicial aval.",
    };
  }

  return {
    nextIncidencesCount: 3,
    nextStatus: "CII",
    frozenCap: 0,
    requiresDualGuarantorGroup: false,
    permanentBan: true,
    guarantorDuplaRepeatsCycle1: true,
    description:
      "3.ª Incidencia: Pasa a Cuenta Inhabilitada por Incumplimiento (CII). Retiro definitivo de TDY; la Dupla Aval de 2.ª incidencia repite un nuevo Ciclo 1 completo.",
  };
}

/**
 * Tasa VIP tras ciclos puntuales (-0.5% hasta piso 5.00% TEM) y recargos por Mentoría VIP (+0.5% por dupla morosa, tope legal 6.48% TEM).
 */
export function calculateVipTemRate(
  punctualVipCycles: number,
  defaultedMentoredDuplas: number,
  hadOwnGroupDefault: boolean = false
): number {
  if (hadOwnGroupDefault) return BCRP_MAX_TEM;
  const discount = Math.max(0, punctualVipCycles) * VIP_DISCOUNT_STEP;
  const discountedRate = Math.max(VIP_MIN_TEM, BCRP_MAX_TEM - discount);
  const surcharge = Math.max(0, defaultedMentoredDuplas) * VIP_SURCHARGE_STEP;
  return clampLegalTem(discountedRate + surcharge);
}

/**
 * Escalera de Embajadores VIP (Bronce / Plata / Oro) con 2 candados CFO:
 * 1) Regla del 10% del fondo activo: ningún préstamo VIP > S/ 500 puede superar el 10% del capital total.
 * 2) Congelamiento por mora de ahijado: si hay una dupla avalada morosa, vuelve temporalmente a 2 cupos.
 */
export interface VipAmbassadorEvaluation {
  tier: VipAmbassadorTier;
  tierLabel: string;
  nominalMaxActiveDuplas: number;
  effectiveMaxActiveDuplas: number;
  extraSlotsFrozen: boolean;
  nominalCreditCap: number;
  effectiveCreditCap: number;
  fundConcentrationGuardActive: boolean;
  temRate: number;
  bonusPointsPerGraduatedDupla: number;
  note: string;
}

export function evaluateVipAmbassadorTier(
  graduatedMentoredDuplas: number,
  defaultedMentoredDuplas: number = 0,
  activeFundCapitalSoles: number = PILOT_SEED_CAPITAL_SOLES
): VipAmbassadorEvaluation {
  const safeGraduated = Math.max(0, Math.floor(graduatedMentoredDuplas));
  const safeDefaulted = Math.max(0, Math.floor(defaultedMentoredDuplas));
  const safeFund = Math.max(0, activeFundCapitalSoles);

  let tier: VipAmbassadorTier = "BRONCE";
  let tierLabel = "Embajador Bronce";
  let nominalMaxActiveDuplas = 2;
  let nominalCreditCap = 600;
  let bonusPointsPerGraduatedDupla = 120;

  if (safeGraduated >= 4) {
    tier = "ORO";
    tierLabel = "Embajador Oro";
    nominalMaxActiveDuplas = 6;
    nominalCreditCap = 1000;
    bonusPointsPerGraduatedDupla = 200;
  } else if (safeGraduated >= 2) {
    tier = "PLATA";
    tierLabel = "Embajador Plata";
    nominalMaxActiveDuplas = 4;
    nominalCreditCap = 750;
    bonusPointsPerGraduatedDupla = 150;
  }

  const extraSlotsFrozen = safeDefaulted > 0;
  const effectiveMaxActiveDuplas = extraSlotsFrozen
    ? VIP_MAX_ACTIVE_MENTORED_DUPLAS
    : nominalMaxActiveDuplas;

  const maxAllowedByFund = Math.floor((safeFund * VIP_FUND_CONCENTRATION_RATIO) / 10) * 10;
  const effectiveCreditCap =
    maxAllowedByFund >= STANDARD_MAX_LOAN_CAP
      ? Math.min(nominalCreditCap, maxAllowedByFund)
      : STANDARD_MAX_LOAN_CAP;
  const fundConcentrationGuardActive = effectiveCreditCap < nominalCreditCap;

  const note = extraSlotsFrozen
    ? `Cupos extra pausados temporalmente (máx. 2 duplas) por mora pendiente en dupla avalada.`
    : fundConcentrationGuardActive
      ? `${tierLabel}: cupo VIP ajustado a S/ ${effectiveCreditCap} por protección del 10% del fondo activo (S/ ${safeFund}).`
      : `${tierLabel}: hasta ${effectiveMaxActiveDuplas} duplas activas (+ 1 POC) y cupo de S/ ${effectiveCreditCap} al piso mínimo 5.00% TEM.`;

  return {
    tier,
    tierLabel,
    nominalMaxActiveDuplas,
    effectiveMaxActiveDuplas,
    extraSlotsFrozen,
    nominalCreditCap,
    effectiveCreditCap,
    fundConcentrationGuardActive,
    temRate: VIP_MIN_TEM,
    bonusPointsPerGraduatedDupla,
    note,
  };
}

/**
 * Verifica límites prudenciales de Mentoría VIP (1 POC + cupo dinámico Bronce 2 / Plata 4 / Oro 6).
 */
export function canVipAcceptMentorship(
  activePocs: number,
  activeDuplas: number,
  kind: "POC" | "DUPLA_REFERIDA",
  graduatedMentoredDuplas: number = 0,
  defaultedMentoredDuplas: number = 0
): { allowed: boolean; reason?: string } {
  if (kind === "POC" && activePocs >= VIP_MAX_ACTIVE_POCS) {
    return {
      allowed: false,
      reason: `Tope prudencial alcanzado: máximo ${VIP_MAX_ACTIVE_POCS} POC apadrinado activo a la vez.`,
    };
  }
  const tierEval = evaluateVipAmbassadorTier(graduatedMentoredDuplas, defaultedMentoredDuplas);
  if (kind === "DUPLA_REFERIDA" && activeDuplas >= tierEval.effectiveMaxActiveDuplas) {
    return {
      allowed: false,
      reason: tierEval.extraSlotsFrozen
        ? `Cupos extra congelados temporalmente (máx. ${tierEval.effectiveMaxActiveDuplas} duplas) por mora en ahijado.`
        : `Tope alcanzado para ${tierEval.tierLabel}: máximo ${tierEval.effectiveMaxActiveDuplas} duplas activas simultáneas.`,
    };
  }
  return { allowed: true };
}

/**
 * Bloqueo de operaciones duplicadas en Yape / Plin / Bim.
 */
export function normalizeOperationNumber(op: string): string {
  return op.trim().toUpperCase().replace(/\s+/g, "");
}

export function isDuplicateOperationNumber(
  existingPayments: Pick<PaymentRecord, "walletProvider" | "operationNumber">[],
  walletProvider: WalletProvider,
  operationNumber: string
): boolean {
  const normalized = normalizeOperationNumber(operationNumber);
  if (!normalized) return false;
  return existingPayments.some(
    (p) =>
      p.walletProvider === walletProvider &&
      normalizeOperationNumber(p.operationNumber) === normalized
  );
}

/**
 * Regla de Ranking y Sorteos: solo se habilita al superar > 10 grupos activos por categoría.
 */
export interface RaffleEligibilityResult {
  category: GroupCategory;
  activeGroupsCount: number;
  isEligible: boolean;
  groupsNeededToUnlock: number;
  firstPlaceGroup: RankingGroupEntry | null;
  top10PercentPool: RankingGroupEntry[];
}

export function evaluateRaffleEligibility(
  category: GroupCategory,
  activeGroupsCount: number,
  categoryRanking: RankingGroupEntry[]
): RaffleEligibilityResult {
  const sorted = [...categoryRanking].sort((a, b) => {
    if (b.punctualityPct !== a.punctualityPct) return b.punctualityPct - a.punctualityPct;
    if (a.avgSpeedHours !== b.avgSpeedHours) return a.avgSpeedHours - b.avgSpeedHours;
    return b.points - a.points;
  });

  const isEligible = activeGroupsCount > RAFFLE_MIN_ACTIVE_GROUPS_EXCLUSIVE;
  const groupsNeededToUnlock = isEligible
    ? 0
    : RAFFLE_MIN_ACTIVE_GROUPS_EXCLUSIVE + 1 - activeGroupsCount;

  const punctualOnly = sorted.filter((g) => g.punctualityPct === 100);
  const poolSize = isEligible ? Math.max(1, Math.ceil(activeGroupsCount * 0.1)) : 0;

  return {
    category,
    activeGroupsCount,
    isEligible,
    groupsNeededToUnlock,
    firstPlaceGroup: isEligible && punctualOnly.length > 0 ? punctualOnly[0] : null,
    top10PercentPool: isEligible ? punctualOnly.slice(0, poolSize) : [],
  };
}

/**
 * Tablero de Métricas de Impacto Social (para ONG / ProInnóvate / NESsT).
 */
export interface SocialImpactMetrics {
  totalClients: number;
  womenEntrepreneursPct: number;
  schoolRetentionVerifiedPct: number;
  universityApprovedPct: number;
  seniorHealthCheckPct: number;
  activePortfolioSoles: number;
  par7Pct: number;
  totalSavingsVsGotaAGotaSoles: number;
  pocRehabilitatedOrActiveCount: number;
}

export function calculateSocialImpactMetrics(
  users: TdyUserProfile[],
  loans: LoanRecord[]
): SocialImpactMetrics {
  const clients = users.filter((u) => u.role === "CLIENTE");
  const totalClients = clients.length;
  const women = clients.filter((u) => u.vertical === "MUJER_EMPRENDEDORA");
  const students = clients.filter((u) => u.vertical === "ESTUDIANTE_UNIVERSITARIO");
  const seniors = clients.filter((u) => u.vertical === "ADULTO_MAYOR_60");

  const pct = (part: number, whole: number) =>
    whole === 0 ? 0 : Math.round((part / whole) * 100);

  const activePortfolioSoles = roundCurrency(
    loans
      .filter((l) => l.status !== "PAGADO" && l.status !== "PREPAGADO")
      .reduce((acc, l) => acc + l.principalAmount, 0)
  );

  const overdue7Soles = loans
    .filter((l) => l.daysLate >= 7 && l.status === "VENCIDO")
    .reduce((acc, l) => acc + l.principalAmount, 0);

  const par7Pct =
    activePortfolioSoles === 0
      ? 0
      : roundCurrency((overdue7Soles / activePortfolioSoles) * 100);

  const totalSavingsVsGotaAGotaSoles = roundCurrency(
    loans.reduce((acc, l) => {
      const informalInterest = l.principalAmount * GOTA_A_GOTA_BENCHMARK_TEM;
      const tdyInterest = l.principalAmount * clampLegalTem(l.temRate);
      return acc + Math.max(0, informalInterest - tdyInterest);
    }, 0)
  );

  return {
    totalClients,
    womenEntrepreneursPct: pct(women.length, totalClients),
    schoolRetentionVerifiedPct: pct(
      women.filter((u) => u.socialConditionVerified).length,
      women.length
    ),
    universityApprovedPct: pct(
      students.filter((u) => u.socialConditionVerified).length,
      students.length
    ),
    seniorHealthCheckPct: pct(
      seniors.filter((u) => u.socialConditionVerified).length,
      seniors.length
    ),
    activePortfolioSoles,
    par7Pct,
    totalSavingsVsGotaAGotaSoles,
    pocRehabilitatedOrActiveCount: clients.filter((u) => u.creditStatus === "POC").length,
  };
}

// ============================================================================
// REGLAS S1-S4: CONTINUIDAD DEL BUEN PAGADOR EN DUPLA DISUELTA SIN MORA
// ============================================================================

/**
 * S1 — Calcula la fecha límite de la Ventana de Reserva de Historial (90 días)
 * durante la cual el Miembro Activo de Dupla Disuelta mantiene su ciclo, cupo y tasa.
 */
export function calculateHistoryShieldExpiration(
  dissolvedDateIso: string,
  shieldDays: number = HISTORY_SHIELD_DAYS
): string {
  const base = new Date(`${dissolvedDateIso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date(Date.now() + shieldDays * 24 * 60 * 60 * 1000);
    return fallback.toISOString().slice(0, 10);
  }
  const expires = new Date(base.getTime() + shieldDays * 24 * 60 * 60 * 1000);
  return expires.toISOString().slice(0, 10);
}

/**
 * S2 — Emparejamiento Asimétrico de Buenos Pagadores (otro desempajado o Cliente Nuevo):
 * Ningún participante retrocede en su escalera; cada uno conserva su propio cupo vigente.
 */
export interface AsymmetricRematchCalculation {
  veteranKeptCap: number;
  partnerKeptCap: number;
  partnerType: "DUPLA_DISUELTA" | "CLIENTE_NUEVO";
  bonusPointsForVeteran: number;
  crossGuaranteeProtectionActive: boolean; // S4
  summary: string;
}

export function calculateAsymmetricRematch(
  veteran: Pick<TdyUserProfile, "currentCreditLimit" | "creditStatus">,
  partner: Pick<TdyUserProfile, "currentCreditLimit" | "creditStatus" | "currentCycleCode" | "currentCycleMonth">
): AsymmetricRematchCalculation {
  const isNewClient =
    partner.creditStatus === "ACTIVO" &&
    partner.currentCycleCode === "CICLO_1_DUPLA" &&
    partner.currentCycleMonth === 1;

  const partnerType = isNewClient ? "CLIENTE_NUEVO" : "DUPLA_DISUELTA";
  const bonusPointsForVeteran = isNewClient ? NEW_CLIENT_MENTOR_BONUS_POINTS : 40;
  const veteranKeptCap = roundUpToTen(veteran.currentCreditLimit);
  const partnerKeptCap = roundUpToTen(partner.currentCreditLimit);

  return {
    veteranKeptCap,
    partnerKeptCap,
    partnerType,
    bonusPointsForVeteran,
    crossGuaranteeProtectionActive: true,
    summary: isNewClient
      ? `Alianza asimétrica con Cliente Nuevo: conservas tu cupo de S/ ${veteranKeptCap}, el Cliente Nuevo inicia en S/ ${partnerKeptCap} y ganas +${bonusPointsForVeteran} pts por guiar su ingreso (con protección Antigüedad de Confianza S4).`
      : `Re-emparejamiento limpio asimétrico: cada integrante conserva su nivel propio (S/ ${veteranKeptCap} y S/ ${partnerKeptCap}) sin retroceder, con protección Antigüedad de Confianza S4.`,
  };
}

/**
 * S3 — Préstamo Puente Individual de 1 mes (excepcional para evitar fuga al "gota a gota"):
 * Solo elegible si es Miembro Activo de Dupla Disuelta, tiene >= 1 ciclo completo puntual (4 meses),
 * y no ha utilizado aún su préstamo puente en esta disolución.
 * Tope: 80% de su cupo vigente redondeado a la decena superior (o 100% si es VIP).
 */
export interface BridgeLoanEligibility {
  eligible: boolean;
  maxBridgeAmount: number;
  ratioApplied: number;
  durationMonths: 1;
  reason: string;
}

export function evaluateBridgeLoanEligibility(
  user: Pick<
    TdyUserProfile,
    | "creditStatus"
    | "incidencesCount"
    | "completedPunctualCycles"
    | "currentCreditLimit"
    | "currentCycleCode"
    | "bridgeLoanUsedInDissolution"
  >
): BridgeLoanEligibility {
  if (user.creditStatus !== "MIEMBRO_DUPLA_DISUELTA") {
    return {
      eligible: false,
      maxBridgeAmount: 0,
      ratioApplied: 0,
      durationMonths: 1,
      reason: "Disponible únicamente para Miembros Activos de Dupla Disuelta sin mora.",
    };
  }
  if (user.incidencesCount > 0) {
    return {
      eligible: false,
      maxBridgeAmount: 0,
      ratioApplied: 0,
      durationMonths: 1,
      reason: "Requiere historial limpio sin incidencias previas.",
    };
  }
  if (user.completedPunctualCycles < BRIDGE_LOAN_MIN_PUNCTUAL_CYCLES) {
    return {
      eligible: false,
      maxBridgeAmount: 0,
      ratioApplied: 0,
      durationMonths: 1,
      reason: "Requiere al menos 1 ciclo completo puntual (4 meses) para habilitar el Préstamo Puente Individual.",
    };
  }
  if (user.bridgeLoanUsedInDissolution) {
    return {
      eligible: false,
      maxBridgeAmount: 0,
      ratioApplied: 0,
      durationMonths: 1,
      reason:
        "Ya utilizaste tu único Préstamo Puente Individual de 1 mes. Re-emparéjate en la Bolsa de Buenos Pagadores para continuar.",
    };
  }

  const isVipTrack = user.currentCycleCode === "FASE_FINAL_VIP";
  const ratioApplied = isVipTrack ? 1.0 : BRIDGE_LOAN_STANDARD_RATIO;
  const rawBridge = user.currentCreditLimit * ratioApplied;
  const maxBridgeAmount = Math.min(
    user.currentCreditLimit,
    Math.max(MIN_LOAN_AMOUNT, roundUpToTen(rawBridge))
  );

  return {
    eligible: true,
    maxBridgeAmount,
    ratioApplied,
    durationMonths: 1,
    reason: isVipTrack
      ? `Elegible por historial VIP: hasta S/ ${maxBridgeAmount} (100% de tu cupo) por 1 mes puente mientras eliges nueva dupla.`
      : `Elegible por historial probado (${user.completedPunctualCycles} ciclo(s) puntual): hasta S/ ${maxBridgeAmount} (80% de tu cupo, redondeado a la decena superior) por 1 mes puente.`,
  };
}

/**
 * S4 — Regla de Antigüedad de Confianza para aval cruzado en el primer mes con compañero nuevo:
 * Si el veterano pagó puntual su propia cuota y su compañero recién conocido falla en el Mes 1,
 * el veterano pausa temporalmente bonos de tasa/ranking hasta regularizar, pero NO baja a POC
 * ni pierde su nivel/cupo alcanzado.
 */
export interface CrossGuaranteeAssessment {
  veteranDropsToPoc: boolean;
  veteranKeepsLevelAndCap: boolean;
  bonusesTemporarilyPaused: boolean;
  partnerExposureAmount: number;
  resolutionNote: string;
}

export function evaluateCrossGuaranteeProtection(
  veteranPaidOwnInstallment: boolean,
  isFirstMonthWithNewPartner: boolean,
  newPartnerDefaultAmount: number
): CrossGuaranteeAssessment {
  if (veteranPaidOwnInstallment && isFirstMonthWithNewPartner) {
    return {
      veteranDropsToPoc: false,
      veteranKeepsLevelAndCap: true,
      bonusesTemporarilyPaused: true,
      partnerExposureAmount: roundCurrency(Math.max(0, newPartnerDefaultAmount)),
      resolutionNote:
        "Protección Antigüedad de Confianza (S4) aplicada: al haber pagado tu propia cuota puntual, NO bajas a POC ni pierdes tu nivel. Solo se pausan bonos de tasa/ranking hasta regularizar la cuota del compañero nuevo.",
    };
  }

  return {
    veteranDropsToPoc: !veteranPaidOwnInstallment,
    veteranKeepsLevelAndCap: veteranPaidOwnInstallment,
    bonusesTemporarilyPaused: true,
    partnerExposureAmount: roundCurrency(Math.max(0, newPartnerDefaultAmount)),
    resolutionNote: veteranPaidOwnInstallment
      ? "Aplican reglas estándar de solidaridad grupal: pausa de descuentos hasta regularizar la deuda vencida."
      : "Incumplimiento propio detectado: aplica transición estándar de incidencia (POC/PTS/CII).",
  };
}
