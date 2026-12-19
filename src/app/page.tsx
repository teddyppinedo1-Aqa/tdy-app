"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Handshake,
  Heart,
  HelpCircle,
  Home,
  Shield,
  Trophy,
} from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { DemoProfileBar } from "@/components/DemoProfileBar";
import { OnboardingModal } from "@/components/OnboardingModal";
import { HelpGuideModal } from "@/components/HelpGuideModal";
import { ClientDashboard } from "@/components/ClientDashboard";
import { PaymentModule } from "@/components/PaymentModule";
import { PocMatchmakingModule } from "@/components/PocMatchmakingModule";
import { RankingAndVouchersModule } from "@/components/RankingAndVouchersModule";
import { ImpactCasesModule } from "@/components/ImpactCasesModule";
import { BackofficePanel } from "@/components/BackofficePanel";

type ActiveTab = "DASHBOARD" | "PAGOS" | "POC_VIP" | "RANKING" | "IMPACTO" | "BACKOFFICE";

export default function HomePage() {
  const { currentUser } = useTdyStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>("DASHBOARD");
  const [helperPayDefault, setHelperPayDefault] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const isAdmin = currentUser.role === "ADMIN";

  // Soporta links UTM directos desde redes sociales (ej. ?tab=impacto&caso=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "impacto" || params.get("caso")) {
      setActiveTab("IMPACTO");
    }
  }, []);

  // Admin Backoffice abre directo en modo Escritorio; Clientes en Inicio minimalista
  useEffect(() => {
    if (currentUser.role === "ADMIN") {
      setActiveTab("BACKOFFICE");
    } else if (activeTab === "BACKOFFICE") {
      setActiveTab("DASHBOARD");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser.id]);

  // Navegación minimalista de 4 pestañas para clientes (Mobile-First)
  const clientNavItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: "DASHBOARD", label: "Inicio", icon: <Home className="h-5 w-5" /> },
    { id: "POC_VIP", label: "Mi Grupo", icon: <Handshake className="h-5 w-5" /> },
    { id: "RANKING", label: "Puntos", icon: <Trophy className="h-5 w-5" /> },
    { id: "IMPACTO", label: "Impacto", icon: <Heart className="h-5 w-5" /> },
  ];

  const containerWidth = isAdmin || activeTab === "BACKOFFICE" ? "max-w-6xl" : "max-w-xl";

  return (
    <div className="min-h-screen pb-24 md:pb-16">
      <DemoProfileBar onOpenOnboarding={() => setOnboardingOpen(true)} />

      {/* Header limpio y minimalista */}
      <header className={`mx-auto flex ${containerWidth} items-center justify-between px-4 py-4`}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-sm font-black tracking-tight text-slate-950 shadow-lg shadow-emerald-500/20">
            TDY
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white">TDY</h1>
            <p className="text-xs text-slate-400">Finanzas solidarias</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isAdmin && (
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-500/25 hover:bg-emerald-950"
              aria-label="Guía y reglas de TDY"
            >
              <HelpCircle className="h-4 w-4 text-emerald-400" />
              Ayuda
            </button>
          )}
          {isAdmin && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/30">
              <Shield className="h-4 w-4" />
              Panel Escritorio Admin
            </span>
          )}
        </div>
      </header>

      {/* Contenido Principal */}
      <main className={`mx-auto ${containerWidth} px-4`}>
        {activeTab === "PAGOS" && !isAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab("DASHBOARD")}
            className="mb-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 ring-1 ring-slate-700 hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a Inicio
          </button>
        )}

        {activeTab === "DASHBOARD" && (
          <ClientDashboard
            onGoToPay={(helperMode = false) => {
              setHelperPayDefault(helperMode);
              setActiveTab("PAGOS");
            }}
            onGoToPoc={() => setActiveTab("POC_VIP")}
            onGoToRanking={() => setActiveTab("RANKING")}
          />
        )}
        {activeTab === "PAGOS" && <PaymentModule defaultHelperMode={helperPayDefault} />}
        {activeTab === "POC_VIP" && <PocMatchmakingModule />}
        {activeTab === "RANKING" && <RankingAndVouchersModule />}
        {activeTab === "IMPACTO" && <ImpactCasesModule />}
        {activeTab === "BACKOFFICE" && <BackofficePanel />}
      </main>

      {/* Barra inferior fija de 4 pestañas (Mobile-First, visible para Clientes en móvil y centrada en escritorio) */}
      {!isAdmin && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-500/20 bg-slate-950/95 px-3 py-2 backdrop-blur-md">
          <div className="mx-auto grid max-w-xl grid-cols-4 gap-1.5">
            {clientNavItems.map((item) => {
              const isActive =
                activeTab === item.id || (item.id === "DASHBOARD" && activeTab === "PAGOS");
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setHelperPayDefault(false);
                    setActiveTab(item.id);
                  }}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-xs font-bold transition ${
                    isActive
                      ? "bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/30"
                      : "text-slate-400 hover:bg-slate-900 hover:text-white"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <OnboardingModal open={onboardingOpen} onClose={() => setOnboardingOpen(false)} />
      <HelpGuideModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
