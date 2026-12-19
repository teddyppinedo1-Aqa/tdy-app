"use client";

import React, { useMemo, useState } from "react";
import { MessageCircle, Shield } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import {
  HISTORY_SHIELD_DAYS,
  calculateAsymmetricRematch,
  evaluateBridgeLoanEligibility,
} from "@/lib/financial-engine";
import { buildWhatsAppLink } from "@/lib/utils";

export function CleanRematchSection({
  onFeedback,
}: {
  onFeedback: (fb: { ok: boolean; text: string }) => void;
}) {
  const { state, currentUser, requestBridgeLoan, createCleanAsymmetricMatch } =
    useTdyStore();

  const [bridgeAmount, setBridgeAmount] = useState<number>(280);

  const bridgeElig = useMemo(
    () => evaluateBridgeLoanEligibility(currentUser),
    [currentUser]
  );

  const cleanRematchCandidates = useMemo(
    () =>
      state.users.filter(
        (u) =>
          u.role === "CLIENTE" &&
          u.id !== currentUser.id &&
          (u.creditStatus === "MIEMBRO_DUPLA_DISUELTA" ||
            (u.creditStatus === "ACTIVO" &&
              u.currentCycleCode === "CICLO_1_DUPLA" &&
              u.currentCycleMonth === 1))
      ),
    [state.users, currentUser.id]
  );

  return (
    <div className="space-y-6">
      <section className="cred-card rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
              <Shield className="h-4 w-4" />
              Continuidad sin Castigo al Buen Pagador (Reglas S1–S4)
            </span>
            <h2 className="mt-1 text-xl font-extrabold text-white">
              Bolsa de Re-emparejamiento Asimétrico &amp; Préstamo Puente Individual
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Cuando una dupla se disuelve sin mora, tu historial, ciclo y cupo quedan{" "}
              <strong>blindados por {HISTORY_SHIELD_DAYS} días (S1)</strong>. Puedes unirte a otro buen pagador o a un Cliente Nuevo <strong>sin retroceder de nivel (S2)</strong>, protegido por{" "}
              <strong>Antigüedad de Confianza (S4)</strong>, o usar 1 mes de{" "}
              <strong>Préstamo Puente Individual (S3)</strong>.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950/90 px-4 py-3 text-xs ring-1 ring-sky-400/30">
            <div className="text-slate-400">Tu estado actual:</div>
            <div className="font-bold text-sky-200">{currentUser.creditStatus}</div>
            <div className="text-[11px] text-slate-300">
              Cupo blindado: <strong>S/ {currentUser.currentCreditLimit}</strong> • Ciclos puntuales:{" "}
              <strong>{currentUser.completedPunctualCycles}</strong>
            </div>
            {currentUser.historyShieldExpiresAt && (
              <div className="mt-0.5 text-[11px] text-emerald-300">
                Ventana 90d vigente hasta: {currentUser.historyShieldExpiresAt}
              </div>
            )}
          </div>
        </div>

        {/* Tarjeta S3: Préstamo Puente Individual de 1 Mes */}
        <div className="mt-5 rounded-2xl border border-sky-400/35 bg-sky-950/35 p-4">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="max-w-xl">
              <div className="text-sm font-extrabold text-sky-200">
                S3 — Préstamo Puente Individual (1 mes excepcional)
              </div>
              <p className="mt-1 text-xs text-slate-200">{bridgeElig.reason}</p>
            </div>

            {bridgeElig.eligible ? (
              <div className="flex flex-col gap-2 sm:min-w-[260px]">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Monto puente:</span>
                  <strong className="text-sky-300">
                    S/ {Math.min(bridgeElig.maxBridgeAmount, Math.max(50, bridgeAmount))}
                  </strong>
                </div>
                <input
                  type="range"
                  min={50}
                  max={bridgeElig.maxBridgeAmount}
                  step={10}
                  value={Math.min(bridgeElig.maxBridgeAmount, Math.max(50, bridgeAmount))}
                  onChange={(e) => setBridgeAmount(Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
                <button
                  type="button"
                  onClick={() => {
                    const targetAmt = Math.min(
                      bridgeElig.maxBridgeAmount,
                      Math.max(50, bridgeAmount)
                    );
                    const res = requestBridgeLoan(targetAmt);
                    onFeedback({ ok: res.ok, text: res.message });
                  }}
                  className="rounded-xl bg-sky-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-300"
                >
                  Activar Préstamo Puente (1 mes)
                </button>
              </div>
            ) : (
              <span className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-400">
                Cambia al perfil &ldquo;Elena (Dupla Disuelta)&rdquo; arriba para probar S3
              </span>
            )}
          </div>
        </div>

        {/* S4: Regla Antigüedad de Confianza */}
        <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-950/40 p-3.5 text-xs text-emerald-100">
          <strong className="text-emerald-300">
            Protección Antigüedad de Confianza (S4):
          </strong>{" "}
          Al formar dupla con un compañero recién conocido en la app, si cumples tu propia cuota puntual y el compañero nuevo falla en el Mes 1 (exposición S/ 50),{" "}
          <strong>NO bajas a POC ni pierdes tu nivel</strong>; solo se pausan bonos de tasa/ranking hasta regularizar.
        </div>

        {/* S2: Candidatos para Re-emparejamiento Asimétrico */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Candidatos en Bolsa Limpia — Re-emparejamiento Asimétrico ({cleanRematchCandidates.length})
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {cleanRematchCandidates.map((cand) => {
              const calc = calculateAsymmetricRematch(currentUser, cand);
              return (
                <div
                  key={cand.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-400/25 bg-slate-950/85 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">{cand.fullName}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          calc.partnerType === "CLIENTE_NUEVO"
                            ? "bg-amber-400/20 text-amber-200"
                            : "bg-sky-400/20 text-sky-200"
                        }`}
                      >
                        {calc.partnerType === "CLIENTE_NUEVO"
                          ? "Cliente Nuevo (+100 pts)"
                          : "Buen Pagador Disuelto"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">
                      {cand.district} • {cand.businessOrStudy}
                    </p>
                    <div className="mt-2 rounded-xl bg-slate-900 p-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Tu cupo preservado (sin retroceso):</span>
                        <strong className="text-emerald-300">S/ {calc.veteranKeptCap}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Cupo propio del compañero:</span>
                        <strong className="text-white">S/ {calc.partnerKeptCap}</strong>
                      </div>
                      <div className="mt-1 flex justify-between border-t border-slate-800 pt-1 text-amber-300">
                        <span>Bono por re-emparejamiento limpio:</span>
                        <strong>+{calc.bonusPointsForVeteran} pts</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const res = createCleanAsymmetricMatch(cand.id);
                        onFeedback({ ok: res.ok, text: res.message });
                      }}
                      className="flex-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                    >
                      Formar Dupla Asimétrica
                    </button>
                    <a
                      href={buildWhatsAppLink(
                        cand.walletPhone,
                        `Hola ${cand.fullName}, soy ${currentUser.fullName} de TDY Iquitos. Ambos tenemos récord limpio; ¿formamos una Dupla Asimétrica conservando cada uno su cupo?`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-500/30"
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

        {(state.cleanRematches || []).length > 0 && (
          <div className="mt-5 border-t border-sky-500/20 pt-4">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">
              Duplas Asimétricas Registradas (S2 + S4)
            </div>
            <div className="space-y-2">
              {(state.cleanRematches || []).map((rm) => (
                <div
                  key={rm.id}
                  className="rounded-xl bg-slate-950/90 p-3 text-xs ring-1 ring-sky-400/25"
                >
                  <strong className="text-white">
                    {rm.veteranName} (S/ {rm.veteranCap})
                  </strong>{" "}
                  ↔{" "}
                  <strong className="text-emerald-300">
                    {rm.partnerName} (S/ {rm.partnerCap})
                  </strong>{" "}
                  • +{rm.bonusPointsAwarded} pts • Protección S4 activa •{" "}
                  <code className="text-amber-300">{rm.auditHash}</code>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
