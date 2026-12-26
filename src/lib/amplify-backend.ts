import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";

export function isAmplifyBackendConfigured(): boolean {
  return Boolean(
    process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
  );
}

export function getAmplifyServerBackend() {
  if (!isAmplifyBackendConfigured()) return null;
  return createClientFromEnv();
}
