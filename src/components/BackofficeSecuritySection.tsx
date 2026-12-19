"use client";

import React, { useState } from "react";
import { Lock, ShieldAlert, Trash2, Unlock, Video } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { evaluateVideoRetentionStatus } from "@/lib/security-solidarity-engine";

export function BackofficeSecuritySection() {
  const {
    state,
    toggleStrictPilotVideoMode,
    setVideoRetentionDays,
    purgeExpiredVideos,
    toggleFreezeUserAccount,
  } = useTdyStore();

  const [secMsg, setSecMsg] = useState<string | null>(null);
  const todayIso = new Date().toISOString().slice(0, 10);

  const loansWithVideo = state.loans.filter((l) => Boolean(l.videoStorageRef));

  return (
    <section className="cred-card rounded-3xl p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Video className="h-4 w-4" />
            Seguridad Antifraude 4 Capas &amp; Purga de Videos Google Drive (Ley 29733)
          </span>
          <h3 className="mt-1 text-lg font-extrabold text-white">
            Control de Videos de Confirmación y Bloqueo por Robo/Pérdida
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={toggleStrictPilotVideoMode}
            className={`rounded-xl px-3 py-2 font-extrabold transition ${
              state.strictPilotVideoMode
                ? "bg-amber-400 text-slate-950"
                : "bg-slate-900 text-amber-200 ring-1 ring-amber-400/35"
            }`}
          >
            Modo Piloto Estricto (Video en todos):{" "}
            {state.strictPilotVideoMode ? "ACTIVO" : "SOLO > S/ 200"}
          </button>

          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-950 px-2.5 py-1.5 ring-1 ring-slate-700">
            <span className="text-slate-400">Purgar tras pago:</span>
            {([30, 60, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setVideoRetentionDays(d)}
                className={`rounded-lg px-2 py-1 font-bold ${
                  state.videoRetentionDays === d
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {secMsg && (
        <div className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3 text-xs text-emerald-100">
          {secMsg}
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* Lista de Videos en Google Drive y Purga Ley 29733 */}
        <div className="rounded-2xl bg-slate-950/85 p-4 text-xs ring-1 ring-slate-800">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-white">
              Videos de Confirmación en Google Drive ({loansWithVideo.length})
            </span>
            <button
              type="button"
              onClick={() => {
                const { purgedCount } = purgeExpiredVideos();
                setSecMsg(
                  purgedCount > 0
                    ? `Purga Ley 29733 ejecutada: ${purgedCount} video(s) de préstamos ya pagados eliminados (solo se conserva Hash Audit Trail).`
                    : "No hay videos vencidos listos para purgar con el plazo actual."
                );
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Ejecutar Purga Ley 29733
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {loansWithVideo.map((loan) => {
              const ret = evaluateVideoRetentionStatus({
                hasVideo: Boolean(loan.videoStorageRef),
                alreadyPurged: Boolean(loan.videoPurged),
                loanStatus: loan.status,
                paidDateIso: loan.paidDate,
                retentionDays: state.videoRetentionDays,
                todayIso,
              });
              return (
                <div
                  key={loan.id}
                  className="rounded-xl bg-slate-900 p-3 ring-1 ring-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">
                      {loan.borrowerName} (S/ {loan.principalAmount})
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        ret.state === "PROTEGIDO_VIGENTE"
                          ? "bg-amber-400/20 text-amber-200"
                          : ret.state === "LISTO_PARA_PURGA"
                            ? "bg-emerald-500/20 text-emerald-200"
                            : "bg-slate-700 text-slate-300"
                      }`}
                    >
                      {ret.state}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-300">{ret.label}</div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-400">
                    Drive: {loan.videoPurged ? "[ARCHIVO ELIMINADO — SOLO HASH]" : loan.videoStorageRef}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-2.5 text-[11px] text-slate-400">
            Automatización gratis incluida: pega <code>scripts/google-drive-video-purge.gs</code> en Google Apps Script para purga diaria automática en tu Drive Pro.
          </p>
        </div>

        {/* Botón de Pánico / Congelamiento Preventivo por Robo o Pérdida */}
        <div className="rounded-2xl bg-slate-950/85 p-4 text-xs ring-1 ring-slate-800">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <ShieldAlert className="h-4 w-4 text-rose-300" />
            Capa 4 — Congelamiento Preventivo (Celular Perdido / Robado)
          </div>
          <p className="mt-1 text-[11px] text-slate-300">
            Bloquea en 1 clic cualquier solicitud de préstamo si un cliente, su dupla o su tutor reporta pérdida de celular.
          </p>
          <div className="mt-3 space-y-2">
            {state.users
              .filter((u) => u.role === "CLIENTE")
              .slice(0, 5)
              .map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-900 px-3 py-2"
                >
                  <div>
                    <div className="font-bold text-white">{u.fullName}</div>
                    <div className="text-[10px] text-slate-400">
                      {u.walletProvider} {u.walletPhone} •{" "}
                      {u.accountFrozen ? "CONGELADA" : "OPERATIVA"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFreezeUserAccount(u.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold ${
                      u.accountFrozen
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40 hover:bg-rose-500 hover:text-white"
                    }`}
                  >
                    {u.accountFrozen ? (
                      <>
                        <Unlock className="h-3.5 w-3.5" />
                        Reactivar
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        Congelar
                      </>
                    )}
                  </button>
                </div>
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}
