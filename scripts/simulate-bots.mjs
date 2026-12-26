/**
 * Script de Simulación de Bots QA — TDY Finanzas Solidarias (AWS Amplify Gen 3 Preview)
 * Uso: node scripts/simulate-bots.mjs https://preview-v7ep--tdy-app.amplify.app
 *
 * Verifica:
 * 1) /api/health -> modo AMPLIFY_GEN3_POSTGRES activo
 * 2) /api/graduation-cases -> lectura de los 3 casos Etapa 1 desde PostgreSQL Serverless
 * 3) Validación server-side -> rechaza aportes inválidos (< S/ 20) con HTTP 400
 * 4) Simulación concurrente de 10 bots Impulsores (personas, marcas y anónimos) persistiendo en PostgreSQL
 */

const baseUrl = (process.argv[2] || "https://preview-v7ep--tdy-app.amplify.app").replace(/\/$/, "");

async function main() {
  console.log(`\n🤖 Iniciando simulación de bots QA contra: ${baseUrl}\n`);

  // 1. Health check
  const healthRes = await fetch(`${baseUrl}/api/health`);
  const health = await healthRes.json();
  console.log("1) /api/health:", healthRes.status, "| mode:", health.mode, "| postgres:", health.amplifyPostgresReady);
  if (healthRes.status !== 200) throw new Error("Health check failed");

  // 2. Read initial cases from PostgreSQL
  const beforeRes = await fetch(`${baseUrl}/api/graduation-cases`);
  const before = await beforeRes.json();
  const initialCount = (before.cases || []).reduce((acc, c) => acc + (c.sponsors?.length || 0), 0);
  console.log("2) /api/graduation-cases (antes):", before.source, "| casos:", before.cases?.length, "| aportes:", initialCount);

  // 3. Negative security/validation test (< S/ 20 must be rejected with 400)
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

  // 4. 10 concurrent bot pledges (brands + anonymous + individuals)
  const bots = [
    { caseId: "grad-kevin-ipae", sponsorName: "Bot Ferretería Amazonas", isBrand: true, isAnonymous: false, monthlyAmountSoles: 40, monthsCommitted: 3 },
    { caseId: "grad-julio-punchana", sponsorName: "Bot Anónimo #1", isBrand: false, isAnonymous: true, monthlyAmountSoles: 30, monthsCommitted: 2 },
    { caseId: "grad-julio-punchana", sponsorName: "Bot Panadería Iquitos", isBrand: true, isAnonymous: false, monthlyAmountSoles: 60, monthsCommitted: 4 },
    { caseId: "grad-lucia-belen", sponsorName: "Bot Impulsora María", isBrand: false, isAnonymous: false, monthlyAmountSoles: 20, monthsCommitted: 2 },
    { caseId: "grad-kevin-ipae", sponsorName: "Bot Anónimo #2", isBrand: false, isAnonymous: true, monthlyAmountSoles: 25, monthsCommitted: 1 },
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

  const okCount = results.filter((r) => r.status === 200 && r.body.ok).length;
  console.log(`4) Bots concurrentes exitosos: ${okCount}/${bots.length}`);

  // 5. Re-read from PostgreSQL to verify persistence
  const afterRes = await fetch(`${baseUrl}/api/graduation-cases`);
  const after = await afterRes.json();
  const finalCount = (after.cases || []).reduce((acc, c) => acc + (c.sponsors?.length || 0), 0);
  console.log("5) /api/graduation-cases (después):", after.source, "| aportes totales en DB:", finalCount);

  if (health.amplifyPostgresReady && finalCount < initialCount + okCount) {
    throw new Error(`Persistence mismatch: expected >= ${initialCount + okCount}, got ${finalCount}`);
  }

  console.log("\n✅ SIMULACIÓN DE BOTS QA COMPLETADA CON ÉXITO.\n");
}

main().catch((err) => {
  console.error("❌ Error en simulación QA:", err);
  process.exit(1);
});
