"use client";

import React, { useState } from "react";
import { BookOpen, CheckCircle2, Cloud, FileDown, Lock, MessageCircle, Upload, X } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { AmplifyAuthForm } from "@/components/AmplifyAuthForm";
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
  const [mode, setMode] = useState<"ONBOARDING" | "LOGIN" | "AWS_AUTH">("ONBOARDING");
  const [preAcceptedRules, setPreAcceptedRules] = useState(false);
  const [rulesChecked, setRulesChecked] = useState(false);

  // Login DNI + PIN
  const [loginDni, setLoginDni] = useState("45821904");
  const [loginPin, setLoginPin] = useState("123456");

  // Registro compacto
  const [vertical, setVertical] = useState<TdyVertical>("MUJER_EMPRENDEDORA");
  const [dni, setDni] = useState("");
  const [pin, setPin] = useState("");
  const [fullName, setFullName] = useState("");
  const [district, setDistrict] = useState("Belén, Iquitos");
  const [businessOrStudy, setBusinessOrStudy] = useState("");
  const [walletProvider, setWalletProvider] = useState<WalletProvider>("YAPE");
  const [walletPhone, setWalletPhone] = useState("");
  const [paymentFrequency, setPaymentFrequency] = useState<PaymentFrequency>("SEMANAL");
  const [referralVipCode, setReferralVipCode] = useState("");
  const [assistantName, setAssistantName] = useState("");
  const [assistantPhone, setAssistantPhone] = useState("");
  const [isMinorStudent, setIsMinorStudent] = useState(false);
  const [guardianFullName, setGuardianFullName] = useState("");
  const [guardianDni, setGuardianDni] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("Madre / Padre");
  const [badgeTheme, setBadgeTheme] = useState<BadgeTheme>("AGUILA");
  const [gender, setGender] = useState<UserGender>("F");
  // Compromiso Inicial en SOLES (más claro que porcentajes)
  const [initialCommitSoles, setInitialCommitSoles] = useState<string>("10");

  const [receiptInfo, setReceiptInfo] = useState<{ name: string; kb: number }>({
    name: "recibo_servicio.jpg",
    kb: 44,
  });
  const [socialDocInfo, setSocialDocInfo] = useState<{ name: string; kb: number }>({
    name: "constancia_actividad.jpg",
    kb: 52,
  });
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!open) return null;

  const pdfPayload = {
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
  };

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
    if (res.ok) setTimeout(() => onClose(), 600);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const solesNum = Math.max(0, Number.parseFloat(initialCommitSoles) || 0);
    const mappedPct: 0 | 10 | 20 = solesNum >= 20 ? 20 : solesNum > 0 ? 10 : 0;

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
      initialCommitmentPct: mappedPct,
      receiptFileName: receiptInfo.name,
      receiptSizeKb: receiptInfo.kb,
      socialDocFileName: socialDocInfo.name,
      socialDocSizeKb: socialDocInfo.kb,
    });
    setFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setTimeout(() => onClose(), 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div className="cred-card relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl p-5 text-slate-100">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-slate-800/90 p-2 text-slate-300 hover:text-white"
          aria-label="Cerrar"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Tabs simples: Registro / Ingresar */}
        <div className="mb-4 flex gap-2 border-b border-emerald-500/20 pb-3">
          <button
            type="button"
            onClick={() => {
              setMode("ONBOARDING");
              setFeedback(null);
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              mode === "ONBOARDING"
                ? "bg-emerald-500 text-slate-950"
                : "bg-slate-900 text-slate-300"
            }`}
          >
            Nuevo Registro
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("LOGIN");
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
              mode === "LOGIN"
                ? "bg-emerald-500 text-slate-950"
                : "bg-slate-900 text-slate-300"
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            Demo DNI+PIN
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("AWS_AUTH");
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
              mode === "AWS_AUTH"
                ? "bg-emerald-500 text-slate-950"
                : "bg-slate-900 text-emerald-200 ring-1 ring-emerald-500/30"
            }`}
          >
            <Cloud className="h-3.5 w-3.5" />
            Cuenta AWS
          </button>
        </div>

        {feedback && (
          <div
            className={`mb-3 rounded-xl border p-3 text-xs font-semibold ${
              feedback.ok
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                : "border-rose-400/40 bg-rose-500/15 text-rose-200"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {mode === "AWS_AUTH" ? (
          <AmplifyAuthForm onSuccess={() => onClose()} />
        ) : mode === "LOGIN" ? (
          <form onSubmit={handleLoginSubmit} className="space-y-3 text-xs">
            <p className="text-slate-300">
              Demo: DNI <code className="text-emerald-300">45821904</code> · PIN{" "}
              <code className="text-emerald-300">123456</code>
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-slate-300">DNI (8 dígitos)</span>
                <input
                  value={loginDni}
                  onChange={(e) => setLoginDni(e.target.value)}
                  maxLength={8}
                  required
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-slate-300">PIN (6 dígitos)</span>
                <input
                  type="password"
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value)}
                  maxLength={6}
                  required
                  className="w-full rounded-xl border border-emerald-500/30 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </label>
            </div>
            <button
              type="submit"
              className="w-full rounded-2xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              Ingresar a TDY
            </button>
          </form>
        ) : !preAcceptedRules ? (
          /* PASO PREVIO OBLIGATORIO: Leer reglamento PDF y confirmar antes del formulario */
          <div className="space-y-4 text-xs">
            <div>
              <h3 className="text-base font-extrabold text-white">
                Paso previo: Guía y Reglamento TDY
              </h3>
              <p className="mt-1 text-slate-300">
                Antes de registrarte (como miembro o impulsor), revisa la guía con las reglas de uso, montos y privacidad ({AGREEMENT_PDF_VERSION}).
              </p>
            </div>

            <div className="grid gap-2">
              <button
                type="button"
                onClick={() => openPersonalizedAgreementPdf(pdfPayload)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500/20 py-3 text-sm font-extrabold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
              >
                <FileDown className="h-4 w-4" />
                Abrir Guía y Reglamento (PDF)
              </button>
              <a
                href={buildAgreementWhatsAppUrl(pdfPayload)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-2.5 text-xs font-bold text-slate-200 ring-1 ring-slate-700 hover:bg-slate-800"
              >
                <MessageCircle className="h-4 w-4 text-emerald-400" />
                Enviar resumen a mi WhatsApp
              </a>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-emerald-500/30 bg-slate-950/80 p-3.5 text-xs text-slate-100">
              <input
                type="checkbox"
                checked={rulesChecked}
                onChange={(e) => setRulesChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-emerald-500"
              />
              <span>
                <strong>Confirmo que he leído y acepto</strong> el Reglamento, políticas de privacidad (Ley 29733 y D.S. 016-2024-JUS) y condiciones de TDY.
              </span>
            </label>

            <button
              type="button"
              disabled={!rulesChecked}
              onClick={() => setPreAcceptedRules(true)}
              className="w-full rounded-2xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continuar al registro
            </button>
          </div>
        ) : (
          /* FORMULARIO ULTRA-COMPACTO PARA CELULAR */
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>* Detalles y requisitos en Guía PDF</span>
              <button
                type="button"
                onClick={() => openPersonalizedAgreementPdf(pdfPayload)}
                className="inline-flex items-center gap-1 font-bold text-emerald-300 hover:underline"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Ver Guía PDF
              </button>
            </div>

            {/* 1. Perfil */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "MUJER_EMPRENDEDORA" as const, title: "Emprendedora", freq: "SEMANAL" as const },
                { id: "ESTUDIANTE_UNIVERSITARIO" as const, title: "Estudiante", freq: "QUINCENAL" as const },
                { id: "ADULTO_MAYOR_60" as const, title: "Adulto +60", freq: "SEMANAL" as const },
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setVertical(v.id);
                    setPaymentFrequency(v.freq);
                  }}
                  className={`rounded-xl border py-2.5 text-center font-bold transition ${
                    vertical === v.id
                      ? "border-emerald-400 bg-emerald-500/20 text-white"
                      : "border-slate-800 bg-slate-950 text-slate-300"
                  }`}
                >
                  {v.title}
                </button>
              ))}
            </div>

            {/* 2. Datos básicos */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nombre completo *"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              />
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              >
                <option>Belén, Iquitos</option>
                <option>Iquitos Centro</option>
                <option>Punchana, Iquitos</option>
                <option>San Juan Bautista, Iquitos</option>
              </select>
              <input
                required
                maxLength={8}
                value={dni}
                onChange={(e) => setDni(e.target.value.replace(/\D/g, ""))}
                placeholder="DNI (8 dígitos) *"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              />
              <input
                required
                type="password"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                placeholder="Crea tu PIN (6 dígitos) *"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              />
            </div>

            {/* 3. Billetera + Actividad */}
            <div className="grid grid-cols-3 gap-2">
              <select
                value={walletProvider}
                onChange={(e) => setWalletProvider(e.target.value as WalletProvider)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2.5 text-sm text-white"
              >
                <option value="YAPE">Yape</option>
                <option value="PLIN">Plin</option>
                <option value="BIM">Bim</option>
              </select>
              <input
                required
                maxLength={9}
                value={walletPhone}
                onChange={(e) => setWalletPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="Celular billetera *"
                className="col-span-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              />
            </div>

            <input
              required
              value={businessOrStudy}
              onChange={(e) => setBusinessOrStudy(e.target.value)}
              placeholder={
                vertical === "ESTUDIANTE_UNIVERSITARIO"
                  ? "Universidad / Instituto y carrera *"
                  : "Tu emprendimiento o negocio *"
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            />

            {/* Menor de edad (solo si es Estudiante) */}
            {vertical === "ESTUDIANTE_UNIVERSITARIO" && (
              <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-2.5">
                <label className="flex items-center gap-2 font-bold text-sky-200">
                  <input
                    type="checkbox"
                    checked={isMinorStudent}
                    onChange={(e) => setIsMinorStudent(e.target.checked)}
                    className="h-4 w-4 accent-sky-400"
                  />
                  Soy menor (16–17 años) · Solo Etapa 1 educativa (Art. 448 C.C.) *
                </label>
                {isMinorStudent && (
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <input
                      required
                      value={guardianFullName}
                      onChange={(e) => setGuardianFullName(e.target.value)}
                      placeholder="Nombre Tutor Legal *"
                      className="rounded-lg border border-sky-400/30 bg-slate-950 px-2.5 py-2 text-white"
                    />
                    <input
                      required
                      maxLength={8}
                      value={guardianDni}
                      onChange={(e) => setGuardianDni(e.target.value.replace(/\D/g, ""))}
                      placeholder="DNI Tutor (8 díg.) *"
                      className="rounded-lg border border-sky-400/30 bg-slate-950 px-2.5 py-2 text-white"
                    />
                    <select
                      value={guardianRelation}
                      onChange={(e) => setGuardianRelation(e.target.value)}
                      className="rounded-lg border border-sky-400/30 bg-slate-950 px-2.5 py-2 text-white sm:col-span-2"
                    >
                      <option>Madre / Padre</option>
                      <option>Tutor Legal</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Asistente Adulto Mayor */}
            {vertical === "ADULTO_MAYOR_60" && (
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  value={assistantName}
                  onChange={(e) => setAssistantName(e.target.value)}
                  placeholder="Asistente de confianza (opc.)"
                  className="rounded-xl border border-amber-400/30 bg-slate-950 px-3 py-2 text-white"
                />
                <input
                  value={assistantPhone}
                  onChange={(e) => setAssistantPhone(e.target.value)}
                  placeholder="WhatsApp del asistente (opc.)"
                  className="rounded-xl border border-amber-400/30 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
            )}

            {/* 4. Estilo de Insignia + Género + Compromiso Inicial en SOLES */}
            <div className="space-y-2.5 rounded-2xl border border-emerald-500/25 bg-slate-950/75 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-emerald-300">Insignia y género *</span>
                <div className="flex gap-1">
                  {([
                    { id: "F" as const, label: "F" },
                    { id: "M" as const, label: "M" },
                  ]).map((g) => (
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

              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: "AGUILA" as const, title: "Águila", sub: "Aguilucho" },
                  { id: "HONOR" as const, title: "Honor", sub: "Cadete" },
                  { id: "COMERCIO" as const, title: "Comercio", sub: "Calichín" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setBadgeTheme(t.id)}
                    className={`rounded-xl border py-2 text-center transition ${
                      badgeTheme === t.id
                        ? "border-emerald-400 bg-emerald-500/20 text-white"
                        : "border-slate-800 bg-slate-900/70 text-slate-300"
                    }`}
                  >
                    <div className="font-extrabold">{t.title}</div>
                    <div className="text-[10px] opacity-75">{t.sub}</div>
                  </button>
                ))}
              </div>

              {/* Compromiso Inicial en SOLES (en lugar de %) */}
              <div className="border-t border-slate-800 pt-2.5">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-bold text-slate-200">
                    Aporte voluntario Mes 1 (S/) *
                  </span>
                  <span className="text-[11px] text-amber-300">+150 pts si aportas</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {["0", "10", "20", "30"].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setInitialCommitSoles(val)}
                      className={`rounded-lg px-2.5 py-1.5 font-bold ${
                        initialCommitSoles === val
                          ? "bg-amber-400 text-slate-950"
                          : "bg-slate-900 text-slate-200"
                      }`}
                    >
                      S/ {val}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={initialCommitSoles}
                    onChange={(e) => setInitialCommitSoles(e.target.value)}
                    placeholder="Otro S/"
                    className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {/* 5. Evidencias compactas + Código VIP opcional */}
            <div className="grid grid-cols-2 gap-2">
              <label className="block cursor-pointer rounded-xl border border-dashed border-emerald-500/35 bg-slate-950/70 p-2.5">
                <span className="flex items-center gap-1 font-bold text-emerald-300">
                  <Upload className="h-3.5 w-3.5" />
                  Recibo luz/agua *
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCompressUpload(e, setReceiptInfo)}
                  className="hidden"
                />
                <div className="mt-1 truncate text-[11px] text-slate-300">
                  <CheckCircle2 className="mr-1 inline h-3 w-3 text-emerald-400" />
                  {receiptInfo.name}
                </div>
              </label>

              <label className="block cursor-pointer rounded-xl border border-dashed border-emerald-500/35 bg-slate-950/70 p-2.5">
                <span className="flex items-center gap-1 font-bold text-emerald-300">
                  <Upload className="h-3.5 w-3.5" />
                  {vertical === "ESTUDIANTE_UNIVERSITARIO" ? "Matrícula *" : "Foto negocio *"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCompressUpload(e, setSocialDocInfo)}
                  className="hidden"
                />
                <div className="mt-1 truncate text-[11px] text-slate-300">
                  <CheckCircle2 className="mr-1 inline h-3 w-3 text-emerald-400" />
                  {socialDocInfo.name}
                </div>
              </label>
            </div>

            <input
              value={referralVipCode}
              onChange={(e) => setReferralVipCode(e.target.value.toUpperCase())}
              placeholder="Código de Embajador VIP (opcional)"
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-amber-200"
            />

            <button
              type="submit"
              className="w-full rounded-2xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              Crear mi cuenta TDY
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
