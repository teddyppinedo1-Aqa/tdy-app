import { describe, expect, it } from "vitest";
import {
  GRADUATION_COMPLETION_BONUS_POINTS,
  INITIAL_COMMITMENT_BONUS_POINTS,
  buildSponsorLeaderboard,
  calculateGraduationSplit,
  calculateSponsorNetworkStatus,
  evaluateSponsorImpactTier,
  getBadgeTitles,
} from "./graduation-engine";

describe("TDY Motor de Graduación Etapa 1 & Vocabulario de Insignias (v2.2)", () => {
  it("devuelve los términos aprobados para los 3 estilos (Águila, Honor, Comercio) con género F/M", () => {
    const aguila = getBadgeTitles("AGUILA", "F");
    expect(aguila.stage1Title).toBe("Aguilucho");
    expect(aguila.groupTitle).toBe("Bandada");
    expect(aguila.vipTitle).toBe("Águila Líder");

    const honorF = getBadgeTitles("HONOR", "F");
    const honorM = getBadgeTitles("HONOR", "M");
    expect(honorF.sponsorTitle).toBe("Instructora");
    expect(honorM.sponsorTitle).toBe("Instructor");
    expect(honorM.stage1Title).toBe("Cadete");
    expect(honorM.groupTitle).toBe("Escuadrón");

    const comercioF = getBadgeTitles("COMERCIO", "F");
    const comercioM = getBadgeTitles("COMERCIO", "M");
    expect(comercioF.stage1Title).toBe("Calichín");
    expect(comercioF.stage2Title).toBe("Minorista");
    expect(comercioF.groupTitle).toBe("Gremio");
    expect(comercioF.vipTitle).toBe("Empresaria Líder");
    expect(comercioM.vipTitle).toBe("Empresario Líder");
  });

  it("calcula la rampa gradual 100/0 -> 75/25 -> 50/50 -> 25/75 -> 0/100 (Graduado)", () => {
    const m1 = calculateGraduationSplit(160, 1, 0);
    expect(m1.sponsorPct).toBe(100);
    expect(m1.memberPct).toBe(0);
    expect(m1.sponsorAmountSoles).toBe(160);
    expect(m1.memberAmountSoles).toBe(0);

    const m2 = calculateGraduationSplit(160, 2, 0);
    expect(m2.sponsorAmountSoles).toBe(120);
    expect(m2.memberAmountSoles).toBe(40);

    const m3 = calculateGraduationSplit(160, 3, 0);
    expect(m3.sponsorAmountSoles).toBe(80);
    expect(m3.memberAmountSoles).toBe(80);

    const m4 = calculateGraduationSplit(160, 4, 0);
    expect(m4.sponsorAmountSoles).toBe(40);
    expect(m4.memberAmountSoles).toBe(120);

    const m5 = calculateGraduationSplit(160, 5, 0);
    expect(m5.isGraduated).toBe(true);
    expect(m5.sponsorAmountSoles).toBe(0);
    expect(m5.memberAmountSoles).toBe(160);
  });

  it("aplica Compromiso Inicial voluntario (10% o 20%) desde el Mes 1", () => {
    const m1Commit20 = calculateGraduationSplit(100, 1, 20);
    expect(m1Commit20.sponsorPct).toBe(80);
    expect(m1Commit20.memberPct).toBe(20);
    expect(m1Commit20.sponsorAmountSoles).toBe(80);
    expect(m1Commit20.memberAmountSoles).toBe(20);
    expect(INITIAL_COMMITMENT_BONUS_POINTS).toBe(150);
    expect(GRADUATION_COMPLETION_BONUS_POINTS).toBe(250);
  });

  it("calcula Red de Impulsores compartida por mes, duración y excedente al Fondo Solidario", () => {
    const pledges = [
      {
        id: "p1",
        sponsorName: "Andrea V.",
        monthlyAmountSoles: 80,
        monthsCommitted: 4 as const,
        joinedMonth: 1 as const,
        joinedAt: "2026-12-01",
      },
      {
        id: "p2",
        sponsorName: "Carlos M.",
        monthlyAmountSoles: 60,
        monthsCommitted: 2 as const,
        joinedMonth: 1 as const,
        joinedAt: "2026-12-02",
      },
    ];

    // Mes 2: meta S/ 120 -> 80 + 60 = 140 => cubierto 100% y S/ 20 de excedente al fondo
    const m2 = calculateSponsorNetworkStatus(120, pledges, 2);
    expect(m2.activeSponsorsCount).toBe(2);
    expect(m2.isMonthFullyCovered).toBe(true);
    expect(m2.coveredThisMonthSoles).toBe(120);
    expect(m2.surplusToReserveSoles).toBe(20);

    // Mes 3: Carlos (2 meses) ya terminó; queda solo Andrea (S/ 80) sobre meta S/ 80 -> 100% cubierto!
    const m3 = calculateSponsorNetworkStatus(80, pledges, 3);
    expect(m3.activeSponsorsCount).toBe(1);
    expect(m3.isMonthFullyCovered).toBe(true);
    expect(m3.surplusToReserveSoles).toBe(0);
  });

  it("clasifica Sellos de Impacto (Bronce/Plata/Oro/Diamante) y construye Top de Impulsores con anónimos", () => {
    expect(evaluateSponsorImpactTier(80, 0).tier).toBe("BRONCE");
    expect(evaluateSponsorImpactTier(240, 0).tier).toBe("PLATA");
    expect(evaluateSponsorImpactTier(640, 1).tier).toBe("ORO");
    expect(evaluateSponsorImpactTier(1600, 2).tier).toBe("DIAMANTE");
    expect(evaluateSponsorImpactTier(100, 4).tier).toBe("DIAMANTE");

    const ranking = buildSponsorLeaderboard([
      {
        id: "c1",
        beneficiaryUserId: "u1",
        beneficiaryName: "Caso 1",
        vertical: "MUJER_EMPRENDEDORA",
        district: "Belén",
        badgeTheme: "COMERCIO",
        gender: "F",
        needSummary: "Insumos",
        monthlyAmountSoles: 160,
        currentMonth: 2,
        initialCommitmentPct: 20,
        sponsorFundedMonths: 4,
        memberPaidCurrentMonth: false,
        providerName: "Prov 1",
        status: "EN_GRADUACION",
        utmSlug: "c1",
        sponsors: [
          {
            id: "s1",
            sponsorName: "Botica Loreto Salud",
            isBrand: true,
            monthlyAmountSoles: 200,
            monthsCommitted: 4,
            joinedMonth: 1,
            joinedAt: "2026-12-01",
          },
          {
            id: "s2",
            sponsorName: "Impulsor Anónimo",
            isAnonymous: true,
            monthlyAmountSoles: 40,
            monthsCommitted: 2,
            joinedMonth: 1,
            joinedAt: "2026-12-02",
          },
        ],
      },
    ]);

    expect(ranking.length).toBe(2);
    expect(ranking[0].displayName).toBe("Botica Loreto Salud");
    expect(ranking[0].isBrand).toBe(true);
    expect(ranking[0].badge.tier).toBe("ORO");
    expect(ranking[1].displayName).toBe("Impulsor Anónimo");
    expect(ranking[1].isAnonymous).toBe(true);
    expect(ranking[1].badge.tier).toBe("BRONCE");
  });
});
