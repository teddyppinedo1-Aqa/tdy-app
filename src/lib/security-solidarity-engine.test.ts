import { describe, expect, it } from "vitest";
import {
  INTEGRITY_BONUS_POINTS,
  evaluateFriendlyRescueEligibility,
  evaluateGroupApprovalQuorum,
  evaluateGroupDelayAlert,
  evaluateLiberatingPaymentWithReport,
  evaluateLoanSecurityRequirement,
  evaluateVideoRetentionStatus,
} from "./security-solidarity-engine";

describe("TDY Blindaje Antifraude 4 Capas, Videos Google Drive y Solidaridad Grupal (v1.3)", () => {
  it("exige video 5s con código dinámico en > S/ 200, Puente/LCCR o Modo Piloto Estricto, y bloquea cuentas congeladas", () => {
    const lowRecurrent = evaluateLoanSecurityRequirement({
      borrowerName: "Rosaura",
      amount: 150,
      isBridgeLoan: false,
      isLccr: false,
      strictPilotMode: false,
      walletRecentlyChanged: false,
      accountFrozen: false,
      dateLabel: "18/12/2026",
      dynamicCode: "4829",
    });
    expect(lowRecurrent.blocked).toBe(false);
    expect(lowRecurrent.requiresPin).toBe(true);
    expect(lowRecurrent.requiresVideo5s).toBe(false);

    const strictPilot = evaluateLoanSecurityRequirement({
      borrowerName: "Rosaura",
      amount: 100,
      isBridgeLoan: false,
      isLccr: false,
      strictPilotMode: true,
      walletRecentlyChanged: false,
      accountFrozen: false,
      dateLabel: "18/12/2026",
      dynamicCode: "4829",
    });
    expect(strictPilot.requiresVideo5s).toBe(true);
    expect(strictPilot.dynamicVideoPhrase).toContain("código 4829");

    const frozen = evaluateLoanSecurityRequirement({
      borrowerName: "Rosaura",
      amount: 50,
      isBridgeLoan: false,
      isLccr: false,
      strictPilotMode: false,
      walletRecentlyChanged: false,
      accountFrozen: true,
      dateLabel: "18/12/2026",
      dynamicCode: "4829",
    });
    expect(frozen.blocked).toBe(true);
  });

  it("protege videos de préstamos vigentes/impagos y habilita purga automática tras 30/60/90 días de pago (Ley 29733)", () => {
    const activeLoan = evaluateVideoRetentionStatus({
      hasVideo: true,
      alreadyPurged: false,
      loanStatus: "VIGENTE",
      retentionDays: 60,
      todayIso: "2026-12-18",
    });
    expect(activeLoan.state).toBe("PROTEGIDO_VIGENTE");
    expect(activeLoan.canPurgeNow).toBe(false);

    const paidRecently = evaluateVideoRetentionStatus({
      hasVideo: true,
      alreadyPurged: false,
      loanStatus: "PAGADO",
      paidDateIso: "2026-12-01",
      retentionDays: 60,
      todayIso: "2026-12-18",
    });
    expect(paidRecently.state).toBe("BORRADO_PROGRAMADO");
    expect(paidRecently.daysRemainingUntilPurge).toBe(43);

    const readyToPurge = evaluateVideoRetentionStatus({
      hasVideo: true,
      alreadyPurged: false,
      loanStatus: "PAGADO",
      paidDateIso: "2026-10-01",
      retentionDays: 60,
      todayIso: "2026-12-18",
    });
    expect(readyToPurge.state).toBe("LISTO_PARA_PURGA");
    expect(readyToPurge.canPurgeNow).toBe(true);
  });

  it("aplica quórum inteligente en Co-Aprobación Solidaria según tamaño de grupo", () => {
    expect(evaluateGroupApprovalQuorum("DUPLA_SOLIDARIA", 1).isApproved).toBe(true);
    expect(evaluateGroupApprovalQuorum("CUARTETO_SOLIDARIO", 1).isApproved).toBe(false);
    expect(evaluateGroupApprovalQuorum("CUARTETO_SOLIDARIO", 2).isApproved).toBe(true);
    expect(evaluateGroupApprovalQuorum("SEXTETO_SOLIDARIO", 3).isApproved).toBe(true);
    expect(evaluateGroupApprovalQuorum("OCTETO_CONSOLIDADO", 4).isApproved).toBe(true);
    expect(evaluateGroupApprovalQuorum("CUARTETO_SOLIDARIO", 0, true).isApproved).toBe(true);
  });

  it("emite alerta temprana privada al grupo en Día 1 de gracia y habilita rescates", () => {
    expect(evaluateGroupDelayAlert(0).level).toBe("SIN_ALERTA");
    const graceAlert = evaluateGroupDelayAlert(1, 1);
    expect(graceAlert.level).toBe("ALERTA_DIA_GRACIA");
    expect(graceAlert.notifyGroupPrivately).toBe(true);
    expect(graceAlert.rescueOptionsEnabled).toBe(true);

    const activeDefault = evaluateGroupDelayAlert(3, 1);
    expect(activeDefault.level).toBe("INCIDENCIA_ACTIVA");
  });

  it("limita Rescate Amistoso a 1/ciclo y aplica Subrogación Art. 1260 en Pago Liberador con Reporte", () => {
    expect(evaluateFriendlyRescueEligibility(0).allowed).toBe(true);
    expect(evaluateFriendlyRescueEligibility(1).allowed).toBe(false);

    const liberating = evaluateLiberatingPaymentWithReport(0, 68.5, true);
    expect(liberating.rescuersKeepAllBenefits).toBe(true);
    expect(liberating.rescuersIntegrityBonusPoints).toBe(INTEGRITY_BONUS_POINTS);
    expect(liberating.rescuersMoveTo90DayShield).toBe(true);
    expect(liberating.defaulterNextStatus).toBe("POC");
    expect(liberating.defaulterBlockedUntilReimbursed).toBe(true);
    expect(liberating.subrogationDebtToRescuers).toBe(68.5);
  });
});
