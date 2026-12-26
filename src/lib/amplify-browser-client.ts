"use client";

import { createClient } from "@aws-amplifygen3/backend-client-js";

let cachedClient: ReturnType<typeof createClient> | null = null;

export function isBrowserAmplifyConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_URL &&
      process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_PUBLISHABLE_KEY
  );
}

/**
 * Cliente oficial de AWS Amplify Gen 3 en navegador (Auth + Data API con RLS).
 * La publishable key es pública por diseño; cada tabla está protegida por RLS en PostgreSQL.
 */
export function getAmplifyBrowserClient() {
  if (!isBrowserAmplifyConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_URL!,
      process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_PUBLISHABLE_KEY!,
      {
        auth: {
          locale: "es",
          sessionStore: "cookie",
        },
      }
    );
  }
  return cachedClient;
}
