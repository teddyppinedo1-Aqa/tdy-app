"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Crown,
  Handshake,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { CleanRematchSection } from "@/components/CleanRematchSection";
import {
  VIP_MAX_ACTIVE_MENTORED_DUPLAS,
  VIP_MAX_ACTIVE_POCS,
  calculateLCCR,
  calculateVipTemRate,
} from "@/lib/financial-engine";
import { buildWhatsAppLink, formatPercent } from "@/lib/utils";
import type { PocReincorporationOption, TdyUserProfile } from "@/lib/types";

export function PocMatchmakingModule() {
  const {
    state,
    currentUser,
    createLccrAgreement,
    confirmLccrInternalCompliance,
  } = useTdyStore();

  const [subTab, setSubTab] = useState<"BOLSA_LIMPIA" | "POC_LCCR">(
    currentUser.creditStatus === "MIEMBRO_DUPLA_DISUELTA" ? "BOLSA_LIMPIA" : "POC_LCCR"
  );

  useEffect(() => {
    if (currentUser.creditStatus === "MIEMBRO_DUPLA_DISUELTA") {
      setSubTab("BOLSA_LIMPIA");
    } else if (currentUser.creditStatus === "POC") {
      setSubTab("POC_LCCR");
    }
  }, [currentUser.id, currentUser.creditStatus]);

  const [selectedOption, setSelectedOption] = useState<PocReincorporationOption>(
    "OPCION_C_APADRINAMIENTO_VIP"
  );
  const [modalCandidate, setModalCandidate] = useState<TdyUserProfile | null>(null);
  const [acceptedClause, setAcceptedClause] = useState(true);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Simulador interactivo de Mentoría VIP
  const [simCycles, setSimCycles] = useState(2);
  const [simDefaultedDuplas, setSimDefaultedDuplas] = useState(0);

  const pocUser =
    currentUser.creditStatus === "POC"
      ? currentUser
      : state.users.find((u) => u.creditStatus === "POC") ?? currentUser;

  const candidates = useMemo(() => {
    if (selectedOption === "OPCION_A_CLIENTE_NUEVO") {
      return state.users.filter(
        (u) =>
          u.role === "CLIENTE" &&
          u.creditStatus === "ACTIVO" &&
          u.currentCycleCode === "CICLO_1_DUPLA" &&
          u.currentCycleMonth === 1
      );
    }
    if (selectedOption === "OPCION_B_DUPLA_DISUELTA") {
      return state.users.filter(
        (u) => u.role === "CLIENTE" && u.creditStatus === "MIEMBRO_DUPLA_DISUELTA"
      );
    }
    return state.users.filter(
      (u) => u.role === "CLIENTE" && u.creditStatus === "VIP" && u.availableToSponsorPoc
    );
  }, [state.users, selectedOption]);

  const previewCalc = modalCandidate
    ? calculateLCCR(selectedOption, modalCandidate.currentCreditLimit)
    : null;

  const simulatedVipTem = calculateVipTemRate(simCycles, simDefaultedDuplas);

  const handleConfirmAgreement = () => {
    if (!modalCandidate) return;
    if (!acceptedClause) {
      setFeedback({
        ok: false,
        text: "Ambas partes deben aceptar la cláusula de acuerdo voluntario sin coerción.",
      });
      return;
    }
    const res = createLccrAgreement(pocUser.id, modalCandidate.id, selectedOption);
    setFeedback({ ok: res.ok, text: res.message });
    setModalCandidate(null);
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-2xl border p-4 text-sm ${
            feedback.ok
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
              : "border-rose-400/40 bg-rose-500/15 text-rose-100"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Selector de sub-módulos: Bolsa de Re-emparejamiento Limpio (S1-S4) vs Matchmaking POC */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab("BOLSA_LIMPIA")}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
            subTab === "BOLSA_LIMPIA"
              ? "bg-sky-400 text-slate-950 shadow-sm"
              : "bg-slate-900 text-sky-200 ring-1 ring-sky-400/30 hover:bg-slate-800"
          }`}
        >
          <Users className="h-4 w-4" />
          Bolsa de Re-emparejamiento Limpio &amp; Puente (S1–S4)
        </button>
        <button
          type="button"
          onClick={() => setSubTab("POC_LCCR")}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
            subTab === "POC_LCCR"
              ? "bg-amber-400 text-slate-950 shadow-sm"
              : "bg-slate-900 text-amber-200 ring-1 ring-amber-400/30 hover:bg-slate-800"
          }`}
        >
          <Handshake className="h-4 w-4" />
          Reincorporación POC (LCCR A/B/C) &amp; Mentoría VIP
        </button>
      </div>

      {/* MÓDULO S1-S4: BOLSA DE BUENOS PAGADORES & PRÉSTAMO PUENTE */}
      {subTab === "BOLSA_LIMPIA" && (
        <CleanRematchSection onFeedback={(fb) => setFeedback(fb)} />
      )}

      {/* Centro de Emparejamiento Voluntario POC (1.ª Incidencia — 3 Opciones LCCR) */}
      {subTab === "POC_LCCR" && <section className="cred-card rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Handshake className="h-4 w-4" />
              Centro de Emparejamiento Voluntario — 1.ª Incidencia (POC)
            </span>
            <h2 className="mt-1 text-xl font-extrabold text-white">
              Línea de Crédito Consolidada con Respaldo (LCCR)
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              TDY sugiere candidatos voluntarios, pero <strong>nunca obliga a nadie a avalar</strong>.
              El desembolso consolidado sale 100% a nombre del <strong>Titular Garante</strong>,
              sumando su cupo + S/ 50 del <strong>Participante en Observación Crediticia (POC)</strong>.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950/90 px-4 py-2.5 text-xs ring-1 ring-amber-400/30">
            <div className="text-slate-400">POC en reincorporación:</div>
            <div className="font-bold text-amber-200">{pocUser.fullName}</div>
            <div className="text-[11px] text-slate-400">Ciclo de observación: 4 meses (S/ 50 base)</div>
          </div>
        </div>

        {/* Selector de las 3 Opciones Oficiales */}
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[
            {
              id: "OPCION_A_CLIENTE_NUEVO" as const,
              title: "Opción A — Cliente Nuevo",
              lccr: "LCCR = S/ 100 (S/ 50 + S/ 50)",
              desc: "Desembolso al Cliente Nuevo. Si cumplen puntuales, el Cliente Nuevo avanza normal sin sanción.",
              badge: null,
            },
            {
              id: "OPCION_B_DUPLA_DISUELTA" as const,
              title: "Opción B — Miembro Dupla Disuelta",
              lccr: "LCCR = Cupo vigente + S/ 50",
              desc: "Alianza con usuario activo cuya dupla anterior se disolvió sin mora. Mantiene su progresión.",
              badge: null,
            },
            {
              id: "OPCION_C_APADRINAMIENTO_VIP" as const,
              title: "Opción C — Apadrinamiento VIP",
              lccr: "LCCR = Cupo VIP + S/ 50 (máx. S/ 1,050)",
              desc: "Si el POC cumple todo el ciclo con conformidad interna, el Cliente VIP gana DOBLE puntaje para el Top 10%.",
              badge: "RECOMENDADA",
            },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedOption(opt.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                selectedOption === opt.id
                  ? "border-emerald-400 bg-emerald-500/15"
                  : "border-slate-800 bg-slate-950/70 hover:border-emerald-500/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-white">{opt.title}</span>
                {opt.badge && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                    {opt.badge}
                  </span>
                )}
              </div>
              <div className="mt-1.5 text-xs font-bold text-emerald-300">{opt.lccr}</div>
              <p className="mt-1 text-xs text-slate-300">{opt.desc}</p>
            </button>
          ))}
        </div>

        {/* Lista de Candidatos Voluntarios Disponibles */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Candidatos voluntarios disponibles ({candidates.length})
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {candidates.map((cand) => {
              const calc = calculateLCCR(selectedOption, cand.currentCreditLimit);
              return (
                <div
                  key={cand.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-slate-950/80 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">{cand.fullName}</span>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                        Score {cand.speedScore}/100
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">
                      {cand.district} • {cand.businessOrStudy}
                    </p>
                    <div className="mt-2 rounded-xl bg-slate-900 p-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Cupo propio Titular Garante:</span>
                        <span className="font-semibold text-white">S/ {calc.guarantorOwnLimit}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Cupo base POC:</span>
                        <span className="font-semibold text-white">+ S/ {calc.pocBaseLimit}</span>
                      </div>
                      <div className="mt-1 flex justify-between border-t border-slate-800 pt-1 font-bold text-emerald-300">
                        <span>Desembolso Único LCCR:</span>
                        <span>S/ {calc.totalLccrAmount}</span>
                      </div>
                      {calc.doublePointsEligible && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                          <Sparkles className="h-3.5 w-3.5" />
                          Incentivo VIP activo: Doble puntaje Top 10% al cumplir ciclo
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setModalCandidate(cand)}
                      className="flex-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                    >
                      Proponer Acuerdo LCCR
                    </button>
                    <a
                      href={buildWhatsAppLink(
                        cand.walletPhone,
                        `Hola ${cand.fullName}, soy ${pocUser.fullName} de TDY Iquitos. Quisiera conversar contigo de manera voluntaria sobre una alianza LCCR (${selectedOption}).`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-500/30 hover:bg-emerald-950"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Acuerdos LCCR Activos + Confirmación Interna del Titular Garante */}
        {state.lccrAgreements.length > 0 && (
          <div className="mt-6 border-t border-emerald-500/20 pt-4">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
              Acuerdos LCCR Registrados (Audit Trail Legal)
            </div>
            <div className="space-y-2.5">
              {state.lccrAgreements.map((ag) => (
                <div
                  key={ag.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl bg-slate-950/90 p-4 text-xs ring-1 ring-emerald-500/25 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="font-bold text-white">
                      Titular Garante: {ag.titularGaranteName} ↔ POC: {ag.pocName}
                    </div>
                    <div className="mt-0.5 text-slate-300">
                      LCCR: <strong className="text-emerald-300">S/ {ag.totalLccrAmount}</strong> •{" "}
                      Estado: <strong className="text-amber-300">{ag.status}</strong> • Hash:{" "}
                      <code className="text-emerald-300">{ag.consentHash}</code>
                    </div>
                  </div>
                  {ag.status === "ACTIVO" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          confirmLccrInternalCompliance(ag.id, true);
                          setFeedback({
                            ok: true,
                            text: `Conformidad interna registrada: ${ag.pocName} recuperó estado ACTIVO y el Titular Garante recibió su bono de puntos.`,
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 font-bold text-slate-950"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Confirmar cumplimiento POC
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>}

      {/* Módulo de Mentoría VIP & Referidos + Transparencia PTS / CII */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="cred-card-gold rounded-3xl p-6">
          <div className="flex items-center gap-2 text-amber-300">
            <Crown className="h-5 w-5" />
            <h3 className="text-lg font-extrabold">Programa de Referidos y Mentoría VIP</h3>
          </div>
          <p className="mt-1 text-xs text-slate-200">
            Los miembros de <strong>Duplas Solidarias VIP</strong> pueden referir y apadrinar hasta{" "}
            <strong>{VIP_MAX_ACTIVE_MENTORED_DUPLAS} Duplas Iniciales</strong> y{" "}
            <strong>{VIP_MAX_ACTIVE_POCS} POC</strong> en simultáneo.
          </p>

          <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-950/85 p-3.5 ring-1 ring-amber-400/30">
            <div>
              <div className="text-[11px] uppercase text-slate-400">Tu Código Referido / Mentoría</div>
              <div className="text-lg font-black tracking-wider text-amber-300">
                {currentUser.referralCode}
              </div>
            </div>
            <div className="text-right text-xs text-slate-300">
              <div>POCs activos: {currentUser.activeMentoredPocs}/{VIP_MAX_ACTIVE_POCS}</div>
              <div>Duplas activas: {currentUser.activeMentoredDuplas}/{VIP_MAX_ACTIVE_MENTORED_DUPLAS}</div>
            </div>
          </div>

          {/* Simulador de tasa VIP */}
          <div className="mt-4 rounded-2xl bg-slate-950/75 p-4 text-xs">
            <div className="font-bold text-white">Simulador de Tasa VIP (Tope Legal BCRP 6.48%)</div>
            <div className="mt-3 space-y-3">
              <div>
                <div className="flex justify-between text-slate-300">
                  <span>Ciclos VIP puntuales (-0.5% c/4 meses):</span>
                  <strong className="text-emerald-300">{simCycles} ciclos</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  value={simCycles}
                  onChange={(e) => setSimCycles(Number(e.target.value))}
                  className="mt-1 w-full accent-emerald-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-300">
                  <span>Duplas referidas morosas (+0.5% c/u, tope 6.48%):</span>
                  <strong className="text-rose-300">{simDefaultedDuplas} duplas</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  value={simDefaultedDuplas}
                  onChange={(e) => setSimDefaultedDuplas(Number(e.target.value))}
                  className="mt-1 w-full accent-rose-400"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-900 p-3">
                <span className="text-slate-300">Tasa resultante VIP:</span>
                <span className="text-lg font-black text-amber-300">
                  {formatPercent(simulatedVipTem)} TEM
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Escalera de 3 Faltas: POC -> PTS -> CII */}
        <section className="cred-card rounded-3xl p-6">
          <div className="flex items-center gap-2 text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
            <h3 className="text-lg font-extrabold text-white">
              Reglas Claras de Reincorporación (Glosario Oficial TDY)
            </h3>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5">
              <div className="font-bold text-amber-200">
                1.ª Incidencia — Participante en Observación Crediticia (POC)
              </div>
              <p className="mt-1 text-slate-200">
                Tras cancelar deuda vencida (con 1 día de gracia y mora legal BCRP), el grupo pierde descuentos (vuelve a 6.48% TEM) y el POC elige Opción A, B o C con Línea Consolidada (LCCR) por 4 meses en S/ 50.
              </p>
            </div>

            <div className="rounded-2xl border border-orange-400/30 bg-orange-500/10 p-3.5">
              <div className="font-bold text-orange-200">
                2.ª Incidencia — Participante bajo Tutela Solidaria (PTS)
              </div>
              <p className="mt-1 text-slate-200">
                Retrocede a Ciclo 1 congelado en S/ 50 durante 4 meses completos y requiere vincularse obligatoriamente a una Dupla de clientes iniciales que acepten vigilar sus pagos.
              </p>
            </div>

            <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-3.5">
              <div className="font-bold text-rose-200">
                3.ª Incidencia — Cuenta Inhabilitada por Incumplimiento (CII)
              </div>
              <p className="mt-1 text-slate-200">
                Si vuelve a incumplir bajo tutela, queda retirado definitivamente de TDY. La Dupla Aval de 2.ª incidencia repite un nuevo Ciclo 1 completo.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Modal de Acuerdo Voluntario LCCR (Audit Trail Legal) */}
      {modalCandidate && previewCalc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="cred-card w-full max-w-lg rounded-3xl p-6 text-slate-100">
            <div className="flex items-center gap-2 text-emerald-300">
              <ShieldAlert className="h-5 w-5" />
              <h3 className="text-lg font-extrabold text-white">
                Modal de Acuerdo Voluntario LCCR
              </h3>
            </div>
            <p className="mt-2 text-xs text-slate-300">{previewCalc.legalNote}</p>

            <div className="mt-4 space-y-1.5 rounded-2xl bg-slate-950 p-4 text-xs ring-1 ring-emerald-500/30">
              <div className="flex justify-between">
                <span className="text-slate-400">Titular Garante / Aval Solidario:</span>
                <strong className="text-white">{modalCandidate.fullName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Participante en Observación (POC):</span>
                <strong className="text-amber-200">{pocUser.fullName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Línea Consolidada (LCCR):</span>
                <strong className="text-emerald-300">S/ {previewCalc.totalLccrAmount}</strong>
              </div>
            </div>

            <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-950/40 p-3 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={acceptedClause}
                onChange={(e) => setAcceptedClause(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-emerald-500"
              />
              <span>
                Declaramos que este acuerdo es <strong>estrictamente voluntario y directo</strong> entre Titular Garante y POC. El desembolso único se acredita al Titular Garante y TDY registrará un Audit Trail inmutable del consentimiento.
              </span>
            </label>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setModalCandidate(null)}
                className="flex-1 rounded-xl bg-slate-800 py-2.5 text-sm font-semibold text-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmAgreement}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                <CheckCircle2 className="h-4 w-4" />
                Firmar y Activar LCCR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
