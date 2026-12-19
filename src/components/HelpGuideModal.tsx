"use client";

import React from "react";
import { CheckCircle2, FileDown, HelpCircle, MessageCircle, ShieldCheck, X } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import {
  AGREEMENT_PDF_VERSION,
  buildAgreementWhatsAppUrl,
  openPersonalizedAgreementPdf,
} from "@/lib/agreement-pdf";

export function HelpGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { currentUser } = useTdyStore();
  if (!open) return null;

  const pdfPayload = {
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
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="cred-card relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-6 text-slate-100">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-slate-800/90 p-2 text-slate-300 hover:text-white"
          aria-label="Cerrar ayuda"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-emerald-300">
          <HelpCircle className="h-5 w-5" />
          <h3 className="text-lg font-extrabold text-white">Guía Rápida de TDY</h3>
        </div>
        <p className="mt-1 text-xs text-slate-300">
          Las 4 reglas esenciales en palabras simples ({AGREEMENT_PDF_VERSION}).
        </p>

        <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
          <li className="flex items-start gap-2.5 rounded-2xl bg-slate-950/75 p-3 ring-1 ring-emerald-500/20">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong>Sin sorpresas:</strong> siempre ves en soles cuánto pagarás, con 1 día de gracia y tasa bajando de 6.48% hasta 5.00%.
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-2xl bg-slate-950/75 p-3 ring-1 ring-emerald-500/20">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong>Tu grupo te cuida:</strong> los préstamos salen solo a tu billetera registrada con tu PIN y la aprobación de tus compañeros.
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-2xl bg-slate-950/75 p-3 ring-1 ring-emerald-500/20">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong>Privacidad total:</strong> nunca pedimos contactos ni galería, y tu video de confirmación se borra al cancelar.
            </span>
          </li>
          <li className="flex items-start gap-2.5 rounded-2xl bg-slate-950/75 p-3 ring-1 ring-emerald-500/20">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>
              <strong>Premios por puntualidad:</strong> subes de S/ 50 a S/ 500, ganas puntos para el sorteo y puedes ser Embajador VIP.
            </span>
          </li>
        </ul>

        <div className="mt-5 grid gap-2.5">
          <button
            type="button"
            onClick={() => openPersonalizedAgreementPdf(pdfPayload)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
          >
            <FileDown className="h-4 w-4" />
            Descargar Guía y Acuerdo (PDF)
          </button>

          <a
            href={buildAgreementWhatsAppUrl(pdfPayload)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 py-2.5 text-sm font-bold text-emerald-200 hover:bg-emerald-500/25"
          >
            <MessageCircle className="h-4 w-4" />
            Enviar resumen a mi WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
