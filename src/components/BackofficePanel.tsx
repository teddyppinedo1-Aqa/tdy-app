"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  Check,
  Download,
  FileSpreadsheet,
  Heart,
  MessageCircle,
  ShieldCheck,
  Trophy,
  Upload,
  X,
} from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { calculateSocialImpactMetrics } from "@/lib/financial-engine";
import { buildWhatsAppLink, formatSoles, generateStandardCsvTemplate } from "@/lib/utils";
import { BackofficeSecuritySection } from "@/components/BackofficeSecuritySection";
import type { GroupCategory } from "@/lib/types";

export function BackofficePanel() {
  const {
    state,
    reviewDocument,
    reconcileCsvText,
    executeCategoryRaffle,
    certifyImpactCasePayment,
  } = useTdyStore();

  const [impactMsg, setImpactMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [csvInput, setCsvInput] = useState<string>(() =>
    generateStandardCsvTemplate(state.payments)
  );
  const [csvResult, setCsvResult] = useState<{
    matchedCount: number;
    rowsParsed: number;
    unmatchedOps: string[];
  } | null>(null);
  const [raffleFeedback, setRaffleFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const impact = useMemo(
    () => calculateSocialImpactMetrics(state.users, state.loans),
    [state.users, state.loans]
  );

  const handleDownloadCsvTemplate = () => {
    const csv = generateStandardCsvTemplate(state.payments);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "TDY_Plantilla_Conciliacion_Excel_GoogleSheets.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      setCsvInput(content);
      setCsvResult(reconcileCsvText(content));
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Tablero de Impacto Social (ONG / ProInnóvate / NESsT) */}
      <section className="cred-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <BarChart3 className="h-4 w-4" />
              Backoffice TDY — Tablero de Impacto Social (ONG / ProInnóvate / NESsT)
            </span>
            <h2 className="mt-1 text-xl font-extrabold text-white">
              Métricas de Cartera e Inclusión Financiera — Piloto Iquitos
            </h2>
          </div>
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/40">
            Respaldo compatible con Google Sheets / Drive (2 TB Pro)
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-slate-950/85 p-4 ring-1 ring-amber-400/30">
            <div className="text-xs text-slate-400">Ahorro vs. &ldquo;Gota a Gota&rdquo; (20% vs 6.48%)</div>
            <div className="mt-1 text-2xl font-black text-amber-300">
              {formatSoles(impact.totalSavingsVsGotaAGotaSoles)}
            </div>
            <div className="text-[11px] text-slate-400">Dinero retenido por familias de Iquitos</div>
          </div>

          <div className="rounded-2xl bg-slate-950/85 p-4 ring-1 ring-emerald-500/25">
            <div className="text-xs text-slate-400">Cartera Activa / PAR &gt; 7 días</div>
            <div className="mt-1 text-2xl font-black text-emerald-300">
              {formatSoles(impact.activePortfolioSoles)}
            </div>
            <div className="text-[11px] text-emerald-200">PAR 7 días: {impact.par7Pct}%</div>
          </div>

          <div className="rounded-2xl bg-slate-950/85 p-4 ring-1 ring-emerald-500/25">
            <div className="text-xs text-slate-400">Mujeres Emprendedoras / Escolaridad</div>
            <div className="mt-1 text-2xl font-black text-white">
              {impact.womenEntrepreneursPct}% / {impact.schoolRetentionVerifiedPct}%
            </div>
            <div className="text-[11px] text-slate-400">Constancias escolares sin rostros</div>
          </div>

          <div className="rounded-2xl bg-slate-950/85 p-4 ring-1 ring-emerald-500/25">
            <div className="text-xs text-slate-400">UNAP (&ge; 13) / Salud +60 años</div>
            <div className="mt-1 text-2xl font-black text-white">
              {impact.universityApprovedPct}% / {impact.seniorHealthCheckPct}%
            </div>
            <div className="text-[11px] text-slate-400">
              POC en observación: {impact.pocRehabilitatedOrActiveCount}
            </div>
          </div>
        </div>
      </section>

      {/* Conciliación Masiva CSV (Excel / Google Sheets) + Validación Documental */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="cred-card rounded-3xl p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-300">
              <FileSpreadsheet className="h-5 w-5" />
              <h3 className="text-lg font-extrabold text-white">
                Conciliación Digital CSV (Excel / Google Sheets)
              </h3>
            </div>
            <button
              type="button"
              onClick={handleDownloadCsvTemplate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-500/30 hover:bg-emerald-950"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar Plantilla CSV
            </button>
          </div>

          <p className="mt-2 text-xs text-slate-300">
            Formato estándar: <code>fecha,billetera,numero_operacion,monto,remitente</code>. Sube tu CSV o prueba el cruce inmediato con el extracto precargado.
          </p>

          <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-emerald-500/40 bg-slate-950 px-3 py-2 text-xs font-semibold text-emerald-300">
            <Upload className="h-4 w-4" />
            Subir archivo .CSV
            <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} className="hidden" />
          </label>

          <textarea
            rows={5}
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            className="mt-3 w-full rounded-2xl border border-emerald-500/25 bg-slate-950 p-3 font-mono text-xs text-emerald-100"
          />

          <button
            type="button"
            onClick={() => setCsvResult(reconcileCsvText(csvInput))}
            className="mt-3 w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
          >
            Ejecutar Cruce y Conciliación Masiva
          </button>

          {csvResult && (
            <div className="mt-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-3 text-xs text-emerald-100">
              <strong>Resultado:</strong> {csvResult.matchedCount} pagos conciliados automáticamente de{" "}
              {csvResult.rowsParsed} filas leídas.
              {csvResult.unmatchedOps.length > 0 && (
                <div className="mt-1 text-amber-200">
                  Operaciones en banco sin registro en app: {csvResult.unmatchedOps.join(", ")}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Validación Documental de 3 Verticales */}
        <section className="cred-card rounded-3xl p-6">
          <h3 className="text-lg font-extrabold text-white">
            Validación Documental (Arraigo Iquitos &amp; 3 Verticales)
          </h3>
          <p className="mt-1 text-xs text-slate-300">
            Expedientes comprimidos (&lt; 80 KB) listos para respaldo en Google Drive.
          </p>

          <div className="mt-4 space-y-2.5">
            {state.documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-950/85 p-3.5 text-xs ring-1 ring-slate-800"
              >
                <div>
                  <div className="font-bold text-white">{doc.userName}</div>
                  <div className="text-emerald-300">{doc.docType}</div>
                  <div className="text-slate-400">
                    {doc.fileName} ({doc.fileSizeKb} KB) • {doc.submittedAt}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {doc.status === "PENDIENTE" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => reviewDocument(doc.id, "APROBADO")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 font-bold text-slate-950"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Aprobar
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewDocument(doc.id, "RECHAZADO")}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1.5 font-bold text-rose-200"
                      >
                        <X className="h-3.5 w-3.5" />
                        Rechazar
                      </button>
                    </>
                  ) : (
                    <span
                      className={`rounded-full px-2.5 py-1 font-bold ${
                        doc.status === "APROBADO"
                          ? "bg-emerald-500/20 text-emerald-200"
                          : "bg-rose-500/20 text-rose-200"
                      }`}
                    >
                      {doc.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* v1.3: Seguridad Antifraude 4 Capas, Videos Google Drive y Congelamiento */}
      <BackofficeSecuritySection />

      {/* Gestor de Casos de Impacto (Idea 2 — Cuenta Separada ONG + Constancia vía WhatsApp) */}
      <section className="cred-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-emerald-300">
            <Heart className="h-5 w-5" />
            <h3 className="text-lg font-extrabold text-white">
              Gestor de Casos de Impacto (Cuenta Separada ONG — Pago Directo al Proveedor)
            </h3>
          </div>
          <span className="rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200">
            Fondo Solidario Reserva: {formatSoles(state.solidarityReserveFundSoles || 0)}
          </span>
        </div>

        {impactMsg && (
          <div className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3 text-xs text-emerald-100">
            {impactMsg.text}
          </div>
        )}

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {(state.impactCases || []).map((ic) => {
            const contribs = (state.impactContributions || []).filter(
              (c) => c.caseId === ic.id
            );
            return (
              <div
                key={ic.id}
                className="rounded-2xl bg-slate-950/85 p-4 text-xs ring-1 ring-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">{ic.title}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      ic.status === "CUMPLIDO_CERTIFICADO"
                        ? "bg-emerald-500/20 text-emerald-200"
                        : "bg-amber-400/20 text-amber-200"
                    }`}
                  >
                    {ic.status}
                  </span>
                </div>
                <div className="mt-1 text-slate-300">
                  Recaudado: <strong className="text-emerald-300">{formatSoles(ic.raisedSoles)}</strong> /{" "}
                  {formatSoles(ic.goalSoles)} • {contribs.length} mecenas
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ic.status === "ACTIVO" && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = certifyImpactCasePayment(
                          ic.id,
                          `BOL-ONG-${String(Date.now()).slice(-5)}`,
                          "Pago directo al proveedor ejecutado y auditado en campo (< 72 h)."
                        );
                        setImpactMsg({ ok: res.ok, text: res.message });
                      }}
                      className="rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      Certificar Pago Directo al Proveedor
                    </button>
                  )}
                  {contribs[0]?.patronPhone && (
                    <a
                      href={buildWhatsAppLink(
                        contribs[0].patronPhone,
                        `¡Hola ${contribs[0].patronName}! Desde TDY te enviamos la constancia certificada del pago directo al proveedor del caso "${ic.title}" (Ref: ${ic.providerPaymentProofRef || "En proceso"}). ¡Gracias por tu apoyo!`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-emerald-200 ring-1 ring-emerald-500/30"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Enviar constancia WA
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Gestor de Sorteos (> 10 Grupos) + Registro de Auditoría Legal */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="cred-card rounded-3xl p-6">
          <div className="flex items-center gap-2 text-amber-300">
            <Trophy className="h-5 w-5" />
            <h3 className="text-lg font-extrabold text-white">
              Gestor de Sorteos por Categoría (Umbral &gt; 10 Grupos)
            </h3>
          </div>

          {raffleFeedback && (
            <div
              className={`mt-3 rounded-xl border p-3 text-xs ${
                raffleFeedback.ok
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                  : "border-amber-400/40 bg-amber-500/15 text-amber-100"
              }`}
            >
              {raffleFeedback.text}
            </div>
          )}

          <div className="mt-4 space-y-2">
            {(Object.keys(state.categoryActiveCounts) as GroupCategory[]).map((cat) => {
              const count = state.categoryActiveCounts[cat];
              const eligible = count > 10;
              return (
                <div
                  key={cat}
                  className="flex items-center justify-between rounded-xl bg-slate-950/80 px-3.5 py-2.5 text-xs ring-1 ring-slate-800"
                >
                  <div>
                    <div className="font-bold text-white">{cat}</div>
                    <div className="text-slate-400">
                      {count} grupos activos — {eligible ? "Habilitado (> 10)" : "Bloqueado (≤ 10)"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = executeCategoryRaffle(cat);
                      setRaffleFeedback({ ok: res.ok, text: res.message });
                    }}
                    className={`rounded-lg px-3 py-1.5 font-bold ${
                      eligible
                        ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    Ejecutar Sorteo
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="cred-card rounded-3xl p-6">
          <div className="flex items-center gap-2 text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
            <h3 className="text-lg font-extrabold text-white">
              Audit Trail Legal &amp; Cumplimiento (Perú)
            </h3>
          </div>
          <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
            {state.auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl bg-slate-950/85 p-3 text-xs ring-1 ring-slate-800"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-300">{log.eventType}</span>
                  <code className="text-[10px] text-amber-300">{log.hash}</code>
                </div>
                <p className="mt-1 text-slate-200">{log.summary}</p>
                <div className="mt-1 text-[10px] text-slate-400">
                  {log.timestamp} • {log.actorName}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
