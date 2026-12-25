import { describe, expect, it } from "vitest";
import {
  GRADUATION_COMPLETION_BONUS_POINTS,
  INITIAL_COMMITMENT_BONUS_POINTS,
  calculateGraduationSplit,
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
});
