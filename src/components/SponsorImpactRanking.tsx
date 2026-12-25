"use client";

import React, { useMemo, useState } from "react";
import { Award, Building2, Check, Share2, Trophy } from "lucide-react";
import { useTdyStore } from "@/context/TdyStoreContext";
import { buildSponsorLeaderboard } from "@/lib/graduation-engine";
import { formatSoles } from "@/lib/utils";
import type { SponsorImpactTier } from "@/lib/types";

const TIER_STYLE: Record<SponsorImpactTier, string> = {
  DIAMANTE: "bg-sky-400/20 text-sky-200 ring-sky-400/50",
  ORO: "bg-amber-400/20 text-amber-200 ring-amber-400/50",
  PLATA: "bg-slate-300/20 text-slate-100 ring-slate-300/40",
  BRONCE: "bg-orange-400/20 text-orange-200 ring-orange-400/40",
};

export function SponsorImpactRanking() {
  const { state } = useTdyStore();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const leaderboard = useMemo(
    () => buildSponsorLeaderboard(state.graduationCases || []),
    [state.graduationCases]
  );

  if (leaderboard.length === 0) return null;

  const handleShareBadge = (entry: (typeof leaderboard)[number]) => {
    const shareText = `${entry.displayName} tiene el Sello ${entry.badge.label} en TDY Finanzas Solidarias: impulsando ${entry.casesSupportedCount} caso(s) con ${formatSoles(entry.totalCommittedSoles)} para combatir el crédito informal. Conoce más en https://tdy-app.amplify.app?tab=impacto`;
    navigator.clipboard?.writeText(shareText);
    setCopiedKey(entry.key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <section className="cred-card rounded-3xl p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-amber-300">
            <Trophy className="h-4 w-4" />
            Top Impulsores & Marcas con Propósito
          </span>
          <p className="mt-0.5 text-[11px] text-slate-300">
            Sellos visibles de impacto social: Bronce · Plata · Oro · Diamante.
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {leaderboard.slice(0, 6).map((entry, idx) => (
          <div
            key={entry.key}
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-950/85 p-3 ring-1 ring-slate-800"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 font-black text-amber-300 ring-1 ring-amber-400/30">
                #{idx + 1}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-extrabold text-white">{entry.displayName}</span>
                  {entry.isBrand && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      <Building2 className="h-3 w-3" />
                      Marca Aliada
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ring-1 ${TIER_STYLE[entry.badge.tier]}`}
                  >
                    <Award className="h-3 w-3" />
                    {entry.badge.label}
                  </span>
                  <span>
                    {entry.casesSupportedCount} caso(s) ·{" "}
                    <strong className="text-emerald-300">
                      {formatSoles(entry.totalCommittedSoles)}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {!entry.isAnonymous && (
              <button
                type="button"
                onClick={() => handleShareBadge(entry)}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-500/25 hover:bg-emerald-950"
              >
                {copiedKey === entry.key ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    Compartir Sello
                  </>
                )}
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
