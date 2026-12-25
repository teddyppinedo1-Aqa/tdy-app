"use client";

import React, { useState } from "react";
import { Award, BookOpen, HeartHandshake, Sparkles, TrendingUp, Users } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import {
  calculateGraduationSplit,
  calculateSponsorNetworkStatus,
  getBadgeTitles,
} from "@/lib/graduation-engine";
import { openPersonalizedAgreementPdf } from "@/lib/agreement-pdf";
import { SponsorImpactRanking } from "@/components/SponsorImpactRanking";
import { formatSoles } from "@/lib/utils";

export function Stage1GraduationSection() {
  const { state, currentUser, sponsorGraduationCase } = useTdyStore();
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [openJoinCaseId, setOpenJoinCaseId] = useState<string | null>(null);
  const [pledgeAmount, setPledgeAmount] = useState<number>(40);
  const [pledgeMonths, setPledgeMonths] = useState<1 | 2 | 3 | 4>(2);
  const [sponsorDisplayName, setSponsorDisplayName] = useState<string>("");
  const [isAnonymousPledge, setIsAnonymousPledge] = useState<boolean>(false);
  const [isBrandPledge, setIsBrandPledge] = useState<boolean>(false);

  const cases = state.graduationCases || [];
  if (cases.length === 0) return null;

  const openGuide = () => {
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
    );
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
            <TrendingUp className="h-4 w-4" />
            Etapa 1 · Red de Impulsores (Impulso Compartido)
          </span>
          <h2 className="text-lg font-black text-white">Impulsa una Graduación TDY</h2>
        </div>
        <button
          type="button"
          onClick={openGuide}
          className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-emerald-200 ring-1 ring-emerald-500/25 hover:bg-emerald-950"
        >
          <BookOpen className="h-3.5 w-3.5" />
          Ver Guía PDF (Secc. 1.5)
        </button>
      </div>

      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-100">
        <strong>Impulso entre varios (atomiza tu ayuda):</strong> Varios Impulsores pueden compartir un mismo caso desde S/ 20/mes y elegir cuántos meses apoyar (1 a 4). El excedente cubre meses siguientes o refuerza el Fondo Solidario.
      </div>

      {toast && (
        <div
          className={`rounded-2xl border p-3 text-xs font-semibold ${
            toast.ok
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
              : "border-rose-400/40 bg-rose-500/15 text-rose-100"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="grid gap-3">
        {cases.map((c) => {
          const titles = getBadgeTitles(c.badgeTheme, c.gender);
          const split = calculateGraduationSplit(
            c.monthlyAmountSoles,
            c.currentMonth,
            c.initialCommitmentPct
          );
          const net = calculateSponsorNetworkStatus(
            split.sponsorAmountSoles,
            c.sponsors || [],
            c.currentMonth
          );
          const isJoinOpen = openJoinCaseId === c.id;

          return (
            <article key={c.id} className="cred-card rounded-3xl p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-extrabold text-emerald-200 ring-1 ring-emerald-400/35">
                    {c.status === "GRADUADO" ? titles.stage2Title : titles.stage1Title} ·{" "}
                    {titles.themeLabel}
                  </span>
                  {c.initialCommitmentPct > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 font-bold text-amber-200 ring-1 ring-amber-400/40">
                      <Sparkles className="h-3 w-3" />
                      Compromiso Día 1 ({c.initialCommitmentPct}%)
                    </span>
                  )}
                </div>
                <span className="font-bold text-slate-300">{c.district}</span>
              </div>

              <h3 className="mt-2 text-base font-extrabold text-white">{c.beneficiaryName}</h3>
              <p className="mt-0.5 text-slate-300">{c.needSummary}</p>

              {/* Rampa + Cobertura de la Red de Impulsores */}
              <div className="mt-3 rounded-2xl bg-slate-950/85 p-3 ring-1 ring-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-1 font-bold">
                  <span className="text-emerald-300">{split.label}</span>
                  <span className="inline-flex items-center gap-1 text-white">
                    <Users className="h-3.5 w-3.5 text-emerald-400" />
                    {net.activeSponsorsCount} Impulsor(es)
                  </span>
                </div>

                {/* Barra de cobertura del mes actual */}
                <div className="mt-2">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">
                      Cubierto este mes:{" "}
                      <strong className="text-emerald-300">
                        {formatSoles(net.coveredThisMonthSoles)}
                      </strong>{" "}
                      / {formatSoles(net.monthlyTargetSoles)}
                    </span>
                    <span className="font-bold text-amber-300">
                      {net.isMonthFullyCovered
                        ? "100% cubierto"
                        : `Faltan ${formatSoles(net.remainingThisMonthSoles)}`}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300"
                      style={{ width: `${net.coveragePct}%` }}
                    />
                  </div>
                </div>

                {net.activeSponsors.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {net.activeSponsors.map((sp) => (
                      <span
                        key={sp.id}
                        className="rounded-lg bg-slate-900 px-2 py-0.5 text-[10px] text-slate-200 ring-1 ring-slate-700"
                      >
                        {sp.sponsorName}: <strong>S/ {sp.monthlyAmountSoles}/m</strong> ({sp.monthsCommitted}m)
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-2 text-[11px] text-slate-400">
                  Pago directo supervisado a: <strong className="text-slate-200">{c.providerName}</strong>
                </div>
              </div>

              {c.status === "GRADUADO" ? (
                <div className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 py-2 font-extrabold text-emerald-200">
                  <Award className="h-4 w-4" />
                  Graduado a Etapa 2 (100% Autónomo)
                </div>
              ) : isJoinOpen ? (
                <div className="mt-3 space-y-2.5 rounded-2xl border border-emerald-400/35 bg-slate-950/90 p-3">
                  <div>
                    <div className="mb-1 text-[11px] font-bold text-slate-300">
                      1. Elige tu aporte mensual (S/):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[20, 40, 80].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setPledgeAmount(val)}
                          className={`rounded-lg px-2.5 py-1.5 font-bold ${
                            pledgeAmount === val
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-900 text-slate-200"
                          }`}
                        >
                          S/ {val}
                        </button>
                      ))}
                      {net.remainingThisMonthSoles > 0 && (
                        <button
                          type="button"
                          onClick={() => setPledgeAmount(net.remainingThisMonthSoles)}
                          className={`rounded-lg px-2.5 py-1.5 font-bold ${
                            pledgeAmount === net.remainingThisMonthSoles
                              ? "bg-amber-400 text-slate-950"
                              : "bg-slate-900 text-amber-200"
                          }`}
                        >
                          Completar (S/ {net.remainingThisMonthSoles})
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 text-[11px] font-bold text-slate-300">
                      2. ¿Por cuántos meses deseas apoyar?
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {([1, 2, 3, 4] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPledgeMonths(m)}
                          className={`rounded-lg py-1.5 font-bold ${
                            pledgeMonths === m
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-900 text-slate-200"
                          }`}
                        >
                          {m === 4 ? "4m (Ciclo)" : `${m} mes${m > 1 ? "es" : ""}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-slate-800 pt-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-slate-200">
                        <input
                          type="checkbox"
                          checked={isAnonymousPledge}
                          onChange={(e) => {
                            setIsAnonymousPledge(e.target.checked);
                            if (e.target.checked) setIsBrandPledge(false);
                          }}
                          className="h-3.5 w-3.5 accent-emerald-500"
                        />
                        Mantenerme como Impulsor Anónimo
                      </label>
                      {!isAnonymousPledge && (
                        <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-emerald-200">
                          <input
                            type="checkbox"
                            checked={isBrandPledge}
                            onChange={(e) => setIsBrandPledge(e.target.checked)}
                            className="h-3.5 w-3.5 accent-emerald-500"
                          />
                          Soy Marca / Negocio Aliado
                        </label>
                      )}
                    </div>
                    {!isAnonymousPledge && (
                      <input
                        value={sponsorDisplayName}
                        onChange={(e) => setSponsorDisplayName(e.target.value)}
                        placeholder={
                          isBrandPledge
                            ? "Nombre de tu marca o negocio (ej. Botica Loreto)"
                            : `Tu nombre público (default: ${currentUser.fullName.split(" ")[0]})`
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      />
                    )}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setOpenJoinCaseId(null)}
                      className="flex-1 rounded-xl bg-slate-800 py-2 font-bold text-slate-200"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = sponsorGraduationCase(
                          c.id,
                          pledgeMonths === 4 ? "CICLO_COMPLETO" : "APORTE_PARCIAL",
                          sponsorDisplayName,
                          pledgeAmount,
                          pledgeMonths,
                          isAnonymousPledge,
                          isBrandPledge
                        );
                        setToast({ ok: res.ok, text: res.message });
                        setOpenJoinCaseId(null);
                      }}
                      className="flex-1 rounded-xl bg-emerald-500 py-2 font-extrabold text-slate-950 hover:bg-emerald-400"
                    >
                      Confirmar S/ {pledgeAmount}/m × {pledgeMonths}m
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPledgeAmount(
                      net.remainingThisMonthSoles > 0
                        ? Math.min(40, net.remainingThisMonthSoles)
                        : 20
                    );
                    setPledgeMonths(2);
                    setOpenJoinCaseId(c.id);
                  }}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  <HeartHandshake className="h-4 w-4" />
                  Unirme a la Red de Impulsores (desde S/ 20/mes)
                </button>
              )}
            </article>
          );
        })}
      </div>

      {/* Top Impulsores & Marcas con Propósito (Sellos Bronce / Plata / Oro / Diamante) */}
      <SponsorImpactRanking />
    </section>
  );
}
