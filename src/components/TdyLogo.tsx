"use client";

import React from "react";

export function TdyLogo({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Logo TDY Finanzas Solidarias"
      className="shrink-0 shadow-lg shadow-emerald-500/20 rounded-2xl"
    >
      <defs>
        <linearGradient id="tdyLogoBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="tdyLogoGold" x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#tdyLogoBg)" />
      {/* Dos eslabones solidarios entrelazados + núcleo dorado de confianza */}
      <path
        d="M19 25C19 20.5817 22.5817 17 27 17H32C36.4183 17 40 20.5817 40 25C40 29.4183 36.4183 33 32 33H29"
        stroke="#022C22"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d="M45 39C45 43.4183 41.4183 47 37 47H32C27.5817 47 24 43.4183 24 39C24 34.5817 27.5817 31 32 31H35"
        stroke="#ECFDF5"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="4.5" fill="url(#tdyLogoGold)" />
    </svg>
  );
}
