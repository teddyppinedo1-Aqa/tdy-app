"use client";

import React, { useMemo, useState } from "react";
import { Lock, MessageCircle, ShieldCheck, Video, X } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { evaluateLoanSecurityRequirement } from "@/lib/security-solidarity-engine";
import { buildWhatsAppLink, formatSoles } from "@/lib/utils";

export function LoanVerificationModal({
  open,
  amount,
  onClose,
  onResult,
}: {
  open: boolean;
  amount: number;
  onClose: () => void;
  onResult: (res: { ok: boolean; text: string }) => void;
}) {
  const { state, currentUser, submitVerifiedLoanRequest } = useTdyStore();
  const [pin, setPin] = useState("123456");
  const [videoSent, setVideoSent] = useState(false);

  const dynamicCode = useMemo(
    () => String(1000 + ((amount * 17 + currentUser.dni.charCodeAt(7) * 31) % 8999)),
    [amount, currentUser.dni]
  );

  const sec = useMemo(
    () =>
      evaluateLoanSecurityRequirement({
        borrowerName: currentUser.fullName,
        amount,
        isBridgeLoan: false,
        isLccr: false,
        strictPilotMode: state.strictPilotVideoMode,
        walletRecentlyChanged: false,
        accountFrozen: Boolean(currentUser.accountFrozen),
        dateLabel: new Date().toISOString().slice(0, 10),
        dynamicCode,
      }),
    [currentUser, amount, state.strictPilotVideoMode, dynamicCode]
  );

  if (!open) return null;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitVerifiedLoanRequest({
      amount,
      pinEntered: pin,
      dynamicCode,
      videoSentConfirmed: videoSent,
    });
    onResult({ ok: res.ok, text: res.message });
    if (res.ok) {
      setVideoSent(false);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="cred-card relative w-full max-w-lg rounded-3xl p-6 text-slate-100">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-slate-800 p-2 text-slate-300"
          aria-label="Cerrar"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-emerald-300">
          <ShieldCheck className="h-5 w-5" />
          <h3 className="text-lg font-extrabold text-white">
            Blindaje Antifraude en 4 Capas — Solicitud {formatSoles(amount)}
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-300">{sec.reason}</p>

        {/* Capa 1: Cuenta destino inmutable */}
        <div className="mt-4 rounded-2xl bg-slate-950/90 p-3.5 text-xs ring-1 ring-emerald-500/25">
          <div className="font-bold text-emerald-300">Capa 1 — Cuenta Destino Inmutable</div>
          <div className="mt-1 text-slate-200">
            El desembolso solo puede acreditarse a tu billetera verificada:{" "}
            <strong>
              {currentUser.walletProvider} {currentUser.walletPhone}
            </strong>
            . Ningún tercero puede desviar el dinero a otro número.
          </div>
        </div>

        {sec.blocked ? (
          <div className="mt-4 rounded-2xl border border-rose-400/50 bg-rose-500/15 p-4 text-xs text-rose-100">
            {sec.blockReason}
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="mt-4 space-y-4 text-xs">
            {/* Capa 2: PIN Transaccional */}
            <label className="block">
              <span className="mb-1 inline-flex items-center gap-1 font-bold text-slate-200">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                Capa 2 — PIN Transaccional de 6 dígitos (Demo: 123456)
              </span>
              <input
                type="password"
                maxLength={6}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2.5 text-sm text-white"
              />
            </label>

            {/* Capa 3: Video-Confirmación de 5 segundos (si aplica por monto o Modo Piloto Estricto) */}
            {sec.requiresVideo5s && (
              <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
                <div className="flex items-center gap-1.5 font-extrabold text-amber-200">
                  <Video className="h-4 w-4" />
                  Capa 3 — Video-Confirmación de 5 seg (Código Dinámico {dynamicCode})
                </div>
                <p className="mt-1.5 rounded-xl bg-slate-950 p-3 font-medium text-white">
                  &ldquo;{sec.dynamicVideoPhrase}&rdquo;
                </p>
                <p className="mt-1.5 text-[11px] text-slate-200">
                  Privacidad Ley 29733: tu video se resguarda en Google Drive solo mientras el préstamo esté vigente y se{" "}
                  <strong>borra automáticamente tras {state.videoRetentionDays} días de cancelado</strong>.
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <a
                    href={buildWhatsAppLink(
                      "965812409",
                      `Envío mi Video-Confirmación de 5 seg TDY: "${sec.dynamicVideoPhrase}"`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 font-extrabold text-slate-950 hover:bg-amber-300"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Enviar video 5s por WhatsApp
                  </a>
                  <label className="flex items-center gap-2 text-slate-100">
                    <input
                      type="checkbox"
                      checked={videoSent}
                      onChange={(e) => setVideoSent(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    Confirmo que ya envié el video de 5 seg
                  </label>
                </div>
              </div>
            )}

            <div className="rounded-xl bg-slate-950/80 p-3 text-[11px] text-slate-300">
              <strong>Capa 4 — Co-Aprobación Solidaria:</strong> Al confirmar, se notificará a tu grupo solidario para que otorgue su aprobación antes del desembolso.
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              Validar y Enviar a Co-Aprobación del Grupo
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
