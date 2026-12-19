import { normalizeOperationNumber, roundCurrency } from "./financial-engine";
import type {
  ImpactCaseRecord,
  ImpactContribution,
  TdyVertical,
  WalletProvider,
} from "./types";

// ============================================================================
// AGENTE 5 — ECONOMÍA CONDUCTUAL, ACELERADORES DE PUNTOS & CASOS DE IMPACTO
// ============================================================================

export const SEMESTER_SOCIAL_POINTS_CAP = 500; // Tope equitativo semestral por acciones sociales
export const STUDENT_IMPROVEMENT_BONUS_POINTS = 150; // +150 pts si sube >= 1.0 punto de promedio

export interface PointAcceleratorOption {
  id: string;
  vertical: TdyVertical | "TODAS";
  title: string;
  description: string;
  points: number;
  verificationHint: string;
}

export const POINT_ACCELERATORS_CATALOG: PointAcceleratorOption[] = [
  // Mujeres Emprendedoras (acceso base = solo emprendimiento; todo esto suma puntos extra)
  {
    id: "acc-m-escolar",
    vertical: "MUJER_EMPRENDEDORA",
    title: "Boleta de matrícula/asistencia escolar de hijos",
    description: "Opcional: suma puntos fuertes al sorteo sin excluir a mujeres sin hijos.",
    points: 200,
    verificationHint: "Foto constancia escolar SIN rostros de menores (< 80 KB)",
  },
  {
    id: "acc-m-salud",
    vertical: "MUJER_EMPRENDEDORA",
    title: "Chequeo preventivo de salud femenina",
    description: "Control preventivo en posta, ESSALUD o campaña local (inclusivo para todas).",
    points: 150,
    verificationHint: "Constancia simple de atención preventiva (< 80 KB)",
  },
  {
    id: "acc-m-formalizacion",
    vertical: "MUJER_EMPRENDEDORA",
    title: "Formalización o digitalización comercial",
    description: "RUC / Nuevo RUS, licencia de puesto o QR comercial propio.",
    points: 250,
    verificationHint: "Captura ficha RUC/RUS o constancia de puesto (< 80 KB)",
  },
  {
    id: "acc-m-mejora",
    vertical: "MUJER_EMPRENDEDORA",
    title: "Mejora comprobada del negocio o registro de caja",
    description: "Foto de ampliación de stock/equipo o cuaderno de ingresos/gastos del mes.",
    points: 100,
    verificationHint: "Foto del emprendimiento o cuaderno (< 80 KB)",
  },

  // Estudiantes Universitarios / Institutos (acceso base = solo ficha de matrícula)
  {
    id: "acc-e-asistente60",
    vertical: "ESTUDIANTE_UNIVERSITARIO",
    title: "Asistente Digital de un Adulto Mayor (+60)",
    description: "Acompañar a un adulto mayor en dupla mixta usando Yape/Plin y TDY.",
    points: 200,
    verificationHint: "Validación automática por dupla intergeneracional activa",
  },
  {
    id: "acc-e-curso",
    vertical: "ESTUDIANTE_UNIVERSITARIO",
    title: "Curso técnico, idioma o taller gratuito certificado",
    description: "Excel, ventas digitales, programación, idiomas o prácticas preprofesionales.",
    points: 150,
    verificationHint: "Captura certificado o constancia (< 80 KB)",
  },
  {
    id: "acc-e-voluntariado",
    vertical: "ESTUDIANTE_UNIVERSITARIO",
    title: "Voluntariado comunitario / campaña amazónica",
    description: "Participación verificada en jornadas ambientales o tutoría escolar.",
    points: 120,
    verificationHint: "Constancia o foto de actividad comunitaria (< 80 KB)",
  },

  // Adultos Mayores (+60 años) (acceso base = solo pequeño negocio/actividad activa)
  {
    id: "acc-a-salud",
    vertical: "ADULTO_MAYOR_60",
    title: "Chequeo preventivo de salud semestral",
    description: "Control preventivo en posta, ESSALUD o campaña de salud.",
    points: 250,
    verificationHint: "Constancia de chequeo preventivo (< 80 KB)",
  },
  {
    id: "acc-a-asistente",
    vertical: "ADULTO_MAYOR_60",
    title: "Vincular Asistente Digital de Confianza",
    description: "Familiar o compañero de dupla que apoya en caso de dudas técnicas.",
    points: 100,
    verificationHint: "Validación automática en perfil TDY",
  },
  {
    id: "acc-a-autonomia",
    vertical: "ADULTO_MAYOR_60",
    title: "Autonomía digital (3 pagos propios sin error)",
    description: "Premia el aprendizaje digital progresivo sin presiones.",
    points: 120,
    verificationHint: "Validación automática tras 3 pagos conciliados",
  },
  {
    id: "acc-a-comunidad",
    vertical: "ADULTO_MAYOR_60",
    title: "Participación en CIAM, club o feria local",
    description: "Actividad social o comercial en comunidad de Iquitos.",
    points: 150,
    verificationHint: "Foto o constancia simple (< 80 KB)",
  },
  {
    id: "acc-a-intergen",
    vertical: "ADULTO_MAYOR_60",
    title: "Formar Dupla Intergeneracional",
    description: "Alianza solidaria con un estudiante o emprendedora joven.",
    points: 150,
    verificationHint: "Validación automática de grupo mixto",
  },

  // Transversal (3 Verticales)
  {
    id: "acc-all-microleccion",
    vertical: "TODAS",
    title: "Micro-lección financiera TDY (1 min + quiz)",
    description: "Aprender presupuesto, ahorro y cómo evitar el 'gota a gota'.",
    points: 60,
    verificationHint: "Completada directamente dentro de la app TDY",
  },
];

/**
 * Idea 1 — Escala gradual de puntos por promedio ponderado universitario/instituto
 * + Bono Superación (+150 pts si mejora >= 1.0 punto frente al ciclo anterior).
 */
export interface StudentGradeBonusResult {
  tierLabel: string;
  gradePoints: number;
  improvementBonus: number;
  rawTotalPoints: number;
}

export function calculateStudentGradePoints(
  currentAverage: number,
  previousAverage?: number
): StudentGradeBonusResult {
  let tierLabel = "Sin bono de nota (< 13.0 — sigue con acceso normal al crédito)";
  let gradePoints = 0;

  if (currentAverage >= 17) {
    tierLabel = "Excelencia Académica (17.0 – 20.0)";
    gradePoints = 350;
  } else if (currentAverage >= 15) {
    tierLabel = "Rendimiento Sobresaliente (15.0 – 16.9)";
    gradePoints = 200;
  } else if (currentAverage >= 13) {
    tierLabel = "Aprobado Destacado (13.0 – 14.9)";
    gradePoints = 100;
  }

  const improvedEnough =
    typeof previousAverage === "number" && currentAverage - previousAverage >= 1.0;
  const improvementBonus = improvedEnough ? STUDENT_IMPROVEMENT_BONUS_POINTS : 0;

  return {
    tierLabel,
    gradePoints,
    improvementBonus,
    rawTotalPoints: gradePoints + improvementBonus,
  };
}

/**
 * Regla de Oro 2 (Equidad): Aplica tope semestral de 500 pts por acciones sociales
 * para que todos los perfiles (con o sin hijos) compitan en igualdad de condiciones.
 */
export function applyEquitableSemesterCap(
  currentSemesterPoints: number,
  pointsToAdd: number
): { awarded: number; newSemesterTotal: number; capped: boolean } {
  const remaining = Math.max(0, SEMESTER_SOCIAL_POINTS_CAP - currentSemesterPoints);
  const awarded = Math.min(remaining, Math.max(0, Math.floor(pointsToAdd)));
  return {
    awarded,
    newSemesterTotal: currentSemesterPoints + awarded,
    capped: pointsToAdd > remaining,
  };
}

/**
 * Regla de Oro 1 (Candado de Puntualidad): Los puntos extra multiplican boletos,
 * pero SOLO entras al Sorteo Top 10% si tu grupo mantiene 100% de puntualidad.
 */
export function calculateRaffleTicketMultiplier(
  totalPoints: number,
  hasPunctualGroupRecord: boolean
): { eligibleForRaffle: boolean; tickets: number; reason: string } {
  if (!hasPunctualGroupRecord) {
    return {
      eligibleForRaffle: false,
      tickets: 0,
      reason:
        "Candado de Puntualidad activo: los puntos extra solo habilitan boletos cuando el grupo cierra con 100% de pagos puntuales.",
    };
  }
  const tickets = Math.max(1, 1 + Math.floor(Math.max(0, totalPoints) / 200));
  return {
    eligibleForRaffle: true,
    tickets,
    reason: `Elegible al Sorteo Top 10% con ${tickets} boleto(s) por puntualidad + aceleradores sociales.`,
  };
}

// ============================================================================
// IDEA 2 — CASOS DE IMPACTO (MICRO-CROWDFUNDING AUDITADO + HITOS + UTM)
// ============================================================================

export function isDuplicateImpactOperation(
  existingContributions: Pick<ImpactContribution, "walletProvider" | "operationNumber">[],
  walletProvider: WalletProvider,
  operationNumber: string
): boolean {
  const clean = normalizeOperationNumber(operationNumber);
  if (!clean) return false;
  return existingContributions.some(
    (c) =>
      c.walletProvider === walletProvider &&
      normalizeOperationNumber(c.operationNumber) === clean
  );
}

/**
 * Aplica aporte de mecenas con Regla de Excedente (> 100% pasa al Fondo Solidario TDY).
 */
export function applyImpactContributionMath(
  impactCase: Pick<ImpactCaseRecord, "goalSoles" | "raisedSoles" | "milestones">,
  contributionAmount: number
): {
  appliedToCase: number;
  overflowToSolidarityFund: number;
  newRaisedSoles: number;
  progressPct: number;
  unlockedMilestonesCount: number;
} {
  const safeAmount = roundCurrency(Math.max(0, contributionAmount));
  const remainingNeeded = roundCurrency(Math.max(0, impactCase.goalSoles - impactCase.raisedSoles));
  const appliedToCase = roundCurrency(Math.min(safeAmount, remainingNeeded));
  const overflowToSolidarityFund = roundCurrency(Math.max(0, safeAmount - appliedToCase));
  const newRaisedSoles = roundCurrency(impactCase.raisedSoles + appliedToCase);
  const progressPct =
    impactCase.goalSoles <= 0
      ? 100
      : Math.min(100, Math.round((newRaisedSoles / impactCase.goalSoles) * 100));

  const unlockedMilestonesCount = impactCase.milestones.filter(
    (m) => newRaisedSoles >= m.targetSoles
  ).length;

  return {
    appliedToCase,
    overflowToSolidarityFund,
    newRaisedSoles,
    progressPct,
    unlockedMilestonesCount,
  };
}

/**
 * Genera enlace rastreable con parámetros UTM para compartir en redes sociales (TDY_Media_Impacto).
 */
export function buildImpactShareUrl(
  baseUrl: string,
  caseSlug: string,
  utmSource: "tiktok" | "facebook" | "instagram" | "whatsapp" | "linkedin"
): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `${cleanBase}/?tab=impacto&caso=${encodeURIComponent(caseSlug)}&utm_source=${utmSource}&utm_medium=social&utm_campaign=casos_impacto_tdy`;
}
