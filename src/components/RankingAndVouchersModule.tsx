"use client";

import React, { useMemo, useState } from "react";
import { Award, CheckCircle2, Gift, Lock, Medal, Ticket, Trophy } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { evaluateRaffleEligibility } from "@/lib/financial-engine";
import { PointAcceleratorsSection } from "@/components/PointAcceleratorsSection";
import type { GroupCategory } from "@/lib/types";

const CATEGORIES: { id: GroupCategory; label: string }[] = [
  { id: "DUPLA_SOLIDARIA", label: "Duplas" },
  { id: "CUARTETO_SOLIDARIO", label: "Cuartetos" },
  { id: "SEXTETO_SOLIDARIO", label: "Sextetos" },
  { id: "OCTETO_CONSOLIDADO", label: "Octetos" },
  { id: "DUPLA_VIP", label: "Duplas VIP" },
];

export function RankingAndVouchersModule() {
  const { state, currentUser, redeemVoucher } = useTdyStore();
  const [selectedCat, setSelectedCat] = useState<GroupCategory>("DUPLA_SOLIDARIA");
  const [voucherMsg, setVoucherMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const eligibility = useMemo(() => {
    const count = state.categoryActiveCounts[selectedCat];
    const list = state.rankingGroups.filter((g) => g.category === selectedCat);
    return evaluateRaffleEligibility(selectedCat, count, list);
  }, [state.categoryActiveCounts, state.rankingGroups, selectedCat]);

  const userVouchers = state.redeemedVoucherCodes.filter(
    (v) => v.userId === currentUser.id
  );

  return (
    <div className="space-y-6">
      {/* Idea 1 (Agente 5): Aceleradores de Puntos Equitativos */}
      <PointAcceleratorsSection />

      {/* Ranking de Velocidad y Vitrina de Sorteos (> 10 grupos) */}
      <section className="cred-card rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Trophy className="h-4 w-4" />
              Gamificación Estilo CRED — Ranking de Velocidad y Sorteos
            </span>
            <h2 className="mt-1 text-xl font-extrabold text-white">
              Premio 1.er Puesto + Sorteo Top 10% Puntual
            </h2>
            <p className="text-xs text-slate-300">
              Regla oficial TDY: el Premio Especial y el Sorteo del Top 10% se activan automáticamente cuando la categoría supera <strong>10 grupos activos (&gt; 10)</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  selectedCat === c.id
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {c.label} ({state.categoryActiveCounts[c.id]})
              </button>
            ))}
          </div>
        </div>

        {/* Estado del Umbral > 10 Grupos */}
        <div
          className={`mt-5 rounded-2xl border p-4 ${
            eligibility.isEligible
              ? "border-amber-400/40 bg-amber-400/10"
              : "border-slate-700 bg-slate-950/80"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {eligibility.isEligible ? (
                <Award className="h-6 w-6 text-amber-300" />
              ) : (
                <Lock className="h-6 w-6 text-slate-400" />
              )}
              <div>
                <div className="text-sm font-extrabold text-white">
                  {eligibility.isEligible
                    ? `¡SORTEO ACTIVO! ${eligibility.activeGroupsCount} grupos activos (> 10)`
                    : `Sorteo en preparación (${eligibility.activeGroupsCount}/11 grupos activos)`}
                </div>
                <div className="text-xs text-slate-300">
                  {eligibility.isEligible && eligibility.firstPlaceGroup
                    ? `Líder actual 1.er Puesto: ${eligibility.firstPlaceGroup.groupName} (${eligibility.firstPlaceGroup.avgSpeedHours} h promedio)`
                    : `Faltan ${eligibility.groupsNeededToUnlock} grupos activos más en esta categoría para desbloquear el Premio 1.er Puesto y el Top 10%.`}
                </div>
              </div>
            </div>

            {eligibility.isEligible && (
              <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-slate-950">
                Pool Top 10%: {eligibility.top10PercentPool.length} grupo(s) clasificado(s)
              </span>
            )}
          </div>
        </div>

        {/* Tabla de Ranking */}
        <div className="mt-4 space-y-2">
          {state.rankingGroups
            .filter((g) => g.category === selectedCat)
            .sort((a, b) => a.avgSpeedHours - b.avgSpeedHours)
            .map((g, idx) => (
              <div
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-950/80 px-4 py-3 text-sm ring-1 ring-slate-800"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-black ${
                      idx === 0
                        ? "bg-amber-400 text-slate-950"
                        : "bg-slate-800 text-emerald-300"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div>
                    <div className="font-bold text-white">{g.groupName}</div>
                    <div className="text-xs text-slate-400">
                      {g.district} • {g.verticalMix}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <div className="text-right">
                    <div className="text-slate-400">Velocidad pago</div>
                    <div className="font-bold text-emerald-300">{g.avgSpeedHours} h</div>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-400">Puntualidad</div>
                    <div className="font-bold text-white">{g.punctualityPct}%</div>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 font-bold text-amber-300">
                    <Medal className="h-3.5 w-3.5" />
                    {g.points} pts
                  </div>
                </div>
              </div>
            ))}
        </div>
      </section>

      {/* Vitrina de Vales en Comercios Aliados (Iquitos — Estilo CRED) */}
      <section className="cred-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Gift className="h-4 w-4" />
              Beneficios Locales en Iquitos (Estilo CRED)
            </span>
            <h3 className="mt-1 text-xl font-extrabold text-white">
              Vales en Comercios Aliados por Puntualidad
            </h3>
          </div>
          <div className="rounded-2xl bg-amber-400/15 px-4 py-2 text-sm font-extrabold text-amber-300 ring-1 ring-amber-400/35">
            Tus puntos disponibles: {currentUser.rewardPoints} pts
          </div>
        </div>

        {voucherMsg && (
          <div
            className={`mt-4 rounded-2xl border p-3.5 text-sm ${
              voucherMsg.ok
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                : "border-rose-400/40 bg-rose-500/15 text-rose-100"
            }`}
          >
            {voucherMsg.text}
          </div>
        )}

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {state.vouchers.map((v) => (
            <div
              key={v.id}
              className="flex flex-col justify-between rounded-2xl border border-emerald-500/20 bg-slate-950/85 p-4"
            >
              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300">
                    {v.category}
                  </span>
                  <span className="text-slate-400">{v.district}</span>
                </div>
                <div className="mt-2 text-base font-extrabold text-white">{v.title}</div>
                <div className="text-xs font-semibold text-amber-300">{v.partnerName}</div>
                <p className="mt-1.5 text-xs text-slate-300">{v.description}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = redeemVoucher(v.id);
                  setVoucherMsg({ ok: res.ok, text: res.message });
                }}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                <Ticket className="h-4 w-4" />
                Canjear por {v.pointsCost} pts
              </button>
            </div>
          ))}
        </div>

        {userVouchers.length > 0 && (
          <div className="mt-5 rounded-2xl border border-emerald-400/30 bg-emerald-950/50 p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Mis códigos de vales canjeados
            </div>
            <div className="flex flex-wrap gap-2">
              {userVouchers.map((rv, i) => (
                <div
                  key={`${rv.code}-${i}`}
                  className="rounded-xl bg-slate-950 px-3 py-2 text-xs ring-1 ring-emerald-500/30"
                >
                  <code className="font-black text-amber-300">{rv.code}</code>{" "}
                  <span className="text-slate-400">({rv.redeemedAt})</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
