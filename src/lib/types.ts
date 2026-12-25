// Glosario Financiero Oficial de TDY — Tipos del Dominio (Uso obligatorio en UI y Código)

export type VipAmbassadorTier = "BRONCE" | "PLATA" | "ORO";

export type BadgeTheme = "AGUILA" | "HONOR" | "COMERCIO";

export type UserGender = "F" | "M";

export type GraduationStage = "ETAPA_1_IMPULSO" | "ETAPA_2_CREDITO";

export type SponsorModality = "UN_MES" | "CICLO_COMPLETO" | "APORTE_PARCIAL";

export type SponsorImpactTier = "BRONCE" | "PLATA" | "ORO" | "DIAMANTE";

export type TdyCreditStatus =
  | "ACTIVO"
  | "MIEMBRO_DUPLA_DISUELTA"
  | "POC" // Participante en Observación Crediticia (1.ª incidencia)
  | "PTS" // Participante bajo Tutela Solidaria (2.ª incidencia)
  | "CII" // Cuenta Inhabilitada por Incumplimiento (3.ª incidencia)
  | "VIP"; // Dupla Solidaria VIP

export type TdyVertical =
  | "MUJER_EMPRENDEDORA"
  | "ESTUDIANTE_UNIVERSITARIO"
  | "ADULTO_MAYOR_60";

export type PaymentFrequency = "SEMANAL" | "QUINCENAL" | "MENSUAL";

export type GroupCategory =
  | "DUPLA_SOLIDARIA"
  | "CUARTETO_SOLIDARIO"
  | "SEXTETO_SOLIDARIO"
  | "OCTETO_CONSOLIDADO"
  | "DUPLA_VIP";

export type CycleCode =
  | "CICLO_1_DUPLA"
  | "CICLO_2_CUARTETO"
  | "CICLO_3A_SEXTETO_NUEVA"
  | "CICLO_3B_SEXTETO_OCTETO"
  | "CICLO_4_OCTETO"
  | "FASE_FINAL_VIP";

export type WalletProvider = "YAPE" | "PLIN" | "BIM";

export type PocReincorporationOption =
  | "OPCION_A_CLIENTE_NUEVO"
  | "OPCION_B_DUPLA_DISUELTA"
  | "OPCION_C_APADRINAMIENTO_VIP";

export interface TdyUserProfile {
  id: string;
  dni: string;
  pin: string; // Piloto local (en Supabase se mapea a auth sin SMS)
  fullName: string;
  role: "CLIENTE" | "ADMIN";
  vertical: TdyVertical;
  district: string;
  businessOrStudy: string;
  creditStatus: TdyCreditStatus;
  incidencesCount: 0 | 1 | 2 | 3;
  walletProvider: WalletProvider;
  walletPhone: string;
  paymentFrequency: PaymentFrequency;
  currentCycleCode: CycleCode;
  currentCycleMonth: 1 | 2 | 3 | 4;
  currentCreditLimit: number;
  currentTem: number; // Ej. 0.0648 (6.48% TEM)
  groupId: string | null;
  groupName: string | null;
  groupCategory: GroupCategory | null;
  migrationPreference: "PENDIENTE" | "SOLICITAR_ASCENSO" | "MANTENER_ESTRUCTURA";
  seniorAccessibleMode: boolean;
  trustedAssistant?: {
    name: string;
    phone: string;
    relation: string;
  };
  referralCode: string;
  referredByVipCode?: string;
  speedScore: number; // 0 - 100
  rewardPoints: number;
  socialConditionVerified: boolean;
  socialConditionLabel: string;
  isVerified: boolean;
  activeMentoredPocs: number;
  activeMentoredDuplas: number;
  graduatedMentoredDuplas?: number;
  defaultedMentoredDuplas: number;
  availableToSponsorPoc?: boolean;
  partnerName?: string;
  partnerPhone?: string;
  // Reglas S1-S4: Blindaje 90 días, Re-emparejamiento Asimétrico y Préstamo Puente Individual
  completedPunctualCycles: number;
  historyShieldExpiresAt?: string; // YYYY-MM-DD (Ventana 90 días)
  bridgeLoanUsedInDissolution?: boolean;
  // Idea 1 (Agente 5): Aceleradores de Puntos Equitativos (Tope 500 pts / semestre)
  semesterSocialBonusPoints: number;
  completedAcceleratorIds: string[];
  hasPunctualGroupRecord: boolean;
  // v1.3: Menores de edad (16-17 años con Padre/Tutor Titular Legal) + Seguridad Antifraude
  isMinorStudent?: boolean;
  legalGuardian?: {
    fullName: string;
    dni: string;
    relation: string;
  };
  accountFrozen?: boolean;
  blockedBySubrogationSoles?: number;
  // v2.0: Consentimiento auditado de Guía y Acuerdo PDF
  agreementPdfVersion?: string;
  agreementAcceptedAt?: string;
  // v2.2: Identidad de Insignia (Águila / Honor / Comercio) + Género + Etapa 1/2
  badgeTheme?: BadgeTheme;
  gender?: UserGender;
  graduationStage?: GraduationStage;
  initialCommitmentPct?: 0 | 10 | 20;
}

export interface LoanRecord {
  id: string;
  borrowerId: string;
  borrowerName: string;
  groupId: string | null;
  principalAmount: number;
  temRate: number;
  moratoryTemRate: number;
  graceDays: number;
  paymentFrequency: PaymentFrequency;
  disbursedDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  elapsedDays: number;
  daysLate: number;
  paidAmount: number;
  status: "VIGENTE" | "PAGADO" | "PREPAGADO" | "EN_GRACIA" | "VENCIDO";
  isLccr: boolean;
  isBridgeLoan?: boolean; // S3: Préstamo Puente Individual (1 mes)
  lccrPocName?: string;
  lccrOption?: PocReincorporationOption;
  summarySheetHash: string;
  // v1.3: Video-Confirmación 5 seg + Política de Retención Google Drive (Ley 29733)
  paidDate?: string; // YYYY-MM-DD cuando pasó a PAGADO/PREPAGADO
  videoProofCode?: string;
  videoStorageRef?: string;
  videoPurged?: boolean;
}

export interface PendingGroupLoanRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  groupId: string;
  groupName: string;
  groupCategory: GroupCategory;
  amount: number;
  temRate: number;
  requiresVideo5s: boolean;
  dynamicVideoCode: string;
  approverIds: string[];
  createdAt: string;
  status: "PENDIENTE_APROBACION" | "APROBADO_DESEMBOLSADO" | "RECHAZADO_POR_GRUPO";
}

export interface GroupPeerAlertRecord {
  id: string;
  groupId: string;
  groupName: string;
  groupCategory: GroupCategory;
  peerUserId: string;
  peerName: string;
  peerPhone: string;
  daysLate: number;
  overdueAmountSoles: number;
  friendlyRescuesUsedThisCycle: number;
  status: "ACTIVA" | "RESCATE_AMISTOSO" | "PAGO_LIBERADOR_REPORTADO";
  resolvedByName?: string;
  resolvedHash?: string;
}

export interface PaymentRecord {
  id: string;
  loanId: string;
  payerUserId: string;
  payerName: string;
  recordedByUserId: string;
  recordedByName: string;
  walletProvider: WalletProvider;
  operationNumber: string;
  amount: number;
  paidAt: string;
  receiptSizeKb?: number;
  receiptPreviewUrl?: string;
  ocrConfidence?: string;
  reconciliationStatus: "PENDIENTE" | "CONCILIADO_CSV" | "CONCILIADO_MANUAL" | "OBSERVADO";
}

export interface LccrAgreementRecord {
  id: string;
  pocUserId: string;
  pocName: string;
  titularGaranteId: string;
  titularGaranteName: string;
  optionType: PocReincorporationOption;
  guarantorOwnLimit: number;
  pocBaseLimit: number;
  totalLccrAmount: number;
  status: "PROPUESTO" | "ACTIVO" | "COMPLETADO_EXITOSO" | "INCUMPLIDO";
  monthsCompleted: number;
  vipDoublePointsEligible: boolean;
  guarantorConfirmedPocCompliance: boolean | null;
  consentHash: string;
  acceptedAt: string;
}

export interface DocumentSubmission {
  id: string;
  userId: string;
  userName: string;
  vertical: TdyVertical;
  docType: string;
  fileName: string;
  fileSizeKb: number;
  status: "PENDIENTE" | "APROBADO" | "RECHAZADO";
  submittedAt: string;
  notes?: string;
}

export interface RankingGroupEntry {
  id: string;
  groupName: string;
  category: GroupCategory;
  district: string;
  punctualityPct: number;
  avgSpeedHours: number;
  points: number;
  verticalMix: string;
}

export interface PartnerVoucher {
  id: string;
  partnerName: string;
  category: string;
  district: string;
  title: string;
  description: string;
  pointsCost: number;
  codePrefix: string;
}

export interface LegalAuditEntry {
  id: string;
  timestamp: string;
  actorName: string;
  eventType: string;
  summary: string;
  hash: string;
}

export interface CleanRematchRecord {
  id: string;
  veteranUserId: string;
  veteranName: string;
  veteranCap: number;
  partnerUserId: string;
  partnerName: string;
  partnerCap: number;
  partnerType: "DUPLA_DISUELTA" | "CLIENTE_NUEVO";
  bonusPointsAwarded: number;
  crossGuaranteeProtectionActive: boolean; // S4: Antigüedad de Confianza
  createdAt: string;
  auditHash: string;
}

export interface ImpactMilestone {
  id: string;
  label: string;
  targetSoles: number;
  providerName: string;
  paidProofRef?: string;
}

export interface ImpactContribution {
  id: string;
  caseId: string;
  patronName: string; // O "Mecenas Anónimo"
  isAnonymous: boolean;
  patronPhone?: string;
  walletProvider: WalletProvider;
  operationNumber: string;
  amount: number;
  contributedAt: string;
  utmSource?: string;
  receiptSentToPatron: boolean;
}

export interface ImpactCaseRecord {
  id: string;
  slug: string;
  monthLabel: string; // Ej. "Diciembre 2026"
  vertical: TdyVertical;
  title: string;
  beneficiaryDisplayName: string; // Sin exponer nombres/datos de menores
  district: string;
  storyDignified: string;
  verifiedByFieldTeam: boolean;
  consentSignedLey29733: boolean;
  goalSoles: number;
  raisedSoles: number;
  status: "ACTIVO" | "CUMPLIDO_CERTIFICADO";
  milestones: ImpactMilestone[];
  providerPaymentProofRef?: string;
  providerPaymentNote?: string;
  beforeAfterNote?: string;
  videoLinkUrl?: string;
}

export interface GraduationSponsorPledge {
  id: string;
  sponsorName: string;
  isAnonymous?: boolean;
  isBrand?: boolean;
  monthlyAmountSoles: number;
  monthsCommitted: 1 | 2 | 3 | 4;
  joinedMonth: 1 | 2 | 3 | 4;
  joinedAt: string;
}

export interface GraduationCaseRecord {
  id: string;
  beneficiaryUserId: string;
  beneficiaryName: string;
  vertical: TdyVertical;
  district: string;
  badgeTheme: BadgeTheme;
  gender: UserGender;
  needSummary: string;
  monthlyAmountSoles: number;
  currentMonth: 1 | 2 | 3 | 4 | 5; // 5 = Graduado a Etapa 2
  initialCommitmentPct: 0 | 10 | 20;
  sponsorName?: string;
  sponsorModality?: SponsorModality;
  sponsorFundedMonths: number;
  sponsors?: GraduationSponsorPledge[];
  memberPaidCurrentMonth: boolean;
  providerName: string;
  providerProofRef?: string;
  status: "BUSCANDO_IMPULSOR" | "EN_GRADUACION" | "GRADUADO";
  utmSlug: string;
}

export interface TdyAppState {
  users: TdyUserProfile[];
  loans: LoanRecord[];
  payments: PaymentRecord[];
  lccrAgreements: LccrAgreementRecord[];
  cleanRematches: CleanRematchRecord[];
  documents: DocumentSubmission[];
  rankingGroups: RankingGroupEntry[];
  categoryActiveCounts: Record<GroupCategory, number>;
  vouchers: PartnerVoucher[];
  redeemedVoucherCodes: { userId: string; voucherId: string; code: string; redeemedAt: string }[];
  impactCases: ImpactCaseRecord[];
  impactContributions: ImpactContribution[];
  // v2.2: Etapa 1 — Impulso Gradual (Alianza Impulsor + Miembro en Despegue)
  graduationCases: GraduationCaseRecord[];
  solidarityReserveFundSoles: number; // Excedente > 100% meta para mes siguiente
  // v1.3: Configuración antifraude, videos Google Drive y solidaridad grupal
  strictPilotVideoMode: boolean;
  videoRetentionDays: 30 | 60 | 90;
  // v2.0: Capital total activo del fondo TDY (Candado CFO del 10% para préstamos VIP > S/ 500)
  totalActiveFundCapitalSoles: number;
  pendingGroupLoanRequests: PendingGroupLoanRequest[];
  groupPeerAlerts: GroupPeerAlertRecord[];
  auditLogs: LegalAuditEntry[];
  executedRaffles: {
    id: string;
    category: GroupCategory;
    executedAt: string;
    firstPlaceGroup: string;
    top10WinnerGroup: string;
  }[];
}
