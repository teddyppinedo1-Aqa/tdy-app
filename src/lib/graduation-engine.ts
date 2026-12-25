import { roundCurrency } from "./financial-engine";
import type { BadgeTheme, GraduationSponsorPledge, UserGender } from "./types";

export const INITIAL_COMMITMENT_BONUS_POINTS = 150;
export const GRADUATION_COMPLETION_BONUS_POINTS = 250;

export interface BadgeTitleSet {
  theme: BadgeTheme;
  themeLabel: string;
  sponsorTitle: string;
  stage1Title: string;
  stage2Title: string;
  groupTitle: string;
  vipTitle: string;
  guarantorTitle: string;
}

/**
 * Vocabulario Oficial de Insignias TDY (v2.2) — 3 estilos con género (F/M):
 * - Águila: Aguilucho, Águila, Bandada, Águila Líder, Alas de Rescate
 * - Honor: Cadete, Oficial, Escuadrón, Comandante, Escudo
 * - Comercio: Calichín, Minorista, Gremio, Empresaria/Empresario Líder, Aval Solidario
 */
export function getBadgeTitles(
  theme: BadgeTheme = "AGUILA",
  gender: UserGender = "F"
): BadgeTitleSet {
  const isFemale = gender === "F";

  if (theme === "HONOR") {
    return {
      theme,
      themeLabel: "Honor",
      sponsorTitle: isFemale ? "Instructora" : "Instructor",
      stage1Title: "Cadete",
      stage2Title: "Oficial",
      groupTitle: "Escuadrón",
      vipTitle: "Comandante",
      guarantorTitle: "Escudo",
    };
  }

  if (theme === "COMERCIO") {
    return {
      theme,
      themeLabel: "Comercio",
      sponsorTitle: isFemale ? "Impulsora" : "Impulsor",
      stage1Title: "Calichín",
      stage2Title: "Minorista",
      groupTitle: "Gremio",
      vipTitle: isFemale ? "Empresaria Líder" : "Empresario Líder",
      guarantorTitle: "Aval Solidario",
    };
  }

  return {
    theme: "AGUILA",
    themeLabel: "Águila",
    sponsorTitle: "Águila Guía",
    stage1Title: "Aguilucho",
    stage2Title: "Águila",
    groupTitle: "Bandada",
    vipTitle: "Águila Líder",
    guarantorTitle: "Alas de Rescate",
  };
}

export interface GraduationMonthSplit {
  month: 1 | 2 | 3 | 4 | 5;
  sponsorPct: number;
  memberPct: number;
  sponsorAmountSoles: number;
  memberAmountSoles: number;
  isGraduated: boolean;
  label: string;
}

/**
 * Calcula la Rampa de Graduación (Etapa 1 -> Etapa 2):
 * - Mes 1: Impulsor 100% (o 90%/80% si el Miembro elige Compromiso Inicial 10%/20%)
 * - Mes 2: Impulsor 75% / Miembro 25%
 * - Mes 3: Impulsor 50% / Miembro 50%
 * - Mes 4: Impulsor 25% / Miembro 75%
 * - Mes 5: Graduado TDY (Impulsor 0% libre / Miembro 100% autónomo en Etapa 2)
 */
export function calculateGraduationSplit(
  monthlyAmountSoles: number,
  month: 1 | 2 | 3 | 4 | 5,
  initialCommitmentPct: 0 | 10 | 20 = 0
): GraduationMonthSplit {
  const safeAmount = Math.max(50, monthlyAmountSoles);
  const safeInit = initialCommitmentPct === 10 || initialCommitmentPct === 20 ? initialCommitmentPct : 0;

  let sponsorPct = 0;
  let memberPct = 100;

  if (month === 1) {
    memberPct = safeInit;
    sponsorPct = 100 - safeInit;
  } else if (month === 2) {
    sponsorPct = 75;
    memberPct = 25;
  } else if (month === 3) {
    sponsorPct = 50;
    memberPct = 50;
  } else if (month === 4) {
    sponsorPct = 25;
    memberPct = 75;
  }

  const sponsorAmountSoles = roundCurrency((safeAmount * sponsorPct) / 100);
  const memberAmountSoles = roundCurrency(safeAmount - sponsorAmountSoles);
  const isGraduated = month === 5;

  return {
    month,
    sponsorPct,
    memberPct,
    sponsorAmountSoles,
    memberAmountSoles,
    isGraduated,
    label: isGraduated
      ? "Graduado TDY (100% autónomo — Etapa 2)"
      : `Mes ${month} de 4 · Impulsor ${sponsorPct}% / Miembro ${memberPct}%`,
  };
}

export interface SponsorNetworkStatus {
  activeSponsors: GraduationSponsorPledge[];
  activeSponsorsCount: number;
  monthlyTargetSoles: number;
  coveredThisMonthSoles: number;
  remainingThisMonthSoles: number;
  coveragePct: number;
  surplusToReserveSoles: number;
  isMonthFullyCovered: boolean;
}

/**
 * Red de Impulsores (Co-Impulso Compartido):
 * Suma los aportes mensuales vigentes para el mes actual según duración elegida por cada impulsor (1-4 meses).
 * Si supera el 100%, el excedente se canaliza a meses siguientes / Fondo Solidario sin desperdicio.
 */
export function calculateSponsorNetworkStatus(
  monthlyTargetSoles: number,
  sponsors: GraduationSponsorPledge[] = [],
  currentMonth: 1 | 2 | 3 | 4 | 5
): SponsorNetworkStatus {
  const safeTarget = Math.max(0, roundCurrency(monthlyTargetSoles));
  if (currentMonth === 5 || safeTarget === 0) {
    return {
      activeSponsors: [],
      activeSponsorsCount: 0,
      monthlyTargetSoles: 0,
      coveredThisMonthSoles: 0,
      remainingThisMonthSoles: 0,
      coveragePct: 100,
      surplusToReserveSoles: 0,
      isMonthFullyCovered: true,
    };
  }

  const activeSponsors = sponsors.filter(
    (s) =>
      currentMonth >= s.joinedMonth &&
      currentMonth < s.joinedMonth + s.monthsCommitted
  );

  const rawSum = roundCurrency(
    activeSponsors.reduce((acc, s) => acc + Math.max(0, s.monthlyAmountSoles), 0)
  );
  const coveredThisMonthSoles = Math.min(safeTarget, rawSum);
  const remainingThisMonthSoles = roundCurrency(Math.max(0, safeTarget - rawSum));
  const surplusToReserveSoles = roundCurrency(Math.max(0, rawSum - safeTarget));
  const coveragePct = Math.min(100, Math.round((rawSum / safeTarget) * 100));

  return {
    activeSponsors,
    activeSponsorsCount: activeSponsors.length,
    monthlyTargetSoles: safeTarget,
    coveredThisMonthSoles,
    remainingThisMonthSoles,
    coveragePct,
    surplusToReserveSoles,
    isMonthFullyCovered: remainingThisMonthSoles === 0,
  };
}
