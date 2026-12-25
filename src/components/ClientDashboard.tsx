"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
  Info,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import {
  STANDARD_PILOT_LADDER,
  calculatePrepaymentQuote,
  evaluateBridgeLoanEligibility,
  evaluateVipAmbassadorTier,
  generateLoanSummarySheet,
  roundUpToTen,
} from "@/lib/financial-engine";
import { calculateGraduationSplit, getBadgeTitles } from "@/lib/graduation-engine";
import { openPersonalizedAgreementPdf } from "@/lib/agreement-pdf";
import { buildWhatsAppLink, formatSoles } from "@/lib/utils";
import { GroupSolidarityBanner } from "@/components/GroupSolidarityBanner";
import { LoanVerificationModal } from "@/components/LoanVerificationModal";
import type { TdyCreditStatus } from "@/lib/types";

const HUMAN_STATUS: Record<TdyCreditStatus, { label: string; tone: string }> = {
  ACTIVO: {
    label: "Al día",
    tone: "bg-emerald-500/20 text-emerald-200 ring-emerald-400/40",
  },
  VIP: {
    label: "Embajador VIP",
    tone: "bg-amber-400/20 text-amber-200 ring-amber-400/50",
  },
  MIEMBRO_DUPLA_DISUELTA: {
    label: "Historial protegido (90 días)",
    tone: "bg-sky-500/20 text-sky-200 ring-sky-400/40",
  },
  POC: {
    label: "Listo para volver",
    tone: "bg-amber-500/20 text-amber-200 ring-amber-400/50",
  },
  PTS: {
    label: "Con acompañamiento grupal",
    tone: "bg-orange-500/20 text-orange-200 ring-orange-400/50",
  },
  CII: {
    label: "Cuenta pausada",
    tone: "bg-rose-500/20 text-rose-200 ring-rose-400/50",
  },
};

export function ClientDashboard({
  onGoToPay,
  onGoToPoc,
  onGoToRanking,
}: {
  onGoToPay: (helperMode?: boolean) => void;
  onGoToPoc: () => void;
  onGoToRanking: () => void;
}) {
  const { state, currentUser, requestBridgeLoan, prepayLoan, payGraduationMemberShare } =
    useTdyStore();

  const [requestedAmount, setRequestedAmount] = useState<number>(
    Math.min(currentUser.currentCreditLimit, Math.max(50, currentUser.currentCreditLimit))
  );
  const [prepayDays, setPrepayDays] = useState<number>(12);
  const [showPrepayModal, setShowPrepayModal] = useState(false);
  const [showVerifyLoanModal, setShowVerifyLoanModal] = useState(false);
  const [showRequestDrawer, setShowRequestDrawer] = useState(false);
  const [showLadderDrawer, setShowLadderDrawer] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const activeLoan = useMemo(
    () =>
      state.loans.find(
        (l) =>
          l.borrowerId === currentUser.id &&
          l.status !== "PAGADO" &&
          l.status !== "PREPAGADO"
      ),
    [state.loans, currentUser.id]
  );

  const vipEval = useMemo(() => {
    if (currentUser.creditStatus !== "VIP") return null;
    return evaluateVipAmbassadorTier(
      currentUser.graduatedMentoredDuplas ?? 0,
      currentUser.defaultedMentoredDuplas,
      state.totalActiveFundCapitalSoles ?? 1000
    );
  }, [currentUser, state.totalActiveFundCapitalSoles]);

  const effectiveLimit = vipEval ? vipEval.effectiveCreditCap : currentUser.currentCreditLimit;
  const safeRequested = Math.min(effectiveLimit, Math.max(50, roundUpToTen(requestedAmount)));

  const summarySheet = useMemo(
    () =>
      generateLoanSummarySheet(
        safeRequested,
        currentUser.currentTem,
        currentUser.paymentFrequency
      ),
    [safeRequested, currentUser.currentTem, currentUser.paymentFrequency]
  );

  const prepayQuote = useMemo(() => {
    if (!activeLoan) return null;
    return calculatePrepaymentQuote(
      activeLoan.principalAmount,
      activeLoan.temRate,
      prepayDays
    );
  }, [activeLoan, prepayDays]);

  const bridgeEligibility = useMemo(
    () => evaluateBridgeLoanEligibility(currentUser),
    [currentUser]
  );

  const badge = HUMAN_STATUS[currentUser.creditStatus];
  const firstName = currentUser.fullName.split(" ")[0];
  const titles = getBadgeTitles(currentUser.badgeTheme || "AGUILA", currentUser.gender || "F");
  const myStage1Case = useMemo(
    () =>
      (state.graduationCases || []).find(
        (c) => c.beneficiaryUserId === currentUser.id && c.status !== "GRADUADO"
      ),
    [state.graduationCases, currentUser.id]
  );
  const isStage1 = currentUser.graduationStage === "ETAPA_1_IMPULSO" && Boolean(myStage1Case);
  const displayBadgeLabel = isStage1
    ? `${titles.stage1Title} · Etapa 1`
    : vipEval
      ? `${titles.vipTitle} (${vipEval.tier})`
      : `${titles.stage2Title} · ${badge.label}`;

  const triggerToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 5000);
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`rounded-2xl border p-3.5 text-sm font-medium ${
            toast.ok
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
              : "border-rose-400/40 bg-rose-500/15 text-rose-100"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* BLOQUE 1 — TARJETA PRINCIPAL ÚNICA (1 pantalla = 1 acción principal) */}
      <section
        className={
          currentUser.creditStatus === "VIP"
            ? "cred-card-gold rounded-3xl p-6"
            : "cred-card rounded-3xl p-6"
        }
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm text-slate-300">Hola, {firstName}</p>
            <h2 className="text-xl font-extrabold text-white">
              {isStage1
                ? "Tu Impulso Gradual (Etapa 1)"
                : activeLoan
                  ? "Tu préstamo actual"
                  : "Tu crédito disponible"}
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ring-1 ${badge.tone}`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {displayBadgeLabel}
          </span>
        </div>

        {/* Estado Etapa 1: Impulso Gradual (Rampa 100/0 -> 75/25 -> 50/50 -> 25/75 -> 0/100) */}
        {isStage1 && myStage1Case ? (
          (() => {
            const split = calculateGraduationSplit(
              myStage1Case.monthlyAmountSoles,
              myStage1Case.currentMonth,
              myStage1Case.initialCommitmentPct
            );
            return (
              <div className="mt-5 space-y-4">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-xs text-slate-400">Tu parte este mes ({split.memberPct}%)</div>
                    <div className="text-4xl font-black tracking-tight text-white">
                      {formatSoles(split.memberAmountSoles)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">
                      {titles.sponsorTitle} cubre ({split.sponsorPct}%)
                    </div>
                    <div className="text-lg font-extrabold text-emerald-300">
                      {formatSoles(split.sponsorAmountSoles)}
                    </div>
                    <div className="text-[11px] text-slate-400">Mes {myStage1Case.currentMonth} de 4</div>
                  </div>
                </div>

                {/* Rampa visual simple */}
                <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
                  {([1, 2, 3, 4] as const).map((m) => {
                    const s = calculateGraduationSplit(
                      myStage1Case.monthlyAmountSoles,
                      m,
                      myStage1Case.initialCommitmentPct
                    );
                    const done = myStage1Case.currentMonth > m;
                    const current = myStage1Case.currentMonth === m;
                    return (
                      <div
                        key={m}
                        className={`rounded-xl py-1.5 font-bold ${
                          done
                            ? "bg-emerald-500/25 text-emerald-200"
                            : current
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-900 text-slate-400"
                        }`}
                      >
                        M{m} · {s.memberPct}%
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const res = payGraduationMemberShare(myStage1Case.id);
                    triggerToast(res.ok, res.message);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400"
                >
                  <Zap className="h-5 w-5" />
                  Pagar mi parte ({formatSoles(split.memberAmountSoles)})
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                  <span>
                    Proveedor verificado: <strong className="text-white">{myStage1Case.providerName}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openPersonalizedAgreementPdf(
                        {
                          fullName: currentUser.fullName,
                          dni: currentUser.dni,
                          vertical: currentUser.vertical,
                          district: currentUser.district,
                          walletProvider: currentUser.walletProvider,
                          walletPhone: currentUser.walletPhone,
                        },
                        "etapa1"
                      )
                    }
                    className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:underline"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Ver Guía PDF (Secc. 1.5)
                  </button>
                </div>
              </div>
            );
          })()
        ) : activeLoan ? (
          (() => {
            const totalFull = Number(
              (activeLoan.principalAmount * (1 + activeLoan.temRate)).toFixed(2)
            );
            const remaining = Math.max(0, Number((totalFull - activeLoan.paidAmount).toFixed(2)));
            const pct = Math.min(100, Math.round((activeLoan.paidAmount / totalFull) * 100));

            return (
              <div className="mt-5 space-y-4">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-xs text-slate-400">Te falta pagar</div>
                    <div className="text-4xl font-black tracking-tight text-white">
                      {formatSoles(remaining)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">Fecha límite</div>
                    <div className="text-sm font-bold text-emerald-300">{activeLoan.dueDate}</div>
                    <div className="text-[11px] text-slate-400">Incluye 1 día de gracia</div>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-slate-300">
                    <span>Pagaste {formatSoles(activeLoan.paidAmount)}</span>
                    <span className="font-bold text-emerald-300">{pct}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Botón Principal Gigante */}
                <button
                  type="button"
                  onClick={() => onGoToPay(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400"
                >
                  <Zap className="h-5 w-5" />
                  Registrar mi pago ({currentUser.walletProvider})
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setPrepayDays(Math.max(1, activeLoan.elapsedDays));
                      setShowPrepayModal(true);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-amber-300 hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Pagar antes y ahorrar intereses
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRequestDrawer(!showRequestDrawer)}
                    className="font-semibold text-slate-300 hover:text-white"
                  >
                    {showRequestDrawer ? "Ocultar solicitud" : "Simular nuevo pedido"}
                  </button>
                </div>
              </div>
            );
          })()
        ) : (
          /* Estado B: Sin préstamo activo -> 1 solo foco: monto disponible y botón PEDIR */
          <div className="mt-5 space-y-4">
            <div>
              <div className="text-xs text-slate-400">Puedes pedir hasta</div>
              <div className="text-4xl font-black tracking-tight text-emerald-300">
                S/ {effectiveLimit}
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Sin cobros ocultos · Recibes en tu <strong>{currentUser.walletProvider}</strong>
              </p>
            </div>

            {currentUser.creditStatus === "MIEMBRO_DUPLA_DISUELTA" ? (
              <div className="space-y-2.5">
                {bridgeEligibility.eligible && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = requestBridgeLoan(bridgeEligibility.maxBridgeAmount);
                      triggerToast(res.ok, res.message);
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-400 py-3.5 text-base font-extrabold text-slate-950 hover:bg-sky-300"
                  >
                    Pedir préstamo puente (S/ {bridgeEligibility.maxBridgeAmount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={onGoToPoc}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-base font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  Elegir nuevo compañero sin perder mi nivel
                </button>
              </div>
            ) : currentUser.creditStatus === "POC" ? (
              <button
                type="button"
                onClick={onGoToPoc}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3.5 text-base font-extrabold text-slate-950 hover:bg-amber-300"
              >
                Elegir cómo volver a pedir préstamo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowRequestDrawer(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-base font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                <ArrowUpRight className="h-5 w-5" />
                Pedir préstamo
              </button>
            )}
          </div>
        )}

        {/* Desplegable simple para elegir monto en soles y confirmar */}
        {showRequestDrawer && (
          <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-slate-950/90 p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold text-slate-300">¿Cuánto necesitas?</span>
              <span className="text-2xl font-black text-emerald-300">S/ {safeRequested}</span>
            </div>
            <input
              type="range"
              min={50}
              max={Math.max(50, effectiveLimit)}
              step={10}
              value={safeRequested}
              onChange={(e) => setRequestedAmount(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-emerald-400"
            />
            <div className="mt-3 space-y-1.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Interés del mes (30 días):</span>
                <strong className="text-white">{formatSoles(summarySheet.totalInterest)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Total a devolver:</span>
                <strong className="text-emerald-300">
                  {formatSoles(summarySheet.totalRepayment)} ({summarySheet.installmentsCount} cuotas de{" "}
                  {formatSoles(summarySheet.installmentAmount)})
                </strong>
              </div>
              <div className="flex justify-between text-amber-300">
                <span>Ahorras frente al informal:</span>
                <strong>+{formatSoles(summarySheet.savingsVsGotaAGota)}</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowVerifyLoanModal(true)}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-200"
            >
              Continuar solicitud por S/ {safeRequested}
            </button>
          </div>
        )}
      </section>

      {/* BLOQUE 2 — AVISOS DE TU GRUPO (solo aparece si hay una acción pendiente real) */}
      <GroupSolidarityBanner onFeedback={(fb) => triggerToast(fb.ok, fb.text)} />

      {/* BLOQUE 3 — TU AVANCE EN 1 LÍNEA + ASISTENTE ADULTO MAYOR (si aplica) */}
      <section className="cred-card rounded-3xl p-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoToRanking}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-white">
                {currentUser.rewardPoints} puntos para el sorteo
              </div>
              <div className="text-xs text-slate-400">
                Toca aquí para ver premios y cómo sumar más
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setShowLadderDrawer(!showLadderDrawer)}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-500/20 hover:bg-emerald-950"
          >
            Mi escala
            {showLadderDrawer ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Escala desplegable (oculta por defecto para mantener pantalla limpia) */}
        {showLadderDrawer && (
          <div className="mt-4 border-t border-slate-800 pt-3">
            <p className="mb-2 text-xs text-slate-300">
              Cada mes puntual subes tu monto y baja tu interés (hasta el piso mínimo de 5.00%):
            </p>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              {STANDARD_PILOT_LADDER.map((step) => (
                <div
                  key={step.cycle}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-2"
                >
                  <div className="text-[11px] text-slate-400">{step.label}</div>
                  <div className="font-black text-emerald-300">S/ {step.maxCap}</div>
                  <div className="text-[11px] text-slate-300">{(step.tem * 100).toFixed(2)}%</div>
                </div>
              ))}
            </div>
            {vipEval && (
              <div className="mt-3 rounded-xl border border-amber-400/35 bg-amber-400/10 p-2.5 text-xs text-amber-100">
                <strong>{vipEval.tierLabel}:</strong> {vipEval.note}
              </div>
            )}
          </div>
        )}

        {/* Acciones secundarias discretas */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={() => onGoToPay(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:underline"
          >
            <HeartHandshake className="h-4 w-4" />
            Ayudar a pagar a un compañero
          </button>

          {currentUser.trustedAssistant && (
            <a
              href={buildWhatsAppLink(
                currentUser.trustedAssistant.phone,
                `Hola ${currentUser.trustedAssistant.name}, soy ${currentUser.fullName}. ¿Me ayudas con mi app TDY?`
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-200"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Pedir ayuda a {currentUser.trustedAssistant.relation}
            </a>
          )}
        </div>
      </section>

      {/* Modal de Prepago Anticipado sin Penalidad */}
      {showPrepayModal && activeLoan && prepayQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="cred-card w-full max-w-md rounded-3xl p-6 text-slate-100">
            <div className="flex items-center gap-2 text-amber-300">
              <Award className="h-5 w-5" />
              <h3 className="text-lg font-extrabold">Pagar antes y ahorrar</h3>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Sin multas: solo pagas el interés de los días que usaste el dinero.
            </p>

            <div className="mt-4">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Días usados:</span>
                <strong className="text-emerald-300">{prepayDays} días</strong>
              </div>
              <input
                type="range"
                min={1}
                max={29}
                value={prepayDays}
                onChange={(e) => setPrepayDays(Number(e.target.value))}
                className="mt-2 w-full accent-amber-400"
              />
            </div>

            <div className="mt-4 space-y-2 rounded-2xl bg-slate-950 p-4 text-sm ring-1 ring-amber-400/30">
              <div className="flex justify-between text-slate-300">
                <span>Préstamo:</span>
                <span>{formatSoles(prepayQuote.principal)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Interés por {prepayQuote.elapsedDays} días:</span>
                <span>{formatSoles(prepayQuote.proportionalInterest)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-2 font-bold text-white">
                <span>Total hoy:</span>
                <span>{formatSoles(prepayQuote.totalToPayToday)}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <Info className="h-4 w-4" />
                Ahorras {formatSoles(prepayQuote.interestSaved)} + 120 puntos extra.
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setShowPrepayModal(false)}
                className="flex-1 rounded-xl bg-slate-800 py-2.5 text-sm font-semibold text-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = prepayLoan(activeLoan.id, prepayDays);
                  setShowPrepayModal(false);
                  triggerToast(res.ok, res.message);
                }}
                className="flex-1 rounded-xl bg-amber-400 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
              >
                Confirmar pago
              </button>
            </div>
          </div>
        </div>
      )}

      <LoanVerificationModal
        open={showVerifyLoanModal}
        amount={safeRequested}
        onClose={() => setShowVerifyLoanModal(false)}
        onResult={(r) => {
          setShowRequestDrawer(false);
          triggerToast(r.ok, r.text);
        }}
      />
    </div>
  );
}
