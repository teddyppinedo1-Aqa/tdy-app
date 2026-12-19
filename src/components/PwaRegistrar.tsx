"use client";

import { useEffect } from "react";

export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // En desarrollo local puede fallar silenciosamente sin afectar la app
      });
    }
  }, []);

  return null;
}
