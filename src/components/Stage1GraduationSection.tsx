"use client";

import React, { useState } from "react";
import { Award, BookOpen, CheckCircle2, HeartHandshake, Sparkles, TrendingUp } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { calculateGraduationSplit, getBadgeTitles } from "@/lib/graduation-engine";
import { openPersonalizedAgreementPdf } from "@/lib/agreement-pdf";
import { formatSoles } from "@/lib/utils";

export function Stage1GraduationSection() {
  const { state, currentUser, sponsorGraduationCase } = useTdyStore();
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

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
            Etapa 1 · Impulso Gradual (Sin asistencialismo)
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
        <strong>Transparencia Asociación TDY:</strong> Tu aporte solidario paga directo al proveedor y disminuye mes a mes (<code className="text-emerald-300">100% → 75% → 50% → 25% → 0%</code>) hasta que la persona se gradúa al 100%. Además, el <strong>100% de ingresos de redes sociales</strong> de estos casos financia el fondo solidario.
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

          return (
            <article
              key={c.id}
              className="cred-card rounded-3xl p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-extrabold text-emerald-200 ring-1 ring-emerald-400/35">
                    {c.status === "GRADUADO" ? titles.stage2Title : titles.stage1Title} · {titles.themeLabel}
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

              {/* Rampa visual compacta */}
              <div className="mt-3 rounded-2xl bg-slate-950/85 p-3 ring-1 ring-slate-800">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-emerald-300">{split.label}</span>
                  <span className="text-white">{formatSoles(c.monthlyAmountSoles)}/mes</span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1 text-center text-[10px]">
                  {([1, 2, 3, 4] as const).map((m) => {
                    const s = calculateGraduationSplit(c.monthlyAmountSoles, m, c.initialCommitmentPct);
                    const done = c.currentMonth > m || c.status === "GRADUADO";
                    const current = c.currentMonth === m && c.status !== "GRADUADO";
                    return (
                      <div
                        key={m}
                        className={`rounded-lg py-1 font-bold ${
                          done
                            ? "bg-emerald-500/25 text-emerald-200"
                            : current
                              ? "bg-amber-400 text-slate-950"
                              : "bg-slate-900 text-slate-400"
                        }`}
                      >
                        M{m}: {s.sponsorPct}/{s.memberPct}%
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400">
                  <span>Proveedor: <strong className="text-slate-200">{c.providerName}</strong></span>
                  {c.sponsorName && (
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {titles.sponsorTitle}: {c.sponsorName}
                    </span>
                  )}
                </div>
              </div>

              {c.status === "GRADUADO" ? (
                <div className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 py-2 font-extrabold text-emerald-200">
                  <Award className="h-4 w-4" />
                  Graduado a Etapa 2 (100% Autónomo)
                </div>
              ) : (
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => {
                      const res = sponsorGraduationCase(c.id, "UN_MES");
                      setToast({ ok: res.ok, text: res.message });
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 font-extrabold text-slate-950 hover:bg-emerald-400"
                  >
                    <HeartHandshake className="h-3.5 w-3.5" />
                    Impulsar 1 mes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = sponsorGraduationCase(c.id, "CICLO_COMPLETO");
                      setToast({ ok: res.ok, text: res.message });
                    }}
                    className="rounded-xl bg-amber-400/20 px-3 py-2 font-extrabold text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-400 hover:text-slate-950"
                  >
                    Ciclo completo (4m)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = sponsorGraduationCase(c.id, "APORTE_PARCIAL");
                      setToast({ ok: res.ok, text: res.message });
                    }}
                    className="rounded-xl bg-slate-900 px-3 py-2 font-bold text-slate-200 ring-1 ring-slate-700 hover:bg-slate-800"
                  >
                    Aporte parcial
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
