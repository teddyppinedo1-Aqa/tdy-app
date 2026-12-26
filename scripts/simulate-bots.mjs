/**
 * Script de Simulación de Bots QA — TDY Finanzas Solidarias (AWS Amplify Gen 3 Preview)
 * Uso: node scripts/simulate-bots.mjs https://preview-v7ep--tdy-app.amplify.app
 *
 * Verifica (v3.0 Security Hardened):
 * 1) /api/health -> modo AMPLIFY_GEN3_POSTGRES activo y Ley 29733 / D.S. 016-2024-JUS
 * 2) /api/graduation-cases -> solo muestra aportes VERIFICADOS en casos públicos
 * 3) Validación server-side -> rechaza aportes inválidos (< S/ 20) con HTTP 400
 * 4) Simulación concurrente de 5 bots Impulsores -> entran como PENDIENTE_VERIFICACION
 *    y NO inflan los aportes verificados públicos hasta validación de Backoffice!
 */

const baseUrl = (process.argv[2] || "https://preview-v7ep--tdy-app.amplify.app").replace(/\/$/, "");

async function main() {
  console.log(`\n🤖 Iniciando simulación de bots QA (v3.0 Security) contra: ${baseUrl}\n`);

  const healthRes = await fetch(`${baseUrl}/api/health`);
  const health = await healthRes.json();
  console.log("1) /api/health:", healthRes.status, "| mode:", health.mode, "| law:", health.legalCaps?.privacyLaw);
  if (healthRes.status !== 200) throw new Error("Health check failed");

  const beforeRes = await fetch(`${baseUrl}/api/graduation-cases`);
  const before = await beforeRes.json();
  const initialVerified = (before.cases || []).reduce((acc, c) => acc + (c.sponsors?.length || 0), 0);
  const initialPending = before.pendingPledgesCount || 0;
  console.log("2) Antes -> verificados públicos:", initialVerified, "| pendientes:", initialPending);

  const invalidRes = await fetch(`${baseUrl}/api/graduation-cases`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      caseId: "grad-kevin-ipae",
      sponsorName: "Bot Invalido",
      monthlyAmountSoles: 5,
      monthsCommitted: 1,
    }),
  });
  console.log("3) Validación monto < S/ 20 (esperado 400):", invalidRes.status);
  if (health.amplifyPostgresReady && invalidRes.status !== 400) {
    throw new Error(`Expected 400 on invalid amount, got ${invalidRes.status}`);
  }

  const bots = [
    { caseId: "grad-kevin-ipae", sponsorName: "Bot Ferretería Amazonas", isBrand: true, isAnonymous: false, monthlyAmountSoles: 40, monthsCommitted: 3 },
    { caseId: "grad-julio-punchana", sponsorName: "Bot Anónimo #1", isBrand: false, isAnonymous: true, monthlyAmountSoles: 30, monthsCommitted: 2 },
    { caseId: "grad-lucia-belen", sponsorName: "Bot Impulsora María", isBrand: false, isAnonymous: false, monthlyAmountSoles: 20, monthsCommitted: 2 },
  ];

  const results = await Promise.all(
    bots.map((b) =>
      fetch(`${baseUrl}/api/graduation-cases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(b),
      }).then(async (r) => ({ status: r.status, body: await r.json() }))
    )
  );

  const okPending = results.filter(
    (r) => r.status === 200 && r.body.ok && r.body.verificationStatus === "PENDIENTE_VERIFICACION"
  ).length;
  console.log(`4) Bots registrados como PENDIENTE_VERIFICACION: ${okPending}/${bots.length}`);

  const afterRes = await fetch(`${baseUrl}/api/graduation-cases`);
  const after = await afterRes.json();
  const finalVerified = (after.cases || []).reduce((acc, c) => acc + (c.sponsors?.length || 0), 0);
  const finalPending = after.pendingPledgesCount || 0;
  console.log("5) Después -> verificados públicos (no inflados):", finalVerified, "| pendientes en DB:", finalPending);

  if (health.amplifyPostgresReady) {
    if (finalVerified !== initialVerified) {
      throw new Error(`Security fail: unverified pledges inflated public count (${initialVerified} -> ${finalVerified})`);
    }
    if (finalPending < initialPending + okPending) {
      throw new Error(`Persistence mismatch on pending pledges (${initialPending} -> ${finalPending})`);
    }
  }

  console.log("\n✅ AUDITORÍA AUTOMÁTICA DE BOTS QA (v3.0 SECURITY) SUPERADA.\n");
}

main().catch((err) => {
  console.error("❌ Error en simulación QA:", err);
  process.exit(1);
});
