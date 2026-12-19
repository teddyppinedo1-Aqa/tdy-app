import { describe, expect, it } from "vitest";
import {
  SEMESTER_SOCIAL_POINTS_CAP,
  applyEquitableSemesterCap,
  applyImpactContributionMath,
  buildImpactShareUrl,
  calculateRaffleTicketMultiplier,
  calculateStudentGradePoints,
  isDuplicateImpactOperation,
} from "./impact-engine";

describe("TDY Agente 5 — Aceleradores de Puntos (Idea 1) & Casos de Impacto (Idea 2)", () => {
  it("calcula escala gradual de notas universitarias + bono superación", () => {
    expect(calculateStudentGradePoints(12.2).rawTotalPoints).toBe(0);
    expect(calculateStudentGradePoints(14.0).gradePoints).toBe(100);
    expect(calculateStudentGradePoints(15.8).gradePoints).toBe(200);
    expect(calculateStudentGradePoints(18.1).gradePoints).toBe(350);

    // Subió +1.5 puntos (de 12.0 a 13.5): 100 por nota + 150 por superación = 250 pts
    const improved = calculateStudentGradePoints(13.5, 12.0);
    expect(improved.gradePoints).toBe(100);
    expect(improved.improvementBonus).toBe(150);
    expect(improved.rawTotalPoints).toBe(250);
  });

  it("aplica tope semestral equitativo de 500 pts (sin discriminación entre perfiles)", () => {
    const first = applyEquitableSemesterCap(0, 200);
    expect(first.awarded).toBe(200);
    expect(first.capped).toBe(false);

    const capped = applyEquitableSemesterCap(420, 200);
    expect(capped.awarded).toBe(80);
    expect(capped.newSemesterTotal).toBe(SEMESTER_SOCIAL_POINTS_CAP);
    expect(capped.capped).toBe(true);
  });

  it("exige 100% puntualidad grupal como candado para convertir puntos en boletos de sorteo", () => {
    const blocked = calculateRaffleTicketMultiplier(900, false);
    expect(blocked.eligibleForRaffle).toBe(false);
    expect(blocked.tickets).toBe(0);

    const eligible = calculateRaffleTicketMultiplier(650, true);
    expect(eligible.eligibleForRaffle).toBe(true);
    expect(eligible.tickets).toBe(4);
  });

  it("asigna aportes a hitos y envía el excedente > 100% al Fondo Solidario TDY", () => {
    const testCase = {
      goalSoles: 600,
      raisedSoles: 500,
      milestones: [
        { id: "m1", label: "Hito 1", targetSoles: 200, providerName: "Electro Oriente" },
        { id: "m2", label: "Hito 2", targetSoles: 450, providerName: "Mayorista Belén" },
        { id: "m3", label: "Hito 3", targetSoles: 600, providerName: "Ferretería Loreto" },
      ],
    };

    const res = applyImpactContributionMath(testCase, 180);
    expect(res.appliedToCase).toBe(100);
    expect(res.overflowToSolidarityFund).toBe(80);
    expect(res.newRaisedSoles).toBe(600);
    expect(res.progressPct).toBe(100);
    expect(res.unlockedMilestonesCount).toBe(3);
  });

  it("bloquea operaciones Yape/Plin/Bim duplicadas en aportes de mecenas", () => {
    const existing = [{ walletProvider: "YAPE" as const, operationNumber: "IMP-90123" }];
    expect(isDuplicateImpactOperation(existing, "YAPE", " imp-90123 ")).toBe(true);
    expect(isDuplicateImpactOperation(existing, "PLIN", "IMP-90123")).toBe(false);
  });

  it("genera enlaces rastreables UTM para difusión en redes sociales", () => {
    const url = buildImpactShareUrl("https://tdyapp.vercel.app/", "rosaura-hito-dic26", "tiktok");
    expect(url).toBe(
      "https://tdyapp.vercel.app/?tab=impacto&caso=rosaura-hito-dic26&utm_source=tiktok&utm_medium=social&utm_campaign=casos_impacto_tdy"
    );
  });
});
