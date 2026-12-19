"use client";

import React, { useMemo, useState } from "react";
import { Award, CheckCircle2, GraduationCap, Lock, Sparkles } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import {
  POINT_ACCELERATORS_CATALOG,
  SEMESTER_SOCIAL_POINTS_CAP,
  calculateRaffleTicketMultiplier,
  calculateStudentGradePoints,
} from "@/lib/impact-engine";

export function PointAcceleratorsSection() {
  const { currentUser, claimPointAccelerator, submitStudentGradeBonus } = useTdyStore();
  const [currentAvg, setCurrentAvg] = useState("16.2");
  const [prevAvg, setPrevAvg] = useState("14.8");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const visibleAccelerators = useMemo(
    () =>
      POINT_ACCELERATORS_CATALOG.filter(
        (a) => a.vertical === "TODAS" || a.vertical === currentUser.vertical
      ),
    [currentUser.vertical]
  );

  const semesterPts = currentUser.semesterSocialBonusPoints || 0;
  const semesterPct = Math.min(
    100,
    Math.round((semesterPts / SEMESTER_SOCIAL_POINTS_CAP) * 100)
  );
  const ticketInfo = calculateRaffleTicketMultiplier(
    currentUser.rewardPoints,
    currentUser.hasPunctualGroupRecord
  );
  const gradePreview = calculateStudentGradePoints(
    Number.parseFloat(currentAvg) || 0,
    Number.parseFloat(prevAvg) || undefined
  );

  return (
    <section className="cred-card rounded-3xl p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <Sparkles className="h-4 w-4" />
            Agente 5 — Modelo &ldquo;Puerta Abierta + Aceleradores de Puntos&rdquo;
          </span>
          <h3 className="mt-1 text-xl font-extrabold text-white">
            Aceleradores de Puntos para Sorteos (Equitativos y Voluntarios)
          </h3>
          <p className="mt-1 text-xs text-slate-300">
            Estas acciones <strong>no bloquean tu acceso al crédito</strong> (solo necesitas tu requisito principal de negocio o matrícula). Al cumplirlas voluntariamente multiplicas tus boletos para el Sorteo Top 10%.
          </p>
        </div>

        <div className="rounded-2xl bg-slate-950/90 p-3.5 text-xs ring-1 ring-emerald-500/30 sm:min-w-[260px]">
          <div className="flex justify-between">
            <span className="text-slate-400">Tope Equitativo Semestral:</span>
            <strong className="text-emerald-300">
              {semesterPts} / {SEMESTER_SOCIAL_POINTS_CAP} pts
            </strong>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all"
              style={{ width: `${semesterPct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px]">
            {ticketInfo.eligibleForRaffle ? (
              <Award className="h-3.5 w-3.5 text-amber-300" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-rose-300" />
            )}
            <span className={ticketInfo.eligibleForRaffle ? "text-amber-200" : "text-rose-200"}>
              {ticketInfo.reason}
            </span>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`mt-4 rounded-2xl border p-3.5 text-xs ${
            feedback.ok
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
              : "border-amber-400/40 bg-amber-500/15 text-amber-100"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Escala Gradual de Notas para Estudiantes Universitarios / Institutos */}
      {currentUser.vertical === "ESTUDIANTE_UNIVERSITARIO" && (
        <div className="mt-5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-amber-200">
            <GraduationCap className="h-4 w-4" />
            Escala Gradual por Promedio Semestral (+ Bono Superación)
          </div>
          <p className="mt-1 text-xs text-slate-200">
            13.0–14.9: <strong>+100 pts</strong> • 15.0–16.9: <strong>+200 pts</strong> • 17.0–20.0:{" "}
            <strong>+350 pts</strong> • Subir ≥ +1.0 pt frente al ciclo anterior:{" "}
            <strong>+150 pts extra</strong>.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="text-xs">
              <span className="mb-1 block text-slate-300">Promedio actual (0–20)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                max="20"
                value={currentAvg}
                onChange={(e) => setCurrentAvg(e.target.value)}
                className="w-full rounded-xl border border-amber-400/30 bg-slate-950 px-3 py-2 text-white"
              />
            </label>
            <label className="text-xs">
              <span className="mb-1 block text-slate-300">Promedio ciclo anterior (opc.)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                max="20"
                value={prevAvg}
                onChange={(e) => setPrevAvg(e.target.value)}
                className="w-full rounded-xl border border-amber-400/30 bg-slate-950 px-3 py-2 text-white"
              />
            </label>
            <div className="flex flex-col justify-end">
              <button
                type="button"
                onClick={() => {
                  const res = submitStudentGradeBonus(
                    Number.parseFloat(currentAvg) || 0,
                    Number.parseFloat(prevAvg) || undefined
                  );
                  setFeedback({ ok: res.ok, text: res.message });
                }}
                className="rounded-xl bg-amber-400 px-3 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
              >
                Acreditar +{gradePreview.rawTotalPoints} pts
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tarjetas de Acciones Aceleradoras */}
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {visibleAccelerators.map((acc) => {
          const alreadyDone = (currentUser.completedAcceleratorIds || []).includes(acc.id);
          return (
            <div
              key={acc.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-500/20 bg-slate-950/85 p-4 text-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-white">{acc.title}</span>
                  <span className="shrink-0 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-extrabold text-emerald-300">
                    +{acc.points} pts
                  </span>
                </div>
                <p className="mt-1 text-slate-300">{acc.description}</p>
                <div className="mt-1.5 text-[11px] text-slate-400">
                  Verificación: {acc.verificationHint}
                </div>
              </div>

              {alreadyDone ? (
                <div className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Acreditado en este semestre
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const res = claimPointAccelerator(acc.id);
                    setFeedback({ ok: res.ok, text: res.message });
                  }}
                  className="w-full rounded-xl bg-emerald-500/20 py-2 font-bold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500 hover:text-slate-950"
                >
                  Registrar evidencia y sumar +{acc.points} pts
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
