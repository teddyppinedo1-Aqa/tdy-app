"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { INITIAL_TDY_STATE } from "@/lib/seed-data";
import {
  BCRP_MAX_MORATORY_TEM,
  calculatePrepaymentQuote,
  evaluateRaffleEligibility,
  generateLoanSummarySheet,
  isDuplicateOperationNumber,
  normalizeOperationNumber,
  roundUpToTen,
} from "@/lib/financial-engine";
import {
  applyBridgeLoanRequest,
  applyCleanAsymmetricMatch,
  applyLccrAgreement,
  applyVoluntaryDissolution,
} from "@/context/tdy-rematch-actions";
import {
  applyAcceleratorClaim,
  applyCertifyImpactPayment,
  applyImpactContribution,
  applyStudentGradeBonus,
} from "@/context/tdy-impact-actions";
import {
  applyApproveGroupLoan,
  applyPurgeExpiredVideos,
  applyRejectGroupLoan,
  applyResolveGroupPeerAlert,
  applyVerifiedLoanRequest,
} from "@/context/tdy-security-actions";
import { generateAuditHash, parseStandardCsv } from "@/lib/utils";
import {
  applyPayGraduationMemberShare,
  applySponsorGraduationCase,
  applyUpdateUserIdentity,
} from "./tdy-graduation-actions";
import type {
  BadgeTheme,
  GroupCategory,
  LoanRecord,
  PaymentFrequency,
  PaymentRecord,
  PocReincorporationOption,
  SponsorModality,
  TdyAppState,
  TdyUserProfile,
  TdyVertical,
  UserGender,
  WalletProvider,
} from "@/lib/types";

const STORAGE_KEY = "tdy_fintech_pilot_state_v2_3";

export interface RegisterClientInput {
  dni: string;
  pin: string;
  fullName: string;
  vertical: TdyVertical;
  district: string;
  businessOrStudy: string;
  walletProvider: WalletProvider;
  walletPhone: string;
  paymentFrequency: PaymentFrequency;
  referralVipCode?: string;
  trustedAssistantName?: string;
  trustedAssistantPhone?: string;
  isMinorStudent?: boolean;
  guardianFullName?: string;
  guardianDni?: string;
  guardianRelation?: string;
  badgeTheme?: BadgeTheme;
  gender?: UserGender;
  initialCommitmentPct?: 0 | 10 | 20;
  receiptFileName: string;
  receiptSizeKb: number;
  socialDocFileName: string;
  socialDocSizeKb: number;
}

interface TdyStoreContextValue {
  state: TdyAppState;
  currentUser: TdyUserProfile;
  seniorMode: boolean;
  setSeniorMode: (val: boolean) => void;
  selectProfileById: (id: string) => void;
  loginWithDniPin: (dni: string, pin: string) => { ok: boolean; message: string };
  registerClient: (input: RegisterClientInput) => { ok: boolean; message: string };
  requestNewLoan: (amount: number) => { ok: boolean; message: string };
  submitVerifiedLoanRequest: (params: {
    amount: number;
    pinEntered: string;
    dynamicCode: string;
    videoSentConfirmed: boolean;
  }) => { ok: boolean; message: string };
  approveGroupLoanRequest: (requestId: string) => { ok: boolean; message: string };
  rejectGroupLoanRequest: (requestId: string) => { ok: boolean; message: string };
  resolveGroupPeerAlert: (
    alertId: string,
    modality: "RESCATE_AMISTOSO" | "PAGO_LIBERADOR_CON_REPORTE"
  ) => { ok: boolean; message: string };
  toggleStrictPilotVideoMode: () => void;
  setVideoRetentionDays: (days: 30 | 60 | 90) => void;
  purgeExpiredVideos: () => { purgedCount: number };
  toggleFreezeUserAccount: (userId: string) => void;
  prepayLoan: (loanId: string, elapsedDays: number) => { ok: boolean; message: string };
  recordPayment: (params: {
    loanId: string;
    walletProvider: WalletProvider;
    operationNumber: string;
    amount: number;
    receiptSizeKb?: number;
    receiptPreviewUrl?: string;
    ocrConfidence?: string;
    helperMode?: boolean;
  }) => { ok: boolean; message: string };
  setMigrationPreference: (pref: "SOLICITAR_ASCENSO" | "MANTENER_ESTRUCTURA") => void;
  voluntaryDissolveDupla: () => { ok: boolean; message: string };
  requestBridgeLoan: (amount: number) => { ok: boolean; message: string };
  createCleanAsymmetricMatch: (partnerUserId: string) => { ok: boolean; message: string };
  createLccrAgreement: (
    pocUserId: string,
    titularGaranteId: string,
    option: PocReincorporationOption
  ) => { ok: boolean; message: string };
  confirmLccrInternalCompliance: (agreementId: string, complied: boolean) => void;
  redeemVoucher: (voucherId: string) => { ok: boolean; message: string; code?: string };
  reviewDocument: (docId: string, decision: "APROBADO" | "RECHAZADO") => void;
  reconcileCsvText: (csvText: string) => {
    matchedCount: number;
    rowsParsed: number;
    unmatchedOps: string[];
  };
  executeCategoryRaffle: (category: GroupCategory) => { ok: boolean; message: string };
  claimPointAccelerator: (acceleratorId: string) => { ok: boolean; message: string };
  submitStudentGradeBonus: (currentAvg: number, prevAvg?: number) => { ok: boolean; message: string };
  contributeToImpactCase: (params: {
    caseId: string;
    patronName: string;
    isAnonymous: boolean;
    patronPhone?: string;
    walletProvider: WalletProvider;
    operationNumber: string;
    amount: number;
    utmSource?: string;
  }) => { ok: boolean; message: string };
  certifyImpactCasePayment: (
    caseId: string,
    proofRef: string,
    proofNote: string
  ) => { ok: boolean; message: string };
  sponsorGraduationCase: (
    caseId: string,
    modality: SponsorModality,
    customSponsorName?: string,
    monthlyAmountSoles?: number,
    monthsCommitted?: 1 | 2 | 3 | 4,
    isAnonymous?: boolean,
    isBrand?: boolean
  ) => { ok: boolean; message: string };
  payGraduationMemberShare: (caseId: string) => { ok: boolean; message: string };
  updateUserIdentity: (badgeTheme: BadgeTheme, gender: UserGender) => void;
  resetDemoState: () => void;
}

const TdyStoreContext = createContext<TdyStoreContextValue | null>(null);

export function TdyStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TdyAppState>(INITIAL_TDY_STATE);
  const [currentUserId, setCurrentUserId] = useState<string>(INITIAL_TDY_STATE.users[0].id);
  const [seniorMode, setSeniorMode] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TdyAppState;
        if (parsed?.users?.length) {
          // Auto-merge seguro: inyecta nuevos perfiles demo (ej. Lucía Etapa 1) y graduationCases sin perder datos guardados
          const existingIds = new Set(parsed.users.map((u) => u.id));
          const seedById = new Map(INITIAL_TDY_STATE.users.map((u) => [u.id, u]));
          const upgradedUsers = parsed.users.map((u) => {
            const seed = seedById.get(u.id);
            if (!seed) return u;
            return {
              ...seed,
              ...u,
              badgeTheme: u.badgeTheme ?? seed.badgeTheme,
              gender: u.gender ?? seed.gender,
              graduationStage: u.graduationStage ?? seed.graduationStage,
            };
          });
          const missingSeedUsers = INITIAL_TDY_STATE.users.filter((u) => !existingIds.has(u.id));

          setState({
            ...INITIAL_TDY_STATE,
            ...parsed,
            users: [...upgradedUsers, ...missingSeedUsers],
            graduationCases:
              parsed.graduationCases && parsed.graduationCases.length > 0
                ? parsed.graduationCases
                : INITIAL_TDY_STATE.graduationCases,
          });
        }
      }
    } catch {
      // Usa semilla inicial si falla localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignorar cuota excedida en modo demo
    }
  }, [state, hydrated]);

  // Sincronización en vivo con PostgreSQL Serverless de AWS Amplify Gen 3 (cuando está activo)
  useEffect(() => {
    if (!hydrated) return;
    fetch("/api/graduation-cases")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (
          json?.source === "AMPLIFY_GEN3_POSTGRES" &&
          Array.isArray(json.cases) &&
          json.cases.length > 0
        ) {
          setState((prev) => ({ ...prev, graduationCases: json.cases }));
        }
      })
      .catch(() => {
        // Fallback silencioso a modo local
      });
  }, [hydrated]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === currentUserId) ?? state.users[0],
    [state.users, currentUserId]
  );

  // Sincroniza modo accesible +60 automáticamente al seleccionar a Don Aurelio
  const selectProfileById = (id: string) => {
    setCurrentUserId(id);
    const target = state.users.find((u) => u.id === id);
    if (target) {
      setSeniorMode(Boolean(target.seniorAccessibleMode));
    }
  };

  const loginWithDniPin = (dni: string, pin: string) => {
    const cleanDni = dni.trim();
    const user = state.users.find((u) => u.dni === cleanDni && u.pin === pin.trim());
    if (!user) {
      return { ok: false, message: "DNI o PIN de 6 dígitos incorrecto. (En modo demo el PIN es 123456)." };
    }
    selectProfileById(user.id);
    return { ok: true, message: `Bienvenido(a), ${user.fullName}.` };
  };

  const registerClient = (input: RegisterClientInput) => {
    if (!/^\d{8}$/.test(input.dni)) {
      return { ok: false, message: "El DNI debe tener exactamente 8 dígitos numéricos." };
    }
    if (!/^\d{6}$/.test(input.pin)) {
      return { ok: false, message: "El PIN de acceso (sin SMS) debe tener 6 dígitos." };
    }
    if (state.users.some((u) => u.dni === input.dni)) {
      return { ok: false, message: "Ya existe un usuario registrado con ese DNI en TDY." };
    }

    const newId = `u-${Date.now()}`;
    const newUser: TdyUserProfile = {
      id: newId,
      dni: input.dni,
      pin: input.pin,
      fullName: input.fullName.trim(),
      role: "CLIENTE",
      vertical: input.vertical,
      district: input.district,
      businessOrStudy: input.businessOrStudy.trim(),
      creditStatus: "ACTIVO",
      incidencesCount: 0,
      walletProvider: input.walletProvider,
      walletPhone: input.walletPhone.trim(),
      paymentFrequency: input.paymentFrequency,
      currentCycleCode: "CICLO_1_DUPLA",
      currentCycleMonth: 1,
      currentCreditLimit: 50,
      currentTem: 0.0648,
      groupId: "g-dupla-nueva",
      groupName: "Dupla Solidaria Inicial (Pendiente Pareja)",
      groupCategory: "DUPLA_SOLIDARIA",
      migrationPreference: "PENDIENTE",
      seniorAccessibleMode: input.vertical === "ADULTO_MAYOR_60",
      trustedAssistant:
        input.vertical === "ADULTO_MAYOR_60" && input.trustedAssistantName
          ? {
              name: input.trustedAssistantName,
              phone: input.trustedAssistantPhone || "",
              relation: "Asistente Digital de Confianza",
            }
          : undefined,
      referralCode: `TDY-${input.dni.slice(-4)}`,
      referredByVipCode: input.referralVipCode?.trim() || undefined,
      speedScore: 100,
      rewardPoints: 50 + (input.initialCommitmentPct && input.initialCommitmentPct > 0 ? 150 : 0),
      socialConditionVerified: false,
      socialConditionLabel: "Evidencia cargada (< 80 KB) — Pendiente revisión Backoffice",
      isVerified: false,
      activeMentoredPocs: 0,
      activeMentoredDuplas: 0,
      defaultedMentoredDuplas: 0,
      availableToSponsorPoc: true,
      completedPunctualCycles: 0,
      semesterSocialBonusPoints: 0,
      completedAcceleratorIds: [],
      hasPunctualGroupRecord: true,
      badgeTheme: input.badgeTheme || "AGUILA",
      gender: input.gender || "F",
      graduationStage: "ETAPA_1_IMPULSO",
      initialCommitmentPct: input.initialCommitmentPct || 0,
      isMinorStudent: Boolean(input.isMinorStudent),
      legalGuardian:
        input.isMinorStudent && input.guardianFullName
          ? {
              fullName: input.guardianFullName.trim(),
              dni: (input.guardianDni || "").trim(),
              relation: input.guardianRelation || "Padre / Madre / Tutor Legal",
            }
          : undefined,
    };

    const today = new Date().toISOString().slice(0, 10);
    const socialDocType =
      input.vertical === "MUJER_EMPRENDEDORA"
        ? "CONSTANCIA_ESCOLAR_SIN_ROSTROS"
        : input.vertical === "ESTUDIANTE_UNIVERSITARIO"
          ? "MATRICULA_UNIVERSITARIA"
          : "CHEQUEO_SALUD_ADULTO_MAYOR";

    setState((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
      documents: [
        {
          id: `doc-rec-${Date.now()}`,
          userId: newId,
          userName: newUser.fullName,
          vertical: newUser.vertical,
          docType: "RECIBO_SERVICIO_IQUITOS",
          fileName: input.receiptFileName,
          fileSizeKb: input.receiptSizeKb,
          status: "PENDIENTE",
          submittedAt: today,
          notes: `Arraigo en ${input.district}`,
        },
        {
          id: `doc-soc-${Date.now() + 1}`,
          userId: newId,
          userName: newUser.fullName,
          vertical: newUser.vertical,
          docType: socialDocType,
          fileName: input.socialDocFileName,
          fileSizeKb: input.socialDocSizeKb,
          status: "PENDIENTE",
          submittedAt: today,
          notes: input.referralVipCode ? `Referido por VIP: ${input.referralVipCode}` : "Onboarding piloto",
        },
        ...prev.documents,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
          actorName: newUser.fullName,
          eventType: "ONBOARDING_LEY_32183_29733",
          summary: `Registro exitoso en vertical ${newUser.vertical} con consentimiento Ley 32183 y Ley 29733.`,
          hash: generateAuditHash(`${newUser.dni}|${today}|LEY32183`),
        },
        ...prev.auditLogs,
      ],
    }));

    setCurrentUserId(newId);
    setSeniorMode(newUser.seniorAccessibleMode);
    return {
      ok: true,
      message: "Registro completado. Tus documentos (< 80 KB) ya están en cola del Backoffice TDY.",
    };
  };

  const requestNewLoan = (amount: number) => {
    if (currentUser.creditStatus === "CII") {
      return {
        ok: false,
        message: "Cuenta Inhabilitada por Incumplimiento (CII): no elegible para nuevos desembolsos.",
      };
    }
    if (currentUser.creditStatus === "POC") {
      return {
        ok: false,
        message:
          "Como Participante en Observación Crediticia (POC), debes activar una Línea Consolidada (LCCR) con un Titular Garante en el módulo de Matchmaking.",
      };
    }
    if (currentUser.creditStatus === "MIEMBRO_DUPLA_DISUELTA") {
      return {
        ok: false,
        message:
          "Tu dupla está disuelta (historial blindado por 90 días). Usa el botón 'Solicitar Préstamo Puente Individual (1 mes)' o re-emparéjate en la Bolsa de Buenos Pagadores.",
      };
    }
    const roundedAmount = roundUpToTen(amount);
    if (roundedAmount < 50 || roundedAmount > currentUser.currentCreditLimit) {
      return {
        ok: false,
        message: `El monto debe estar entre S/ 50 y tu tope vigente de S/ ${currentUser.currentCreditLimit}.`,
      };
    }

    const summary = generateLoanSummarySheet(
      roundedAmount,
      currentUser.currentTem,
      currentUser.paymentFrequency
    );
    const today = new Date();
    const due = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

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
      disbursedDate: today.toISOString().slice(0, 10),
      dueDate: due.toISOString().slice(0, 10),
      elapsedDays: 1,
      daysLate: 0,
      paidAmount: 0,
      status: "VIGENTE",
      isLccr: false,
      summarySheetHash: summary.auditHash,
    };

    setState((prev) => ({
      ...prev,
      loans: [newLoan, ...prev.loans],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
          actorName: currentUser.fullName,
          eventType: "DESEMBOLSO_HOJA_RESUMEN",
          summary: `Desembolso digital ${currentUser.walletProvider} por S/ ${summary.principal} al ${(summary.tem * 100).toFixed(2)}% TEM.`,
          hash: summary.auditHash,
        },
        ...prev.auditLogs,
      ],
    }));

    return {
      ok: true,
      message: `Desembolso de S/ ${summary.principal} aprobado vía ${currentUser.walletProvider}. Hoja Resumen ${summary.auditHash} archivada.`,
    };
  };

  const prepayLoan = (loanId: string, elapsedDays: number) => {
    const loan = state.loans.find((l) => l.id === loanId);
    if (!loan || loan.status === "PAGADO" || loan.status === "PREPAGADO") {
      return { ok: false, message: "Este préstamo ya fue liquidado." };
    }
    const quote = calculatePrepaymentQuote(loan.principalAmount, loan.temRate, elapsedDays);
    const remainingToPay = Math.max(0, Number((quote.totalToPayToday - loan.paidAmount).toFixed(2)));
    const opNum = `PREP-${String(Date.now()).slice(-6)}`;

    setState((prev) => ({
      ...prev,
      loans: prev.loans.map((l) =>
        l.id === loanId
          ? {
              ...l,
              elapsedDays: quote.elapsedDays,
              paidAmount: quote.totalToPayToday,
              status: "PREPAGADO",
            }
          : l
      ),
      payments: [
        {
          id: `pay-${Date.now()}`,
          loanId,
          payerUserId: loan.borrowerId,
          payerName: loan.borrowerName,
          recordedByUserId: currentUser.id,
          recordedByName: currentUser.fullName,
          walletProvider: currentUser.walletProvider,
          operationNumber: opNum,
          amount: remainingToPay > 0 ? remainingToPay : quote.totalToPayToday,
          paidAt: new Date().toISOString(),
          reconciliationStatus: "CONCILIADO_MANUAL",
        },
        ...prev.payments,
      ],
      users: prev.users.map((u) =>
        u.id === loan.borrowerId
          ? {
              ...u,
              rewardPoints: u.rewardPoints + 120,
              speedScore: Math.min(100, u.speedScore + 2),
            }
          : u
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
          actorName: currentUser.fullName,
          eventType: "PREPAGO_ANTICIPADO_SIN_PENALIDAD",
          summary: `Prepago a ${quote.elapsedDays} días: interés proporcional S/ ${quote.proportionalInterest.toFixed(2)} (ahorro S/ ${quote.interestSaved.toFixed(2)}, penalidad S/ 0.00).`,
          hash: generateAuditHash(`${loanId}|${opNum}|${quote.totalToPayToday}`),
        },
        ...prev.auditLogs,
      ],
    }));

    return {
      ok: true,
      message: `Prepago registrado sin penalidad. Ahorraste S/ ${quote.interestSaved.toFixed(2)} en intereses y sumaste +120 pts de velocidad.`,
    };
  };

  const recordPayment: TdyStoreContextValue["recordPayment"] = (params) => {
    const cleanOp = normalizeOperationNumber(params.operationNumber);
    if (!cleanOp || cleanOp.length < 4) {
      return { ok: false, message: "Ingresa un Número de Operación válido de Yape, Plin o Bim." };
    }
    if (isDuplicateOperationNumber(state.payments, params.walletProvider, cleanOp)) {
      return {
        ok: false,
        message: `BLOQUEO ANTI-DUPLICADOS: La operación ${cleanOp} en ${params.walletProvider} ya fue registrada anteriormente.`,
      };
    }

    const loan = state.loans.find((l) => l.id === params.loanId);
    if (!loan) {
      return { ok: false, message: "No se encontró el préstamo seleccionado." };
    }

    const newPayment: PaymentRecord = {
      id: `pay-${Date.now()}`,
      loanId: loan.id,
      payerUserId: loan.borrowerId,
      payerName: loan.borrowerName,
      recordedByUserId: currentUser.id,
      recordedByName: params.helperMode
        ? `${currentUser.fullName} (Ayuda Solidaria)`
        : currentUser.fullName,
      walletProvider: params.walletProvider,
      operationNumber: cleanOp,
      amount: params.amount,
      paidAt: new Date().toISOString(),
      receiptSizeKb: params.receiptSizeKb,
      receiptPreviewUrl: params.receiptPreviewUrl,
      ocrConfidence: params.ocrConfidence,
      reconciliationStatus: "PENDIENTE",
    };

    const fullDue = Number((loan.principalAmount * (1 + loan.temRate)).toFixed(2));
    const nextPaid = Number((loan.paidAmount + params.amount).toFixed(2));
    const isNowPaid = nextPaid >= fullDue - 0.05;

    setState((prev) => ({
      ...prev,
      payments: [newPayment, ...prev.payments],
      loans: prev.loans.map((l) =>
        l.id === loan.id
          ? {
              ...l,
              paidAmount: nextPaid,
              status: isNowPaid ? "PAGADO" : l.status,
            }
          : l
      ),
      users: prev.users.map((u) =>
        u.id === loan.borrowerId
          ? { ...u, rewardPoints: u.rewardPoints + (isNowPaid ? 80 : 30) }
          : u
      ),
    }));

    return {
      ok: true,
      message: `Pago ${cleanOp} por S/ ${params.amount.toFixed(2)} registrado (${params.walletProvider}). Quedó listo para conciliación CSV.`,
    };
  };

  const setMigrationPreference = (pref: "SOLICITAR_ASCENSO" | "MANTENER_ESTRUCTURA") => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, migrationPreference: pref } : u
      ),
    }));
  };

  const voluntaryDissolveDupla = () => {
    const res = applyVoluntaryDissolution(state, currentUser);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const requestBridgeLoan = (amount: number) => {
    const res = applyBridgeLoanRequest(state, currentUser, amount);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const createCleanAsymmetricMatch = (partnerUserId: string) => {
    const res = applyCleanAsymmetricMatch(state, currentUser, partnerUserId);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const createLccrAgreement = (
    pocUserId: string,
    titularGaranteId: string,
    option: PocReincorporationOption
  ) => {
    const res = applyLccrAgreement(state, pocUserId, titularGaranteId, option);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const confirmLccrInternalCompliance = (agreementId: string, complied: boolean) => {
    const agreement = state.lccrAgreements.find((a) => a.id === agreementId);
    if (!agreement) return;

    setState((prev) => ({
      ...prev,
      lccrAgreements: prev.lccrAgreements.map((a) =>
        a.id === agreementId
          ? {
              ...a,
              status: complied ? "COMPLETADO_EXITOSO" : "INCUMPLIDO",
              monthsCompleted: complied ? 4 : a.monthsCompleted,
              guarantorConfirmedPocCompliance: complied,
            }
          : a
      ),
      users: prev.users.map((u) => {
        if (u.id === agreement.titularGaranteId && complied && agreement.vipDoublePointsEligible) {
          return {
            ...u,
            rewardPoints: u.rewardPoints + 400, // Doble puntaje Sorteo Top 10%
            activeMentoredPocs: Math.max(0, u.activeMentoredPocs - 1),
          };
        }
        if (u.id === agreement.pocUserId && complied) {
          return {
            ...u,
            creditStatus: "ACTIVO",
          };
        }
        return u;
      }),
    }));
  };

  const redeemVoucher = (voucherId: string) => {
    const voucher = state.vouchers.find((v) => v.id === voucherId);
    if (!voucher) return { ok: false, message: "Vale no encontrado." };
    if (currentUser.rewardPoints < voucher.pointsCost) {
      return {
        ok: false,
        message: `Te faltan ${voucher.pointsCost - currentUser.rewardPoints} puntos para canjear este vale.`,
      };
    }

    const code = `${voucher.codePrefix}-${String(Date.now()).slice(-5)}`;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? { ...u, rewardPoints: u.rewardPoints - voucher.pointsCost }
          : u
      ),
      redeemedVoucherCodes: [
        {
          userId: currentUser.id,
          voucherId: voucher.id,
          code,
          redeemedAt: new Date().toISOString().slice(0, 10),
        },
        ...prev.redeemedVoucherCodes,
      ],
    }));

    return { ok: true, message: `Vale canjeado. Presenta tu código ${code} en ${voucher.partnerName}.`, code };
  };

  const reviewDocument = (docId: string, decision: "APROBADO" | "RECHAZADO") => {
    const doc = state.documents.find((d) => d.id === docId);
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) => (d.id === docId ? { ...d, status: decision } : d)),
      users:
        doc && decision === "APROBADO"
          ? prev.users.map((u) =>
              u.id === doc.userId
                ? {
                    ...u,
                    isVerified: true,
                    socialConditionVerified: true,
                    socialConditionLabel: `${doc.docType} validado en Backoffice TDY`,
                  }
                : u
            )
          : prev.users,
    }));
  };

  const reconcileCsvText = (csvText: string) => {
    const rows = parseStandardCsv(csvText);
    const matchedIds = new Set<string>();
    const unmatchedOps: string[] = [];

    for (const row of rows) {
      const found = state.payments.find(
        (p) =>
          p.walletProvider === row.billetera &&
          normalizeOperationNumber(p.operationNumber) === normalizeOperationNumber(row.numero_operacion)
      );
      if (found) {
        matchedIds.add(found.id);
      } else {
        unmatchedOps.push(`${row.billetera} ${row.numero_operacion} (S/ ${row.monto.toFixed(2)})`);
      }
    }

    if (matchedIds.size > 0) {
      setState((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          matchedIds.has(p.id) ? { ...p, reconciliationStatus: "CONCILIADO_CSV" } : p
        ),
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
            actorName: currentUser.fullName,
            eventType: "CONCILIACION_CSV_MASIVA",
            summary: `Conciliación CSV completada: ${matchedIds.size} pagos conciliados de ${rows.length} filas leídas.`,
            hash: generateAuditHash(`CSV|${rows.length}|${matchedIds.size}|${Date.now()}`),
          },
          ...prev.auditLogs,
        ],
      }));
    }

    return {
      matchedCount: matchedIds.size,
      rowsParsed: rows.length,
      unmatchedOps,
    };
  };

  const executeCategoryRaffle = (category: GroupCategory) => {
    const count = state.categoryActiveCounts[category];
    const ranking = state.rankingGroups.filter((g) => g.category === category);
    const evalRes = evaluateRaffleEligibility(category, count, ranking);

    if (!evalRes.isEligible || !evalRes.firstPlaceGroup) {
      return {
        ok: false,
        message: `Categoría no elegible aún: tiene ${count} grupos activos. Debe superar los 10 grupos (faltan ${evalRes.groupsNeededToUnlock}).`,
      };
    }

    const winnerIdx = Date.now() % evalRes.top10PercentPool.length;
    const top10Winner = evalRes.top10PercentPool[winnerIdx];

    setState((prev) => ({
      ...prev,
      executedRaffles: [
        {
          id: `raf-${Date.now()}`,
          category,
          executedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
          firstPlaceGroup: evalRes.firstPlaceGroup!.groupName,
          top10WinnerGroup: top10Winner.groupName,
        },
        ...prev.executedRaffles,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
          actorName: currentUser.fullName,
          eventType: "SORTEO_TOP_10_EJECUTADO",
          summary: `Sorteo ${category} (${count} grupos > 10): 1.er Puesto "${evalRes.firstPlaceGroup!.groupName}" | Ganador Top 10%: "${top10Winner.groupName}".`,
          hash: generateAuditHash(`${category}|${top10Winner.groupName}|${Date.now()}`),
        },
        ...prev.auditLogs,
      ],
    }));

    return {
      ok: true,
      message: `¡Sorteo ejecutado! Premio 1.er Puesto: ${evalRes.firstPlaceGroup.groupName}. Sorteo Top 10%: ${top10Winner.groupName}.`,
    };
  };

  const claimPointAccelerator = (acceleratorId: string) => {
    const res = applyAcceleratorClaim(state, currentUser, acceleratorId);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const submitStudentGradeBonus = (currentAvg: number, prevAvg?: number) => {
    const res = applyStudentGradeBonus(state, currentUser, currentAvg, prevAvg);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const contributeToImpactCase: TdyStoreContextValue["contributeToImpactCase"] = (params) => {
    const res = applyImpactContribution(state, params);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const certifyImpactCasePayment = (caseId: string, proofRef: string, proofNote: string) => {
    const res = applyCertifyImpactPayment(state, currentUser.fullName, caseId, proofRef, proofNote);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const submitVerifiedLoanRequest: TdyStoreContextValue["submitVerifiedLoanRequest"] = (params) => {
    const res = applyVerifiedLoanRequest(state, currentUser, params);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const approveGroupLoanRequest = (requestId: string) => {
    const res = applyApproveGroupLoan(state, currentUser, requestId);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const rejectGroupLoanRequest = (requestId: string) => {
    const res = applyRejectGroupLoan(state, currentUser, requestId);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const resolveGroupPeerAlert = (
    alertId: string,
    modality: "RESCATE_AMISTOSO" | "PAGO_LIBERADOR_CON_REPORTE"
  ) => {
    const res = applyResolveGroupPeerAlert(state, currentUser, alertId, modality);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const toggleStrictPilotVideoMode = () => {
    setState((prev) => ({
      ...prev,
      strictPilotVideoMode: !prev.strictPilotVideoMode,
    }));
  };

  const setVideoRetentionDays = (days: 30 | 60 | 90) => {
    setState((prev) => ({ ...prev, videoRetentionDays: days }));
  };

  const purgeExpiredVideos = () => {
    const res = applyPurgeExpiredVideos(state, currentUser.fullName);
    setState(res.nextState);
    return { purgedCount: res.purgedCount };
  };

  const toggleFreezeUserAccount = (userId: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, accountFrozen: !u.accountFrozen } : u
      ),
    }));
  };

  const resetDemoState = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_TDY_STATE);
    setCurrentUserId(INITIAL_TDY_STATE.users[0].id);
    setSeniorMode(false);
  };

  const sponsorGraduationCase = (
    caseId: string,
    modality: SponsorModality,
    customSponsorName?: string,
    monthlyAmountSoles?: number,
    monthsCommitted?: 1 | 2 | 3 | 4,
    isAnonymous?: boolean,
    isBrand?: boolean
  ) => {
    const res = applySponsorGraduationCase(
      state,
      currentUser,
      caseId,
      modality,
      customSponsorName,
      monthlyAmountSoles,
      monthsCommitted,
      Boolean(isAnonymous),
      Boolean(isBrand)
    );
    if (res.nextState) {
      setState(res.nextState);
      const target = (state.graduationCases || []).find((c) => c.id === caseId);
      fetch("/api/graduation-cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId,
          sponsorName: customSponsorName || currentUser.fullName,
          isAnonymous: Boolean(isAnonymous),
          isBrand: Boolean(isBrand),
          monthlyAmountSoles: monthlyAmountSoles || 40,
          monthsCommitted: monthsCommitted || 1,
          joinedMonth: Math.min(4, target?.currentMonth || 1),
        }),
      }).catch(() => {
        // Persistencia optimista ya aplicada
      });
    }
    return { ok: res.ok, message: res.message };
  };

  const payGraduationMemberShare = (caseId: string) => {
    const res = applyPayGraduationMemberShare(state, currentUser, caseId);
    if (res.nextState) setState(res.nextState);
    return { ok: res.ok, message: res.message };
  };

  const updateUserIdentity = (badgeTheme: BadgeTheme, gender: UserGender) => {
    setState((prev) => applyUpdateUserIdentity(prev, currentUser.id, badgeTheme, gender));
  };

  return (
    <TdyStoreContext.Provider
      value={{
        state,
        currentUser,
        seniorMode,
        setSeniorMode,
        selectProfileById,
        loginWithDniPin,
        registerClient,
        requestNewLoan,
        submitVerifiedLoanRequest,
        approveGroupLoanRequest,
        rejectGroupLoanRequest,
        resolveGroupPeerAlert,
        toggleStrictPilotVideoMode,
        setVideoRetentionDays,
        purgeExpiredVideos,
        toggleFreezeUserAccount,
        prepayLoan,
        recordPayment,
        setMigrationPreference,
        voluntaryDissolveDupla,
        requestBridgeLoan,
        createCleanAsymmetricMatch,
        createLccrAgreement,
        confirmLccrInternalCompliance,
        redeemVoucher,
        reviewDocument,
        reconcileCsvText,
        executeCategoryRaffle,
        claimPointAccelerator,
        submitStudentGradeBonus,
        contributeToImpactCase,
        certifyImpactCasePayment,
        sponsorGraduationCase,
        payGraduationMemberShare,
        updateUserIdentity,
        resetDemoState,
      }}
    >
      <div className={seniorMode ? "senior-mode min-h-screen" : "min-h-screen"}>{children}</div>
    </TdyStoreContext.Provider>
  );
}

export function useTdyStore() {
  const ctx = useContext(TdyStoreContext);
  if (!ctx) throw new Error("useTdyStore debe usarse dentro de TdyStoreProvider");
  return ctx;
}
