"use client";

import React from "react";
import { Eye, RotateCcw, UserPlus, Users } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";

const DEMO_PROFILES = [
  { id: "u-rosaura", label: "Rosaura (Etapa 2 · Águila)" },
  { id: "u-etapa1-lucia", label: "Lucía (Etapa 1 · Calichín 20%)" },
  { id: "u-disuelta-elena", label: "Elena (Escudo de Historial)" },
  { id: "u-diego-poc", label: "Diego (Estudiante · Reincorporación)" },
  { id: "u-aurelio-60", label: "Don Aurelio (+60 · Oficial)" },
  { id: "u-marisol-vip", label: "Marisol (Empresaria Líder VIP)" },
  { id: "u-admin-tdy", label: "Admin Backoffice (Escritorio)" },
];

export function DemoProfileBar({ onOpenOnboarding }: { onOpenOnboarding: () => void }) {
  const { currentUser, selectProfileById, seniorMode, setSeniorMode, resetDemoState } =
    useTdyStore();

  return (
    <div className="border-b border-emerald-500/15 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 font-semibold text-amber-300">
            <Users className="h-3 w-3" />
            Demo
          </span>
          <select
            aria-label="Cambiar perfil demo"
            value={currentUser.id}
            onChange={(e) => selectProfileById(e.target.value)}
            className="rounded-lg border border-emerald-500/30 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none"
          >
            {DEMO_PROFILES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSeniorMode(!seniorMode)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
              seniorMode
                ? "bg-amber-400 text-black"
                : "bg-slate-900 text-emerald-200 ring-1 ring-emerald-500/25 hover:bg-emerald-950"
            }`}
            title="Activa letra grande y alto contraste para Adultos Mayores (+60)"
          >
            <Eye className="h-3.5 w-3.5" />
            {seniorMode ? "Lectura Fácil ON" : "Lectura Fácil +60"}
          </button>

          <button
            type="button"
            onClick={onOpenOnboarding}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 font-semibold text-emerald-200 ring-1 ring-emerald-400/35 hover:bg-emerald-500/30"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Registro
          </button>

          <button
            type="button"
            onClick={resetDemoState}
            className="inline-flex items-center rounded-lg bg-slate-900 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            title="Restaurar datos demo"
            aria-label="Restaurar datos demo"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
