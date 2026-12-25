"use client";

import React, { useState } from "react";
import { CheckCircle2, FileDown, Lock, MessageCircle, ShieldAlert, Upload, X } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import {
  AGREEMENT_PDF_VERSION,
  buildAgreementWhatsAppUrl,
  openPersonalizedAgreementPdf,
} from "@/lib/agreement-pdf";
import { compressImageUnder80KB } from "@/lib/utils";
import type {
  BadgeTheme,
  PaymentFrequency,
  TdyVertical,
  UserGender,
  WalletProvider,
} from "@/lib/types";

export function OnboardingModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { loginWithDniPin, registerClient } = useTdyStore();
  const [mode, setMode] = useState<"ONBOARDING" | "LOGIN">("ONBOARDING");

  // Login DNI + PIN sin SMS
  const [loginDni, setLoginDni] = useState("45821904");
  const [loginPin, setLoginPin] = useState("123456");

  // Registro 3 Verticales
  const [vertical, setVertical] = useState<TdyVertical>("MUJER_EMPRENDEDORA");
  const [dni, setDni] = useState("");
  const [pin, setPin] = useState("");
  const [fullName, setFullName] = useState("");
  const [district, setDistrict] = useState("Belén, Iquitos");
  const [businessOrStudy, setBusinessOrStudy] = useState("");
  const [walletProvider, setWalletProvider] = useState<WalletProvider>("YAPE");
  const [walletPhone, setWalletPhone] = useState("");
  const [paymentFrequency, setPaymentFrequency] = useState<PaymentFrequency>("SEMANAL");
  const [referralVipCode, setReferralVipCode] = useState("VIP-MARI100");
  const [assistantName, setAssistantName] = useState("");
  const [assistantPhone, setAssistantPhone] = useState("");
  const [isMinorStudent, setIsMinorStudent] = useState(false);
  const [guardianFullName, setGuardianFullName] = useState("");
  const [guardianDni, setGuardianDni] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("Madre / Padre");
  const [badgeTheme, setBadgeTheme] = useState<BadgeTheme>("AGUILA");
  const [gender, setGender] = useState<UserGender>("F");
  const [initialCommitmentPct, setInitialCommitmentPct] = useState<0 | 10 | 20>(10);

  const [receiptInfo, setReceiptInfo] = useState<{ name: string; kb: number }>({
    name: "recibo_luz_iquitos_simulado.jpg",
    kb: 44,
  });
  const [socialDocInfo, setSocialDocInfo] = useState<{ name: string; kb: number }>({
    name: "constancia_social_sin_rostros.jpg",
    kb: 52,
  });
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(true);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!open) return null;

  const handleCompressUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (v: { name: string; kb: number }) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageUnder80KB(file);
    setter({ name: compressed.fileName, kb: compressed.sizeKb });
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginWithDniPin(loginDni, loginPin);
    setFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) {
      setTimeout(() => onClose(), 600);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedPrivacy) {
      setFeedback({
        ok: false,
        msg: "Debes aceptar la política de privacidad (Ley 32183 y Ley 29733).",
      });
      return;
    }
    const res = registerClient({
      dni,
      pin,
      fullName,
      vertical,
      district,
      businessOrStudy,
      walletProvider,
      walletPhone,
      paymentFrequency,
      referralVipCode,
      trustedAssistantName: assistantName,
      trustedAssistantPhone: assistantPhone,
      isMinorStudent: vertical === "ESTUDIANTE_UNIVERSITARIO" && isMinorStudent,
      guardianFullName: isMinorStudent ? guardianFullName : undefined,
      guardianDni: isMinorStudent ? guardianDni : undefined,
      guardianRelation: isMinorStudent ? guardianRelation : undefined,
      badgeTheme,
      gender,
      initialCommitmentPct,
      receiptFileName: receiptInfo.name,
      receiptSizeKb: receiptInfo.kb,
      socialDocFileName: socialDocInfo.name,
      socialDocSizeKb: socialDocInfo.kb,
    });
    setFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) {
      setTimeout(() => onClose(), 1000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="cred-card relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 text-slate-100">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-slate-800/90 p-2 text-slate-300 hover:text-white"
          aria-label="Cerrar"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 flex gap-2 border-b border-emerald-500/20 pb-3">
          <button
            type="button"
            onClick={() => {
              setMode("ONBOARDING");
              setFeedback(null);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              mode === "ONBOARDING"
                ? "bg-emerald-500 text-slate-950"
                : "bg-slate-900 text-slate-300"
            }`}
          >
            Nuevo Registro (3 Verticales)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("LOGIN");
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold ${
              mode === "LOGIN"
                ? "bg-emerald-500 text-slate-950"
                : "bg-slate-900 text-slate-300"
            }`}
          >
            <Lock className="h-4 w-4" />
            Acceso sin SMS (DNI + PIN)
          </button>
        </div>

        {feedback && (
          <div
            className={`mb-4 rounded-xl border p-3 text-sm ${
              feedback.ok
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                : "border-rose-400/40 bg-rose-500/15 text-rose-200"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {mode === "LOGIN" ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <p className="text-sm text-slate-300">
              Acceso 100% gratuito diseñado para Iquitos (sin depender de correo ni SMS de pago).
              Prueba con DNI <code className="text-emerald-300">45821904</code> (Rosaura) o{" "}
              <code className="text-emerald-300">05281944</code> (Don Aurelio) y PIN{" "}
              <code className="text-emerald-300">123456</code>.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block text-slate-300">DNI (8 dígitos)</span>
                <input
                  value={loginDni}
                  onChange={(e) => setLoginDni(e.target.value)}
                  maxLength={8}
                  required
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2.5 text-white"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-slate-300">PIN Secreto (6 dígitos)</span>
                <input
                  type="password"
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value)}
                  maxLength={6}
                  required
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2.5 text-white"
                />
              </label>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-500 py-3 font-bold text-slate-950 hover:bg-emerald-400"
            >
              Ingresar a TDY
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-emerald-300">
                1. Selecciona tu Vertical Social Elegible (Iquitos)
              </span>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  {
                    id: "MUJER_EMPRENDEDORA" as const,
                    title: "Mujer Emprendedora",
                    sub: "Acceso: Emprendimiento activo • Matrícula hijos/salud suman pts extra",
                    freq: "SEMANAL" as const,
                  },
                  {
                    id: "ESTUDIANTE_UNIVERSITARIO" as const,
                    title: "Estudiante (Univ. / Inst.)",
                    sub: "Todas las universidades e institutos • Menores (16-17) con padre/tutor",
                    freq: "QUINCENAL" as const,
                  },
                  {
                    id: "ADULTO_MAYOR_60" as const,
                    title: "Adulto Mayor (+60)",
                    sub: "Acceso: Pequeño negocio activo • Chequeo salud suma +250 pts",
                    freq: "SEMANAL" as const,
                  },
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setVertical(v.id);
                      setPaymentFrequency(v.freq);
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      vertical === v.id
                        ? "border-emerald-400 bg-emerald-500/20 text-white"
                        : "border-slate-700 bg-slate-950/60 text-slate-300"
                    }`}
                  >
                    <div className="text-sm font-bold">{v.title}</div>
                    <div className="mt-1 text-xs text-slate-300/80">{v.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                <span className="mb-1 block text-slate-300">Nombre completo</span>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Karla Murayari Ríos"
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2 text-white"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-slate-300">Distrito (Arraigo Iquitos)</span>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2 text-white"
                >
                  <option>Iquitos Centro</option>
                  <option>Belén, Iquitos</option>
                  <option>Punchana, Iquitos</option>
                  <option>San Juan Bautista, Iquitos</option>
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-slate-300">DNI vigente (8 dígitos)</span>
                <input
                  required
                  maxLength={8}
                  value={dni}
                  onChange={(e) => setDni(e.target.value.replace(/\D/g, ""))}
                  placeholder="71234567"
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2 text-white"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-slate-300">Crea tu PIN de acceso (6 dígitos)</span>
                <input
                  required
                  type="password"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2 text-white"
                />
              </label>
            </div>

            {/* Selector de Estilo de Insignia + Género + Compromiso Inicial (v2.2) */}
            <div className="rounded-2xl border border-emerald-500/25 bg-slate-950/75 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-emerald-300">
                  Elige tu Estilo de Insignia y Género
                </span>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "F" as const, label: "Femenino" },
                      { id: "M" as const, label: "Masculino" },
                    ]
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGender(g.id)}
                      className={`rounded-lg px-2.5 py-1 font-bold ${
                        gender === g.id
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-900 text-slate-300"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                {[
                  { id: "AGUILA" as const, title: "Águila", sub: "Aguilucho → Águila → Bandada" },
                  { id: "HONOR" as const, title: "Honor", sub: "Cadete → Oficial → Escuadrón" },
                  { id: "COMERCIO" as const, title: "Comercio", sub: "Calichín → Minorista → Gremio" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setBadgeTheme(t.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      badgeTheme === t.id
                        ? "border-emerald-400 bg-emerald-500/20 text-white"
                        : "border-slate-800 bg-slate-900/70 text-slate-300"
                    }`}
                  >
                    <div className="font-extrabold">{t.title}</div>
                    <div className="mt-0.5 text-[11px] opacity-80">{t.sub}</div>
                  </button>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
                <span className="text-slate-300">
                  Compromiso Inicial Mes 1 (opcional, suma +150 pts):
                </span>
                <div className="flex gap-1.5">
                  {([0, 10, 20] as const).map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setInitialCommitmentPct(pct)}
                      className={`rounded-lg px-2.5 py-1 font-bold ${
                        initialCommitmentPct === pct
                          ? "bg-amber-400 text-slate-950"
                          : "bg-slate-900 text-slate-300"
                      }`}
                    >
                      {pct === 0 ? "0%" : `${pct}%`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-sm">
                <span className="mb-1 block text-slate-300">Billetera 100% Digital</span>
                <select
                  value={walletProvider}
                  onChange={(e) => setWalletProvider(e.target.value as WalletProvider)}
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2 text-white"
                >
                  <option value="YAPE">Yape</option>
                  <option value="PLIN">Plin</option>
                  <option value="BIM">Bim</option>
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-slate-300">Celular billetera</span>
                <input
                  required
                  value={walletPhone}
                  onChange={(e) => setWalletPhone(e.target.value.replace(/\D/g, ""))}
                  maxLength={9}
                  placeholder="965000111"
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2 text-white"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-slate-300">Código Referido VIP (opc.)</span>
                <input
                  value={referralVipCode}
                  onChange={(e) => setReferralVipCode(e.target.value.toUpperCase())}
                  placeholder="VIP-MARI100"
                  className="w-full rounded-xl border border-amber-400/40 bg-slate-950 px-3 py-2 text-amber-200"
                />
              </label>
            </div>

            <label className="block text-sm">
              <span className="mb-1 block text-slate-300">
                {vertical === "ESTUDIANTE_UNIVERSITARIO"
                  ? "Universidad, Instituto Superior o Centro Técnico y carrera"
                  : "Descripción breve de tu emprendimiento o pequeño negocio"}
              </span>
              <input
                required
                value={businessOrStudy}
                onChange={(e) => setBusinessOrStudy(e.target.value)}
                placeholder={
                  vertical === "ESTUDIANTE_UNIVERSITARIO"
                    ? "Ej. Enfermería — Instituto Superior / Universidad local"
                    : "Ej. Bodega y venta de refrescos regionales"
                }
                className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2 text-white"
              />
            </label>

            {vertical === "ESTUDIANTE_UNIVERSITARIO" && (
              <div className="rounded-xl border border-sky-400/35 bg-sky-500/10 p-3 text-xs">
                <label className="flex items-center gap-2 font-bold text-sky-200">
                  <input
                    type="checkbox"
                    checked={isMinorStudent}
                    onChange={(e) => setIsMinorStudent(e.target.checked)}
                    className="h-4 w-4 accent-sky-400"
                  />
                  Soy estudiante menor de edad (16–17 años) — Vincular Padre/Madre o Tutor Legal
                </label>
                {isMinorStudent && (
                  <div className="mt-2.5 space-y-2">
                    <p className="text-[11px] text-slate-200">
                      Por marco legal peruano, tu padre/madre o tutor (≥ 18 años) actúa como{" "}
                      <strong>Titular Legal del Contrato y Yape/Plin</strong> (tope prudencial hasta S/ 300). Al cumplir 18 años heredas tu historial y puntos.
                    </p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        required
                        value={guardianFullName}
                        onChange={(e) => setGuardianFullName(e.target.value)}
                        placeholder="Nombre completo del padre/tutor"
                        className="rounded-lg border border-sky-400/30 bg-slate-950 px-2.5 py-2 text-white"
                      />
                      <input
                        required
                        maxLength={8}
                        value={guardianDni}
                        onChange={(e) => setGuardianDni(e.target.value.replace(/\D/g, ""))}
                        placeholder="DNI del padre/tutor (8 díg.)"
                        className="rounded-lg border border-sky-400/30 bg-slate-950 px-2.5 py-2 text-white"
                      />
                      <select
                        value={guardianRelation}
                        onChange={(e) => setGuardianRelation(e.target.value)}
                        className="rounded-lg border border-sky-400/30 bg-slate-950 px-2.5 py-2 text-white"
                      >
                        <option>Madre / Padre</option>
                        <option>Tutor Legal</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )}

            {vertical === "ADULTO_MAYOR_60" && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3">
                <div className="text-xs font-bold uppercase text-amber-300">
                  Asistente Digital de Confianza (Opcional — Adulto Mayor +60)
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <input
                    value={assistantName}
                    onChange={(e) => setAssistantName(e.target.value)}
                    placeholder="Nombre del familiar o compañero"
                    className="rounded-lg border border-amber-400/30 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                  <input
                    value={assistantPhone}
                    onChange={(e) => setAssistantPhone(e.target.value)}
                    placeholder="WhatsApp del asistente"
                    className="rounded-lg border border-amber-400/30 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block rounded-xl border border-dashed border-emerald-500/40 bg-slate-950/70 p-3 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
                  <Upload className="h-4 w-4" />
                  Recibo Luz / Agua / Celular (&lt; 80 KB)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCompressUpload(e, setReceiptInfo)}
                  className="mt-2 block w-full text-xs text-slate-300"
                />
                <div className="mt-1 flex items-center gap-1 text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {receiptInfo.name} ({receiptInfo.kb} KB)
                </div>
              </label>

              <label className="block rounded-xl border border-dashed border-emerald-500/40 bg-slate-950/70 p-3 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
                  <Upload className="h-4 w-4" />
                  {vertical === "MUJER_EMPRENDEDORA"
                    ? "Foto de emprendimiento activo (obligatorio)"
                    : vertical === "ESTUDIANTE_UNIVERSITARIO"
                      ? "Ficha de matrícula vigente (obligatorio)"
                      : "Foto de pequeño negocio activo (obligatorio)"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCompressUpload(e, setSocialDocInfo)}
                  className="mt-2 block w-full text-xs text-slate-300"
                />
                <div className="mt-1 flex items-center gap-1 text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {socialDocInfo.name} ({socialDocInfo.kb} KB)
                </div>
              </label>
            </div>

            {/* Resumen visual de 4 reglas + PDF personalizado descargable y WhatsApp */}
            <div className="rounded-2xl border border-emerald-500/30 bg-slate-950/85 p-3.5 text-xs">
              <div className="font-bold text-emerald-300">
                Antes de confirmar, revisa tus 4 reglas simples ({AGREEMENT_PDF_VERSION}):
              </div>
              <ul className="mt-2 space-y-1 text-slate-200">
                <li>• <strong>Sin costos ocultos:</strong> de S/ 50 a S/ 500, tasa bajando de 6.48% hasta 5.00% y 1 día de gracia.</li>
                <li>• <strong>Tu grupo te respalda:</strong> todo préstamo sale solo a tu billetera con tu PIN y aprobación grupal.</li>
                <li>• <strong>Privacidad total:</strong> nunca pedimos contactos ni galería; tu video se borra al cancelar.</li>
                <li>• <strong>Premios por puntualidad:</strong> ganas puntos para sorteos y acceso a Embajador VIP.</li>
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openPersonalizedAgreementPdf({
                      fullName,
                      dni,
                      vertical,
                      district,
                      walletProvider,
                      walletPhone,
                      isMinorStudent: vertical === "ESTUDIANTE_UNIVERSITARIO" && isMinorStudent,
                      guardianFullName,
                      guardianDni,
                      guardianRelation,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-1.5 font-bold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Descargar Guía y Acuerdo (PDF)
                </button>
                <a
                  href={buildAgreementWhatsAppUrl({
                    fullName,
                    dni,
                    vertical,
                    district,
                    walletProvider,
                    walletPhone,
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 ring-1 ring-slate-700 hover:bg-slate-800"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                  Enviar resumen a WhatsApp
                </a>
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-950/50 p-3 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-emerald-500"
              />
              <span>
                <strong className="inline-flex items-center gap-1 text-emerald-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  He leído y acepto la Guía y Acuerdo Solidario ({AGREEMENT_PDF_VERSION}):
                </strong>{" "}
                confirmo que conozco las reglas de uso, tasas y garantía de privacidad (Ley 32183 y Ley 29733 — sin fotos de rostros de menores).
              </span>
            </label>

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-500 py-3 font-bold text-slate-950 hover:bg-emerald-400"
            >
              Crear cuenta TDY y enviar validación (&lt; 80 KB)
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
