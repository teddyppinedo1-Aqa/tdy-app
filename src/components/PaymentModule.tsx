"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  HeartHandshake,
  QrCode,
  Sparkles,
  Upload,
} from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { compressImageUnder80KB, formatSoles } from "@/lib/utils";
import type { WalletProvider } from "@/lib/types";

const OFFICIAL_WALLET_NUMBER =
  process.env.NEXT_PUBLIC_TDY_YAPE_NUMBER || "965-812-409";
const ACCOUNT_HOLDER =
  process.env.NEXT_PUBLIC_TDY_ACCOUNT_HOLDER ||
  "ASOCIACION CIVIL TDY (CUENTA RECAUDADORA PILOTO)";

export function PaymentModule({ defaultHelperMode = false }: { defaultHelperMode?: boolean }) {
  const { state, currentUser, recordPayment } = useTdyStore();

  const eligibleLoans = useMemo(
    () => state.loans.filter((l) => l.status !== "PAGADO" && l.status !== "PREPAGADO"),
    [state.loans]
  );

  const ownLoan = eligibleLoans.find((l) => l.borrowerId === currentUser.id);
  const [helperMode, setHelperMode] = useState(defaultHelperMode);
  const [selectedLoanId, setSelectedLoanId] = useState<string>(
    ownLoan?.id ?? eligibleLoans[0]?.id ?? ""
  );
  const [walletProvider, setWalletProvider] = useState<WalletProvider>(
    currentUser.walletProvider
  );
  const [operationNumber, setOperationNumber] = useState("");
  const [amount, setAmount] = useState("71.88");
  const [copied, setCopied] = useState(false);

  const [compressedReceipt, setCompressedReceipt] = useState<{
    dataUrl: string;
    sizeKb: number;
    fileName: string;
  } | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrMeta, setOcrMeta] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleCopyNumber = () => {
    navigator.clipboard?.writeText(OFFICIAL_WALLET_NUMBER.replace(/-/g, ""));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleReceiptChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageUnder80KB(file);
    setCompressedReceipt(compressed);
    setOcrMeta(null);
  };

  const handleGeminiOcr = async () => {
    setOcrLoading(true);
    setFeedback(null);
    try {
      const dummyPreview =
        compressedReceipt?.dataUrl ||
        "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==";

      const res = await fetch("/api/ocr-receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl: dummyPreview,
          fileName: compressedReceipt?.fileName || "captura_yape_demo.jpg",
          expectedAmount: Number.parseFloat(amount) || 71.88,
          selectedWallet: walletProvider,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || "Error al pre-leer comprobante." });
      } else {
        setWalletProvider(data.walletProvider);
        setOperationNumber(data.operationNumber);
        setAmount(String(data.amount));
        setOcrMeta(`Gemini OCR (${data.source}): confianza ${data.confidence}`);
      }
    } catch {
      setFeedback({ ok: false, text: "No se pudo contactar al servicio de pre-lectura Gemini." });
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetLoan = selectedLoanId || ownLoan?.id || eligibleLoans[0]?.id;
    if (!targetLoan) {
      setFeedback({ ok: false, text: "No hay un préstamo vigente seleccionado para abonar." });
      return;
    }
    const res = recordPayment({
      loanId: targetLoan,
      walletProvider,
      operationNumber,
      amount: Number.parseFloat(amount) || 0,
      receiptSizeKb: compressedReceipt?.sizeKb ?? 46,
      receiptPreviewUrl: compressedReceipt?.dataUrl,
      ocrConfidence: ocrMeta ?? undefined,
      helperMode,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setOperationNumber("");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Columna Izquierda: QR Oficial Empresarial y Copiado Rápido */}
      <section className="cred-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            Recaudo 100% Digital (Cero Efectivo)
          </span>
          <h2 className="mt-1 text-xl font-extrabold text-white">
            Cuenta Recaudadora Oficial TDY
          </h2>
          <p className="mt-1 text-xs text-slate-300">{ACCOUNT_HOLDER}</p>

          {/* QR Oficial SVG limpio */}
          <div className="mt-5 flex flex-col items-center rounded-2xl bg-white p-5 text-slate-900">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
              <QrCode className="h-4 w-4" />
              Yape • Plin • Bim Interoperable
            </div>
            <svg viewBox="0 0 120 120" className="my-3 h-40 w-40">
              <rect width="120" height="120" fill="#ffffff" />
              {/* Patrón QR estilizado */}
              <rect x="8" y="8" width="28" height="28" rx="4" fill="#064e3b" />
              <rect x="14" y="14" width="16" height="16" fill="#ffffff" />
              <rect x="18" y="18" width="8" height="8" fill="#064e3b" />
              <rect x="84" y="8" width="28" height="28" rx="4" fill="#064e3b" />
              <rect x="90" y="14" width="16" height="16" fill="#ffffff" />
              <rect x="94" y="18" width="8" height="8" fill="#064e3b" />
              <rect x="8" y="84" width="28" height="28" rx="4" fill="#064e3b" />
              <rect x="14" y="90" width="16" height="16" fill="#ffffff" />
              <rect x="18" y="94" width="8" height="8" fill="#064e3b" />
              <rect x="44" y="12" width="8" height="8" fill="#064e3b" />
              <rect x="58" y="12" width="12" height="8" fill="#064e3b" />
              <rect x="44" y="26" width="18" height="8" fill="#064e3b" />
              <rect x="68" y="26" width="8" height="18" fill="#064e3b" />
              <rect x="12" y="46" width="18" height="8" fill="#064e3b" />
              <rect x="38" y="44" width="44" height="32" rx="6" fill="#059669" />
              <text
                x="60"
                y="65"
                textAnchor="middle"
                fontSize="14"
                fontWeight="900"
                fill="#ffffff"
              >
                TDY
              </text>
              <rect x="90" y="48" width="18" height="8" fill="#064e3b" />
              <rect x="90" y="64" width="10" height="14" fill="#064e3b" />
              <rect x="48" y="84" width="14" height="10" fill="#064e3b" />
              <rect x="68" y="84" width="10" height="24" fill="#064e3b" />
              <rect x="86" y="88" width="22" height="8" fill="#064e3b" />
              <rect x="46" y="102" width="16" height="10" fill="#064e3b" />
              <rect x="88" y="102" width="20" height="10" fill="#064e3b" />
            </svg>

            <div className="flex w-full items-center justify-between rounded-xl bg-slate-100 px-3 py-2">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Número oficial recaudador
                </div>
                <div className="text-lg font-black tracking-wide text-slate-900">
                  {OFFICIAL_WALLET_NUMBER}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyNumber}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-emerald-500/25 bg-slate-950/75 p-3 text-xs text-slate-300">
          <strong className="text-emerald-300">Protección anti-fraude:</strong> Cada Número de Operación se valida como único por billetera. Puedes probar intentando registrar{" "}
          <code className="text-amber-300">YP-884120</code> en Yape para ver el bloqueo inmediato.
        </div>
      </section>

      {/* Columna Derecha: Registro, Compresión < 80 KB y Gemini OCR */}
      <section className="cred-card rounded-3xl p-6 lg:col-span-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold text-white">Registrar Comprobante Digital</h2>
          <button
            type="button"
            onClick={() => setHelperMode(!helperMode)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              helperMode
                ? "bg-amber-400 text-slate-950"
                : "bg-slate-900 text-emerald-200 ring-1 ring-emerald-500/30"
            }`}
          >
            <HeartHandshake className="h-3.5 w-3.5" />
            {helperMode ? "Modo: Ayudando a mi compañero" : "Ayudar a un compañero"}
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-4 flex items-start gap-2 rounded-2xl border p-3.5 text-sm ${
              feedback.ok
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                : "border-rose-400/50 bg-rose-500/15 text-rose-100"
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <label className="block text-sm">
            <span className="mb-1 block text-slate-300">
              {helperMode
                ? "Selecciona el préstamo del compañero a ayudar"
                : "Préstamo a abonar"}
            </span>
            <select
              value={selectedLoanId}
              onChange={(e) => setSelectedLoanId(e.target.value)}
              className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2.5 text-white"
            >
              {eligibleLoans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.borrowerName} — Capital S/ {l.principalAmount} {l.isLccr ? "(LCCR)" : ""}
                </option>
              ))}
            </select>
          </label>

          {/* Compresión < 80 KB + Pre-lectura gratuita Gemini */}
          <div className="rounded-2xl border border-dashed border-emerald-500/40 bg-slate-950/75 p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <label className="cursor-pointer text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                  <Upload className="h-4 w-4" />
                  1. Subir captura Yape/Plin/Bim (compresión automática &lt; 80 KB)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleReceiptChange}
                  className="mt-2 block text-xs text-slate-300"
                />
              </label>

              <button
                type="button"
                onClick={handleGeminiOcr}
                disabled={ocrLoading}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {ocrLoading ? "Leyendo con Gemini..." : "Pre-leer con Gemini API (Gratis)"}
              </button>
            </div>

            {compressedReceipt && (
              <div className="mt-2 flex items-center gap-2 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4" />
                Imagen optimizada para señal 3G Iquitos: <strong>{compressedReceipt.fileName}</strong> (
                <strong>{compressedReceipt.sizeKb} KB</strong> &lt; 80 KB)
              </div>
            )}
            {ocrMeta && (
              <div className="mt-2 rounded-lg bg-amber-400/15 px-3 py-1.5 text-xs text-amber-200">
                {ocrMeta}
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm">
              <span className="mb-1 block text-slate-300">Billetera</span>
              <select
                value={walletProvider}
                onChange={(e) => setWalletProvider(e.target.value as WalletProvider)}
                className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2.5 text-white"
              >
                <option value="YAPE">Yape</option>
                <option value="PLIN">Plin</option>
                <option value="BIM">Bim</option>
              </select>
            </label>

            <label className="text-sm">
              <span className="mb-1 block text-slate-300">N.° de Operación</span>
              <input
                required
                value={operationNumber}
                onChange={(e) => setOperationNumber(e.target.value)}
                placeholder="Ej. YP-915402"
                className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2.5 text-white"
              />
            </label>

            <label className="text-sm">
              <span className="mb-1 block text-slate-300">Monto (S/)</span>
              <input
                required
                type="number"
                step="0.01"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2.5 text-white"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full rounded-2xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
          >
            Validar N.° de Operación y Registrar Pago
          </button>
        </form>

        {/* Últimos pagos registrados */}
        <div className="mt-6 border-t border-emerald-500/15 pt-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Pagos recientes (Conciliación Digital)
          </div>
          <div className="space-y-2">
            {state.payments.slice(0, 5).map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/75 px-3 py-2 text-xs ring-1 ring-slate-800"
              >
                <div>
                  <span className="font-bold text-white">{p.operationNumber}</span>{" "}
                  <span className="text-slate-400">({p.walletProvider})</span> • {p.payerName}
                  {p.receiptSizeKb ? (
                    <span className="ml-2 text-emerald-300/80">{p.receiptSizeKb} KB</span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-emerald-300">{formatSoles(p.amount)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      p.reconciliationStatus === "CONCILIADO_CSV"
                        ? "bg-emerald-500/20 text-emerald-200"
                        : "bg-amber-400/20 text-amber-200"
                    }`}
                  >
                    {p.reconciliationStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
