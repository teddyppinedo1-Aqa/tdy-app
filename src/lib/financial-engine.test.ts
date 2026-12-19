import { describe, expect, it } from "vitest";
import {
  BCRP_MAX_MORATORY_TEM,
  BCRP_MAX_TEM,
  MINOR_STUDENT_MAX_CAP,
  PROGRESSION_TABLE,
  STANDARD_MAX_LOAN_CAP,
  STANDARD_PILOT_LADDER,
  VIP_MIN_TEM,
  calculateAsymmetricRematch,
  calculateHistoryShieldExpiration,
  calculateLCCR,
  calculateLateCharges,
  calculatePrepaymentQuote,
  calculateSocialImpactMetrics,
  calculateVipTemRate,
  canVipAcceptMentorship,
  clampLegalTem,
  evaluateBridgeLoanEligibility,
  evaluateCrossGuaranteeProtection,
  evaluateIncidenceTransition,
  evaluateRaffleEligibility,
  evaluateVipAmbassadorTier,
  generateLoanSummarySheet,
  isDuplicateOperationNumber,
  roundUpToTen,
} from "./financial-engine";
import { INITIAL_TDY_STATE } from "./seed-data";

describe("TDY Motor Financiero & Cumplimiento Legal Perú (BCRP / Ley 31143)", () => {
  it("redondea cupos siempre a la decena superior (Math.ceil(x / 10) * 10)", () => {
    expect(roundUpToTen(50)).toBe(50);
    expect(roundUpToTen(266.67)).toBe(270);
    expect(roundUpToTen(333.33)).toBe(340);
    expect(roundUpToTen(533.33)).toBe(540);
    expect(roundUpToTen(666.67)).toBe(670);
    expect(roundUpToTen(866.67)).toBe(870);
    expect(roundUpToTen(933.33)).toBe(940);
  });

  it("reproduce exactamente la Tabla v2.0 de los 6 ciclos (techo S/ 500 y piso 5.00% TEM)", () => {
    expect(STANDARD_MAX_LOAN_CAP).toBe(500);
    expect(MINOR_STUDENT_MAX_CAP).toBe(300);
    expect(STANDARD_PILOT_LADDER.map((s) => s.maxCap)).toEqual([50, 100, 160, 250, 370, 500]);
    expect(STANDARD_PILOT_LADDER.map((s) => s.tem)).toEqual([
      0.0648, 0.0618, 0.0588, 0.0558, 0.0528, 0.05,
    ]);
    expect(PROGRESSION_TABLE.CICLO_1_DUPLA.monthlyCaps).toEqual([50, 70, 90, 100]);
    expect(PROGRESSION_TABLE.CICLO_2_CUARTETO.monthlyCaps).toEqual([100, 120, 140, 160]);
    expect(PROGRESSION_TABLE.CICLO_3A_SEXTETO_NUEVA.monthlyCaps).toEqual([160, 190, 220, 250]);
    expect(PROGRESSION_TABLE.CICLO_3B_SEXTETO_OCTETO.monthlyCaps).toEqual([250, 290, 330, 370]);
    expect(PROGRESSION_TABLE.CICLO_4_OCTETO.monthlyCaps).toEqual([370, 420, 460, 500]);
    expect(PROGRESSION_TABLE.FASE_FINAL_VIP.monthlyCaps).toEqual([500, 600, 750, 1000]);
    expect(PROGRESSION_TABLE.FASE_FINAL_VIP.baseTem).toBe(VIP_MIN_TEM);
  });

  it("nunca permite tasas por encima del tope BCRP (6.48% TEM) ni por debajo de 5.00% VIP", () => {
    expect(clampLegalTem(0.2)).toBe(BCRP_MAX_TEM);
    expect(clampLegalTem(0.0648)).toBe(0.0648);
    expect(clampLegalTem(0.02)).toBe(VIP_MIN_TEM);
  });

  it("calcula prepago anticipado proporcional a días reales sin penalidad", () => {
    const quote10Days = calculatePrepaymentQuote(200, 0.0648, 10);
    const quote30Days = calculatePrepaymentQuote(200, 0.0648, 30);

    expect(quote10Days.penaltyFee).toBe(0);
    expect(quote10Days.proportionalInterest).toBeLessThan(quote30Days.proportionalInterest);
    expect(quote10Days.interestSaved).toBeGreaterThan(0);
    expect(quote30Days.proportionalInterest).toBeCloseTo(12.96, 1);
  });

  it("respeta 1 día de gracia técnico y aplica mora legal BCRP desde el día 2 (sin usura)", () => {
    const day1Grace = calculateLateCharges(50, 0.0648, 1, 1);
    expect(day1Grace.inGracePeriod).toBe(true);
    expect(day1Grace.totalLateCharge).toBe(0);
    expect(day1Grace.triggersIncidence).toBe(false);

    const day5Late = calculateLateCharges(50, 0.0648, 5, 1);
    expect(day5Late.inGracePeriod).toBe(false);
    expect(day5Late.billableLateDays).toBe(4);
    expect(day5Late.triggersIncidence).toBe(true);
    expect(day5Late.resetsGroupTemToMax).toBe(true);
    expect(day5Late.effectiveMoratoryTem).toBeLessThanOrEqual(BCRP_MAX_MORATORY_TEM);
    // Verifica que en S/ 50 jamás cobre S/ 1/día (4 soles sería usura ilegal)
    expect(day5Late.moratoryLegalInterest).toBeLessThan(0.5);
  });

  it("genera Hoja Resumen Pre-Desembolso sin redondear intereses a la decena superior", () => {
    const sheet = generateLoanSummarySheet(50, 0.0648, "SEMANAL");
    expect(sheet.principal).toBe(50);
    expect(sheet.totalInterest).toBe(3.24);
    expect(sheet.totalRepayment).toBe(53.24);
    expect(sheet.installmentsCount).toBe(4);
    expect(sheet.savingsVsGotaAGota).toBe(6.76);
    expect(sheet.auditHash.startsWith("TDY-HR-")).toBe(true);
  });

  it("calcula Línea de Crédito Consolidada con Respaldo (LCCR) en las 3 opciones POC", () => {
    const optA = calculateLCCR("OPCION_A_CLIENTE_NUEVO", 50);
    expect(optA.totalLccrAmount).toBe(100);
    expect(optA.doublePointsEligible).toBe(false);

    const optB = calculateLCCR("OPCION_B_DUPLA_DISUELTA", 340);
    expect(optB.totalLccrAmount).toBe(390);
    expect(optB.doublePointsEligible).toBe(false);

    const optC = calculateLCCR("OPCION_C_APADRINAMIENTO_VIP", 1000);
    expect(optC.totalLccrAmount).toBe(1050);
    expect(optC.doublePointsEligible).toBe(true);
  });

  it("aplica correctamente escalera de incidencias POC -> PTS -> CII", () => {
    expect(evaluateIncidenceTransition(0).nextStatus).toBe("POC");
    expect(evaluateIncidenceTransition(1).nextStatus).toBe("PTS");
    const cii = evaluateIncidenceTransition(2);
    expect(cii.nextStatus).toBe("CII");
    expect(cii.permanentBan).toBe(true);
    expect(cii.guarantorDuplaRepeatsCycle1).toBe(true);
  });

  it("calcula descuentos VIP (-0.5% c/ciclo hasta 5.00%) y recargos (+0.5% tope 6.48%)", () => {
    expect(calculateVipTemRate(1, 0)).toBe(0.0598);
    expect(calculateVipTemRate(2, 0)).toBe(0.0548);
    expect(calculateVipTemRate(4, 0)).toBe(0.05);
    // Con 1 dupla morosa avalada sube +0.5%
    expect(calculateVipTemRate(2, 1)).toBe(0.0598);
    // Nunca supera el tope legal 6.48% incluso con muchas moras avaladas
    expect(calculateVipTemRate(0, 5)).toBe(BCRP_MAX_TEM);
    // Si falla el propio grupo VIP se reinicia a 6.48%
    expect(calculateVipTemRate(3, 0, true)).toBe(BCRP_MAX_TEM);
  });

  it("controla Escalera de Embajadores VIP (Bronce 2 / Plata 4 / Oro 6) + Candado 10% del Fondo", () => {
    // Micro-piloto S/ 1,000: candado 10% mantiene cupo efectivo VIP en S/ 500
    const broncePilot = evaluateVipAmbassadorTier(0, 0, 1000);
    expect(broncePilot.tier).toBe("BRONCE");
    expect(broncePilot.effectiveMaxActiveDuplas).toBe(2);
    expect(broncePilot.effectiveCreditCap).toBe(500);
    expect(broncePilot.fundConcentrationGuardActive).toBe(true);
    expect(broncePilot.temRate).toBe(0.05);

    // Con fondo S/ 6,000: Bronce libera S/ 600; Plata libera 4 duplas pero tope 10% limita a S/ 600
    const plata6k = evaluateVipAmbassadorTier(2, 0, 6000);
    expect(plata6k.tier).toBe("PLATA");
    expect(plata6k.effectiveMaxActiveDuplas).toBe(4);
    expect(plata6k.effectiveCreditCap).toBe(600);
    expect(plata6k.fundConcentrationGuardActive).toBe(true);

    // Con fondo S/ 10,000: Oro libera 6 duplas y hasta S/ 1,000 siempre al piso 5.00% TEM
    const oro10k = evaluateVipAmbassadorTier(4, 0, 10000);
    expect(oro10k.tier).toBe("ORO");
    expect(oro10k.effectiveMaxActiveDuplas).toBe(6);
    expect(oro10k.effectiveCreditCap).toBe(1000);
    expect(oro10k.fundConcentrationGuardActive).toBe(false);

    // Si hay mora de ahijado: congela cupos extra volviendo a 2 duplas
    const oroFrozen = evaluateVipAmbassadorTier(5, 1, 10000);
    expect(oroFrozen.extraSlotsFrozen).toBe(true);
    expect(oroFrozen.effectiveMaxActiveDuplas).toBe(2);

    // Validación de mentoría dinámica
    expect(canVipAcceptMentorship(0, 1, "POC").allowed).toBe(true);
    expect(canVipAcceptMentorship(1, 1, "POC").allowed).toBe(false);
    expect(canVipAcceptMentorship(0, 2, "DUPLA_REFERIDA", 0, 0).allowed).toBe(false); // Bronce máx 2
    expect(canVipAcceptMentorship(0, 3, "DUPLA_REFERIDA", 2, 0).allowed).toBe(true); // Plata máx 4
    expect(canVipAcceptMentorship(0, 3, "DUPLA_REFERIDA", 2, 1).allowed).toBe(false); // Congelado por mora
  });

  it("bloquea operaciones duplicadas en Yape / Plin / Bim ignorando espacios y mayúsculas", () => {
    const existing = [{ walletProvider: "YAPE" as const, operationNumber: "YP-984512" }];
    expect(isDuplicateOperationNumber(existing, "YAPE", " yp-984512 ")).toBe(true);
    expect(isDuplicateOperationNumber(existing, "PLIN", "YP-984512")).toBe(false);
    expect(isDuplicateOperationNumber(existing, "YAPE", "YP-999999")).toBe(false);
  });

  it("habilita Premio 1.er Puesto y Sorteo Top 10% únicamente cuando hay > 10 grupos activos", () => {
    const duplasRanking = INITIAL_TDY_STATE.rankingGroups.filter(
      (g) => g.category === "DUPLA_SOLIDARIA"
    );

    const lockedAt10 = evaluateRaffleEligibility("DUPLA_SOLIDARIA", 10, duplasRanking);
    expect(lockedAt10.isEligible).toBe(false);
    expect(lockedAt10.groupsNeededToUnlock).toBe(1);
    expect(lockedAt10.firstPlaceGroup).toBeNull();

    const unlockedAt14 = evaluateRaffleEligibility("DUPLA_SOLIDARIA", 14, duplasRanking);
    expect(unlockedAt14.isEligible).toBe(true);
    expect(unlockedAt14.firstPlaceGroup).not.toBeNull();
    expect(unlockedAt14.top10PercentPool.length).toBeGreaterThanOrEqual(1);
  });

  it("calcula métricas de impacto social y ahorro vs gota a gota (20% vs 6.48%)", () => {
    const metrics = calculateSocialImpactMetrics(
      INITIAL_TDY_STATE.users,
      INITIAL_TDY_STATE.loans
    );
    expect(metrics.totalClients).toBeGreaterThan(0);
    expect(metrics.totalSavingsVsGotaAGotaSoles).toBeGreaterThan(0);
    expect(metrics.womenEntrepreneursPct).toBeGreaterThan(0);
  });

  // =========================================================================
  // PRUEBAS REGLAS S1-S4 (MIEMBRO ACTIVO DE DUPLA DISUELTA — BUEN PAGADOR)
  // =========================================================================
  it("S1: blinda historial y cupo por 90 días al disolver dupla sin mora", () => {
    expect(calculateHistoryShieldExpiration("2026-12-18", 90)).toBe("2027-03-18");
  });

  it("S2: permite re-emparejamiento asimétrico sin retroceder nivel y bonifica guiar Cliente Nuevo", () => {
    const rematchNew = calculateAsymmetricRematch(
      { currentCreditLimit: 340, creditStatus: "MIEMBRO_DUPLA_DISUELTA" },
      {
        currentCreditLimit: 50,
        creditStatus: "ACTIVO",
        currentCycleCode: "CICLO_1_DUPLA",
        currentCycleMonth: 1,
      }
    );
    expect(rematchNew.veteranKeptCap).toBe(340);
    expect(rematchNew.partnerKeptCap).toBe(50);
    expect(rematchNew.partnerType).toBe("CLIENTE_NUEVO");
    expect(rematchNew.bonusPointsForVeteran).toBe(100);
    expect(rematchNew.crossGuaranteeProtectionActive).toBe(true);
  });

  it("S3: habilita Préstamo Puente Individual de 1 mes al 80% (decena superior) o 100% VIP solo 1 vez", () => {
    // Elena: Ciclo 2 (cupo S/ 340), 1 ciclo puntual => 80% = 272 -> redondeado decena superior = S/ 280
    const eligibleStandard = evaluateBridgeLoanEligibility({
      creditStatus: "MIEMBRO_DUPLA_DISUELTA",
      incidencesCount: 0,
      completedPunctualCycles: 1,
      currentCreditLimit: 340,
      currentCycleCode: "CICLO_2_CUARTETO",
      bridgeLoanUsedInDissolution: false,
    });
    expect(eligibleStandard.eligible).toBe(true);
    expect(eligibleStandard.maxBridgeAmount).toBe(280);
    expect(eligibleStandard.durationMonths).toBe(1);

    // Usuario nuevo sin ciclo completo no es elegible
    const notEnoughCycles = evaluateBridgeLoanEligibility({
      creditStatus: "MIEMBRO_DUPLA_DISUELTA",
      incidencesCount: 0,
      completedPunctualCycles: 0,
      currentCreditLimit: 150,
      currentCycleCode: "CICLO_1_DUPLA",
      bridgeLoanUsedInDissolution: false,
    });
    expect(notEnoughCycles.eligible).toBe(false);

    // VIP en dupla disuelta obtiene 100% (S/ 1,000)
    const eligibleVip = evaluateBridgeLoanEligibility({
      creditStatus: "MIEMBRO_DUPLA_DISUELTA",
      incidencesCount: 0,
      completedPunctualCycles: 4,
      currentCreditLimit: 1000,
      currentCycleCode: "FASE_FINAL_VIP",
      bridgeLoanUsedInDissolution: false,
    });
    expect(eligibleVip.eligible).toBe(true);
    expect(eligibleVip.maxBridgeAmount).toBe(1000);

    // Si ya usó su único mes puente, queda bloqueado hasta re-emparejarse
    const alreadyUsed = evaluateBridgeLoanEligibility({
      creditStatus: "MIEMBRO_DUPLA_DISUELTA",
      incidencesCount: 0,
      completedPunctualCycles: 2,
      currentCreditLimit: 340,
      currentCycleCode: "CICLO_2_CUARTETO",
      bridgeLoanUsedInDissolution: true,
    });
    expect(alreadyUsed.eligible).toBe(false);
  });

  it("S4: protege al buen pagador con Antigüedad de Confianza si su compañero nuevo falla en Mes 1", () => {
    const protectedRes = evaluateCrossGuaranteeProtection(true, true, 50);
    expect(protectedRes.veteranDropsToPoc).toBe(false);
    expect(protectedRes.veteranKeepsLevelAndCap).toBe(true);
    expect(protectedRes.bonusesTemporarilyPaused).toBe(true);
    expect(protectedRes.partnerExposureAmount).toBe(50);

    const ownDefault = evaluateCrossGuaranteeProtection(false, true, 50);
    expect(ownDefault.veteranDropsToPoc).toBe(true);
  });
});
