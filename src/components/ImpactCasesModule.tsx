"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Heart,
  MessageCircle,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { buildImpactShareUrl } from "@/lib/impact-engine";
import { buildWhatsAppLink, formatSoles } from "@/lib/utils";
import { Stage1GraduationSection } from "@/components/Stage1GraduationSection";
import type { ImpactCaseRecord, WalletProvider } from "@/lib/types";

const VERTICAL_LABEL = {
  MUJER_EMPRENDEDORA: "Mujer Emprendedora",
  ESTUDIANTE_UNIVERSITARIO: "Estudiante Universitario",
  ADULTO_MAYOR_60: "Adulto Mayor (+60)",
};

export function ImpactCasesModule() {
  const { state, contributeToImpactCase } = useTdyStore();

  const [selectedCase, setSelectedCase] = useState<ImpactCaseRecord | null>(null);
  const [patronName, setPatronName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [patronPhone, setPatronPhone] = useState("");
  const [walletProvider, setWalletProvider] = useState<WalletProvider>("YAPE");
  const [operationNumber, setOperationNumber] = useState("");
  const [amount, setAmount] = useState("50");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const activeCases = useMemo(
    () => (state.impactCases || []).filter((c) => c.status === "ACTIVO"),
    [state.impactCases]
  );
  const completedCases = useMemo(
    () => (state.impactCases || []).filter((c) => c.status === "CUMPLIDO_CERTIFICADO"),
    [state.impactCases]
  );

  const handleCopyShareLink = (slug: string, source: "tiktok" | "facebook" | "whatsapp") => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://tdyapp.vercel.app";
    const url = buildImpactShareUrl(origin, slug, source);
    navigator.clipboard?.writeText(url);
    setCopiedSlug(`${slug}-${source}`);
    setTimeout(() => setCopiedSlug(null), 1800);
  };

  const handleContribute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;
    const res = contributeToImpactCase({
      caseId: selectedCase.id,
      patronName,
      isAnonymous,
      patronPhone,
      walletProvider,
      operationNumber,
      amount: Number.parseFloat(amount) || 0,
      utmSource: "tdy_app",
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setOperationNumber("");
      setSelectedCase(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* v2.2: Etapa 1 — Impulso Gradual (Alianza Impulsor + Miembro en Despegue) */}
      <Stage1GraduationSection />

      {/* Cabecera de Transparencia Radical */}
      <section className="cred-card rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Heart className="h-4 w-4" />
              Casos de Impacto TDY — Micro-Crowdfunding Auditado (0% Comisión)
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-white">
              3 Casos Mensuales Verificados en Campo (1 por Vertical)
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-slate-300">
              <strong>Pago directo etiquetado:</strong> TDY paga directamente el recibo o proveedor y envía al mecenas la captura certificada del pago (<strong>100% de tu aporte va al caso</strong> en cuenta separada ONG). Cumple Ley 29733: cero rostros ni datos sensibles de menores.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950/90 px-4 py-3 text-xs ring-1 ring-amber-400/35">
            <div className="text-slate-400">Fondo Solidario (Excedentes &gt; 100%)</div>
            <div className="mt-0.5 text-xl font-black text-amber-300">
              {formatSoles(state.solidarityReserveFundSoles || 0)}
            </div>
            <div className="text-[11px] text-slate-400">Reservado para casos del próximo mes</div>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-2xl border p-4 text-sm ${
            feedback.ok
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
              : "border-rose-400/40 bg-rose-500/15 text-rose-100"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 3 Casos Mensuales Activos */}
      <div className="grid gap-5 lg:grid-cols-3">
        {activeCases.map((c) => {
          const pct = Math.min(100, Math.round((c.raisedSoles / c.goalSoles) * 100));
          const caseContribs = (state.impactContributions || []).filter(
            (ic) => ic.caseId === c.id
          );
          const origin =
            typeof window !== "undefined" ? window.location.origin : "https://tdyapp.vercel.app";
          const waShareUrl = buildWhatsAppLink(
            "",
            `Mira este caso verificado en campo por TDY (${c.district}): "${c.title}". 100% del aporte se paga directo al proveedor con boleta certificada: ${buildImpactShareUrl(origin, c.slug, "whatsapp")}`
          );

          return (
            <article
              key={c.id}
              className="cred-card flex flex-col justify-between rounded-3xl p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-200">
                    {VERTICAL_LABEL[c.vertical]}
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verificado en campo
                  </span>
                </div>

                <h3 className="mt-2.5 text-base font-extrabold text-white">{c.title}</h3>
                <div className="text-[11px] text-slate-400">
                  {c.beneficiaryDisplayName} • {c.monthLabel}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-200">{c.storyDignified}</p>

                {/* Progreso y Meta */}
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-bold text-emerald-300">
                      {formatSoles(c.raisedSoles)} recaudados
                    </span>
                    <span className="text-slate-300">
                      Meta: {formatSoles(c.goalSoles)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-300 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Hitos / Milestones */}
                <div className="mt-3 space-y-1.5">
                  {c.milestones.map((m) => {
                    const unlocked = c.raisedSoles >= m.targetSoles;
                    return (
                      <div
                        key={m.id}
                        className={`rounded-xl px-2.5 py-2 text-[11px] ${
                          unlocked
                            ? "bg-emerald-500/15 text-emerald-100 ring-1 ring-emerald-400/30"
                            : "bg-slate-950/80 text-slate-300 ring-1 ring-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">
                            {unlocked ? "✓ " : "○ "}
                            {m.label}
                          </span>
                          <span className="shrink-0 font-bold">S/ {m.targetSoles}</span>
                        </div>
                        <div className="text-[10px] opacity-80">
                          Proveedor: {m.providerName}
                          {m.paidProofRef ? ` • Pagado (${m.paidProofRef})` : ""}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Muro breve de mecenas */}
                {caseContribs.length > 0 && (
                  <div className="mt-3 text-[11px] text-slate-400">
                    Últimos mecenas:{" "}
                    {caseContribs
                      .slice(0, 2)
                      .map((ic) => `${ic.patronName} (S/ ${ic.amount})`)
                      .join(" • ")}
                  </div>
                )}
              </div>

              {/* Botones de Aporte y Difusión Redes UTM */}
              <div className="mt-4 space-y-2 border-t border-emerald-500/15 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedCase(c)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  <Heart className="h-4 w-4" />
                  Aportar vía Yape / Plin / Bim (0% com.)
                </button>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(c.slug, "tiktok")}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 py-2 text-[11px] font-bold text-slate-200 ring-1 ring-slate-700 hover:bg-slate-800"
                  >
                    {copiedSlug === `${c.slug}-tiktok` ? (
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )}
                    {copiedSlug === `${c.slug}-tiktok` ? "Link UTM copiado" : "Link TikTok/Redes"}
                  </button>
                  <a
                    href={waShareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500/15 py-2 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Compartir WA
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Vitrina de Casos Cumplidos (Transparencia Total) */}
      <section className="cred-card-gold rounded-3xl p-6">
        <div className="flex items-center gap-2 text-amber-300">
          <Sparkles className="h-5 w-5" />
          <h3 className="text-lg font-extrabold">
            Casos Cumplidos — Transparencia Total (Pruebas de Pago Certificadas)
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-200">
          Cada caso completado muestra públicamente la referencia de pago directo al proveedor y su resultado verificado en menos de 72 horas.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {completedCases.map((cc) => (
            <div
              key={cc.id}
              className="rounded-2xl border border-amber-400/35 bg-slate-950/85 p-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-white">{cc.title}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  100% CERTIFICADO
                </span>
              </div>
              <p className="mt-1.5 text-slate-300">{cc.storyDignified}</p>
              <div className="mt-2.5 rounded-xl bg-slate-900 p-3 space-y-1">
                <div>
                  <span className="text-slate-400">Comprobante pago directo: </span>
                  <code className="font-bold text-amber-300">{cc.providerPaymentProofRef}</code>
                </div>
                <div className="text-emerald-200">{cc.providerPaymentNote}</div>
                {cc.beforeAfterNote && (
                  <div className="text-slate-200">
                    <strong>Impacto verificado:</strong> {cc.beforeAfterNote}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Modal de Aporte Solidario (Cuenta Separada ONG — Yape/Plin/Bim) */}
      {selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="cred-card relative w-full max-w-md rounded-3xl p-6 text-slate-100">
            <button
              type="button"
              onClick={() => setSelectedCase(null)}
              className="absolute right-4 top-4 rounded-full bg-slate-800 p-2 text-slate-300"
              aria-label="Cerrar"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="text-xs font-bold uppercase text-emerald-300">
              Cuenta Separada ONG TDY (0% Comisión)
            </span>
            <h3 className="mt-1 text-lg font-extrabold text-white">{selectedCase.title}</h3>
            <p className="mt-1 text-xs text-slate-300">
              Yapea/Plinea al número oficial de la <strong>Cuenta Solidaria ONG: 965-812-410</strong>{" "}
              (separada de microcréditos) y registra tu operación para recibir la captura del pago directo al proveedor.
            </p>

            <form onSubmit={handleContribute} className="mt-4 space-y-3 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                <span className="text-slate-200">Aportar como &ldquo;Mecenas Anónimo&rdquo;</span>
              </label>

              {!isAnonymous && (
                <label className="block">
                  <span className="mb-1 block text-slate-300">Tu nombre o iniciales (para el muro)</span>
                  <input
                    required
                    value={patronName}
                    onChange={(e) => setPatronName(e.target.value)}
                    placeholder="Ej. Carlos R. (Iquitos / Lima)"
                    className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2 text-white"
                  />
                </label>
              )}

              <label className="block">
                <span className="mb-1 block text-slate-300">
                  Tu WhatsApp (para enviarte la boleta certificada del gasto)
                </span>
                <input
                  value={patronPhone}
                  onChange={(e) => setPatronPhone(e.target.value.replace(/\D/g, ""))}
                  maxLength={9}
                  placeholder="965000999"
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2 text-white"
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="mb-1 block text-slate-300">Billetera</span>
                  <select
                    value={walletProvider}
                    onChange={(e) => setWalletProvider(e.target.value as WalletProvider)}
                    className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-2 py-2 text-white"
                  >
                    <option value="YAPE">Yape</option>
                    <option value="PLIN">Plin</option>
                    <option value="BIM">Bim</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-slate-300">N.° Operación</span>
                  <input
                    required
                    value={operationNumber}
                    onChange={(e) => setOperationNumber(e.target.value)}
                    placeholder="IMP-99210"
                    className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-2 py-2 text-white"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-slate-300">Monto (S/)</span>
                  <input
                    required
                    type="number"
                    min="5"
                    step="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-2 py-2 text-white"
                  />
                </label>
              </div>

              <p className="text-[11px] text-slate-400">
                Si este caso alcanza el 100% de su meta, cualquier excedente pasa automáticamente al Fondo Solidario TDY del mes siguiente.
              </p>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                Registrar Aporte Solidario (S/ {amount || "0"})
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
