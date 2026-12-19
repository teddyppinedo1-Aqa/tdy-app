"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  MessageCircle,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { openPersonalizedAgreementPdf, type AgreementSectionId } from "@/lib/agreement-pdf";
import { buildWhatsAppLink, formatSoles } from "@/lib/utils";

export function GroupSolidarityBanner({
  onFeedback,
}: {
  onFeedback: (fb: { ok: boolean; text: string }) => void;
}) {
  const {
    state,
    currentUser,
    approveGroupLoanRequest,
    rejectGroupLoanRequest,
    resolveGroupPeerAlert,
  } = useTdyStore();

  const [pendingConfirm, setPendingConfirm] = useState<{
    alertId: string;
    modality: "RESCATE_AMISTOSO" | "PAGO_LIBERADOR_CON_REPORTE";
    amount: number;
    peerName: string;
  } | null>(null);

  if (!currentUser.groupId) return null;

  const groupRequests = (state.pendingGroupLoanRequests || []).filter(
    (r) => r.groupId === currentUser.groupId && r.status === "PENDIENTE_APROBACION"
  );
  const groupAlerts = (state.groupPeerAlerts || []).filter(
    (a) => a.groupId === currentUser.groupId && a.status === "ACTIVA"
  );

  if (groupRequests.length === 0 && groupAlerts.length === 0) return null;

  const openGuideSection = (section: AgreementSectionId) => {
    openPersonalizedAgreementPdf(
      {
        fullName: currentUser.fullName,
        dni: currentUser.dni,
        vertical: currentUser.vertical,
        district: currentUser.district,
        walletProvider: currentUser.walletProvider,
        walletPhone: currentUser.walletPhone,
        isMinorStudent: currentUser.isMinorStudent,
        guardianFullName: currentUser.legalGuardian?.fullName,
        guardianDni: currentUser.legalGuardian?.dni,
        guardianRelation: currentUser.legalGuardian?.relation,
      },
      section
    );
  };

  return (
    <div className="space-y-3">
      {/* 1. Co-Aprobación ultra simple: Nombre del grupo + Compañero pide S/ X + Aprobar / No aprobar */}
      {groupRequests.map((req) => {
        const isOwnRequest = req.requesterId === currentUser.id;
        const alreadyVoted = req.approverIds.includes(currentUser.id);
        const cleanPeerName = req.requesterName.split(" (")[0];

        return (
          <section
            key={req.id}
            className="rounded-3xl border border-emerald-400/35 bg-emerald-950/55 p-4 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-300">
                <UserCheck className="h-4 w-4" />
                Grupo: {req.groupName}
              </span>
              <button
                type="button"
                onClick={() => openGuideSection("co-aprobacion")}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-200/90 hover:text-emerald-200 hover:underline"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Ver Guía PDF (Secc. 3.1)
              </button>
            </div>

            <p className="mt-2 text-sm font-bold text-white">
              {cleanPeerName} pide <span className="text-emerald-300">{formatSoles(req.amount)}</span>. ¿Apruebas este préstamo?
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {!isOwnRequest && !alreadyVoted ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const res = approveGroupLoanRequest(req.id);
                      onFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Aprobar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = rejectGroupLoanRequest(req.id);
                      onFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-500/20 px-4 py-2.5 text-xs font-extrabold text-rose-200 ring-1 ring-rose-400/45 hover:bg-rose-500 hover:text-white"
                  >
                    <XCircle className="h-4 w-4" />
                    No aprobar
                  </button>
                </>
              ) : (
                <span className="rounded-xl bg-slate-900 px-3 py-2 text-emerald-200">
                  {isOwnRequest
                    ? "Esperando aprobación de tu grupo"
                    : "Ya registraste tu respuesta"}
                </span>
              )}
            </div>
          </section>
        );
      })}

      {/* 2. Aviso de atraso ultra simple: Quién debe + WhatsApp + 2 botones directos + Enlace Guía PDF */}
      {groupAlerts.map((alert) => {
        const cleanPeerName = alert.peerName.split(" (")[0];
        const confirmingThis = pendingConfirm?.alertId === alert.id ? pendingConfirm : null;

        return (
          <section
            key={alert.id}
            className="rounded-3xl border border-amber-400/40 bg-amber-950/35 p-4 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                Aviso de atraso · {alert.groupName}
              </span>
              <button
                type="button"
                onClick={() => openGuideSection("rescate")}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-200/90 hover:text-amber-100 hover:underline"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Ver Guía PDF (Secc. 3.2)
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-white">
                {cleanPeerName} tiene <span className="text-amber-300">{formatSoles(alert.overdueAmountSoles)}</span> pendientes hoy.
              </p>
              <a
                href={buildWhatsAppLink(
                  alert.peerPhone,
                  `Hola ${cleanPeerName}, soy ${currentUser.fullName} de "${alert.groupName}" en TDY. Te escribo con respeto porque hoy vence tu cuota de S/ ${alert.overdueAmountSoles.toFixed(2)}. ¿Cómo coordinamos?`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-500/30 hover:bg-emerald-950"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </div>

            {/* Confirmación rápida anti-toque accidental */}
            {confirmingThis ? (
              <div className="mt-3 rounded-2xl border border-amber-400/40 bg-slate-950/90 p-3">
                <p className="text-xs font-semibold text-white">
                  {confirmingThis.modality === "RESCATE_AMISTOSO"
                    ? `¿Confirmas cubrir ${formatSoles(confirmingThis.amount)} por ${confirmingThis.peerName} como Apoyo Amistoso?`
                    : `¿Confirmas pagar ${formatSoles(confirmingThis.amount)}, reportar mora y desvincular a ${confirmingThis.peerName}?`}
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingConfirm(null)}
                    className="flex-1 rounded-xl bg-slate-800 py-2 text-xs font-bold text-slate-200"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = resolveGroupPeerAlert(
                        confirmingThis.alertId,
                        confirmingThis.modality
                      );
                      setPendingConfirm(null);
                      onFeedback({ ok: res.ok, text: res.message });
                    }}
                    className={`flex-1 rounded-xl py-2 text-xs font-extrabold ${
                      confirmingThis.modality === "RESCATE_AMISTOSO"
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-rose-500 text-white"
                    }`}
                  >
                    Sí, confirmar
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() =>
                    setPendingConfirm({
                      alertId: alert.id,
                      modality: "RESCATE_AMISTOSO",
                      amount: alert.overdueAmountSoles,
                      peerName: cleanPeerName,
                    })
                  }
                  className="w-full rounded-xl bg-emerald-500 px-3 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  Cubrir {formatSoles(alert.overdueAmountSoles)} (Apoyo Amistoso)
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPendingConfirm({
                      alertId: alert.id,
                      modality: "PAGO_LIBERADOR_CON_REPORTE",
                      amount: alert.overdueAmountSoles,
                      peerName: cleanPeerName,
                    })
                  }
                  className="w-full rounded-xl bg-rose-500/20 px-3 py-2.5 text-xs font-extrabold text-rose-200 ring-1 ring-rose-400/50 hover:bg-rose-500 hover:text-white"
                >
                  Pagar, Reportar y Desvincularme
                </button>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
