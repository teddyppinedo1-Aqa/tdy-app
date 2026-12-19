"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HeartHandshake,
  MessageCircle,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import {
  evaluateGroupApprovalQuorum,
  evaluateGroupDelayAlert,
} from "@/lib/security-solidarity-engine";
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
    resolveGroupPeerAlert,
  } = useTdyStore();

  if (!currentUser.groupId) return null;

  const groupRequests = (state.pendingGroupLoanRequests || []).filter(
    (r) => r.groupId === currentUser.groupId && r.status === "PENDIENTE_APROBACION"
  );
  const groupAlerts = (state.groupPeerAlerts || []).filter(
    (a) => a.groupId === currentUser.groupId && a.status === "ACTIVA"
  );

  if (groupRequests.length === 0 && groupAlerts.length === 0) return null;

  return (
    <div className="space-y-4">
      {/* Mecanismo A: Co-Aprobación Solidaria Pre-Desembolso */}
      {groupRequests.map((req) => {
        const quorum = evaluateGroupApprovalQuorum(
          req.groupCategory,
          req.approverIds.length,
          false
        );
        const isOwnRequest = req.requesterId === currentUser.id;
        const alreadyVoted = req.approverIds.includes(currentUser.id);

        return (
          <section
            key={req.id}
            className="rounded-3xl border border-emerald-400/40 bg-emerald-950/60 p-5 text-xs"
          >
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-emerald-300">
                  <UserCheck className="h-4 w-4" />
                  Co-Aprobación Solidaria Pre-Desembolso (Antifraude Grupal)
                </span>
                <h3 className="mt-1 text-base font-extrabold text-white">
                  {req.requesterName} solicita {formatSoles(req.amount)}
                </h3>
                <p className="mt-0.5 text-slate-200">
                  {quorum.ruleLabel} • Aprobaciones actuales:{" "}
                  <strong className="text-emerald-300">
                    {req.approverIds.length} / {quorum.requiredApprovals}
                  </strong>
                  {req.requiresVideo5s
                    ? ` • Video 5s verificado (código ${req.dynamicVideoCode})`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {!isOwnRequest && !alreadyVoted ? (
                  <button
                    type="button"
                    onClick={() => {
                      const res = approveGroupLoanRequest(req.id);
                      onFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Aprobar Solicitud de mi Compañero
                  </button>
                ) : (
                  <span className="rounded-xl bg-slate-900 px-3 py-2 text-emerald-200">
                    {isOwnRequest
                      ? `Esperando ${quorum.pendingCount} aprobación(es) del grupo`
                      : "Ya registraste tu aprobación"}
                  </span>
                )}

                {currentUser.partnerPhone && (
                  <a
                    href={buildWhatsAppLink(
                      currentUser.partnerPhone,
                      `Hola equipo ${req.groupName}, se registró una solicitud TDY por S/ ${req.amount}. Por favor entra a la app TDY para confirmar tu Co-Aprobación Solidaria.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2.5 font-bold text-emerald-200 ring-1 ring-emerald-500/30"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Avisar al grupo
                  </a>
                )}
              </div>
            </div>
          </section>
        );
      })}

      {/* Mecanismo B & C: Alerta Temprana Privada al Grupo + Rescate en 2 Modalidades */}
      {groupAlerts.map((alert) => {
        const delayEval = evaluateGroupDelayAlert(alert.daysLate, 1);
        return (
          <section
            key={alert.id}
            className="rounded-3xl border border-amber-400/45 bg-amber-950/40 p-5 text-xs"
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    {delayEval.level === "ALERTA_DIA_GRACIA"
                      ? "Alerta Temprana Privada (Día 1 — Gracia Técnica)"
                      : "Alerta de Atraso Activo en tu Grupo"}
                  </span>
                  <h3 className="mt-1 text-base font-extrabold text-white">
                    {alert.peerName} tiene un saldo pendiente de{" "}
                    <span className="text-amber-300">{formatSoles(alert.overdueAmountSoles)}</span>
                  </h3>
                  <p className="mt-0.5 text-slate-200">{delayEval.message}</p>
                </div>

                <a
                  href={buildWhatsAppLink(
                    alert.peerPhone,
                    `Hola ${alert.peerName}, soy ${currentUser.fullName} de nuestro grupo TDY. Te escribo con respeto porque hoy vence tu cuota de S/ ${alert.overdueAmountSoles.toFixed(2)}. ¿Cómo podemos coordinar para mantener los beneficios del grupo?`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 font-bold text-emerald-200 ring-1 ring-emerald-500/30"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Escribirle por WhatsApp
                </a>
              </div>

              <div className="grid gap-3 pt-1 md:grid-cols-2">
                {/* Modalidad A: Rescate Solidario Amistoso */}
                <div className="rounded-2xl border border-emerald-400/30 bg-slate-950/80 p-3.5">
                  <div className="flex items-center gap-1.5 font-extrabold text-emerald-300">
                    <HeartHandshake className="h-4 w-4" />
                    Modalidad A — Rescate Solidario Amistoso (Tope 1/ciclo)
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Si tuvo una emergencia real, cubres su cuota para salvar el 100% de la tasa, puntos y ranking del grupo sin reportarlo como moroso.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const res = resolveGroupPeerAlert(alert.id, "RESCATE_AMISTOSO");
                      onFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="mt-2.5 w-full rounded-xl bg-emerald-500 py-2 font-extrabold text-slate-950 hover:bg-emerald-400"
                  >
                    Cubrir {formatSoles(alert.overdueAmountSoles)} (Apoyo Amistoso)
                  </button>
                </div>

                {/* Modalidad B: Pago Liberador con Reporte de Mora y Desvinculación */}
                <div className="rounded-2xl border border-rose-400/35 bg-slate-950/80 p-3.5">
                  <div className="flex items-center gap-1.5 font-extrabold text-rose-300">
                    <ShieldAlert className="h-4 w-4" />
                    Modalidad B — Pago Liberador + Reporte de Mora y Desvinculación
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Si es morosidad injustificada: pagas el saldo, <strong>conservas intactos tus beneficios (+100 pts Integridad)</strong>, te desvinculas y el moroso queda reportado (Subrogación Art. 1260 C.C.) hasta reembolsarte.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const res = resolveGroupPeerAlert(
                        alert.id,
                        "PAGO_LIBERADOR_CON_REPORTE"
                      );
                      onFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="mt-2.5 w-full rounded-xl bg-rose-500/20 py-2 font-extrabold text-rose-200 ring-1 ring-rose-400/50 hover:bg-rose-500 hover:text-white"
                  >
                    Pagar, Reportar Mora y Desvincularme
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
