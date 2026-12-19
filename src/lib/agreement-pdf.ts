import { STANDARD_PILOT_LADDER, MINOR_STUDENT_MAX_CAP } from "./financial-engine";
import { buildWhatsAppLink } from "./utils";
import type { TdyVertical, WalletProvider } from "./types";

export const AGREEMENT_PDF_VERSION = "TDY-ACUERDO-v2.0";

export interface AgreementPdfData {
  fullName: string;
  dni: string;
  vertical: TdyVertical;
  district: string;
  walletProvider: WalletProvider;
  walletPhone: string;
  isMinorStudent?: boolean;
  guardianFullName?: string;
  guardianDni?: string;
  guardianRelation?: string;
}

const VERTICAL_LABEL: Record<TdyVertical, string> = {
  MUJER_EMPRENDEDORA: "Mujer Emprendedora",
  ESTUDIANTE_UNIVERSITARIO: "Estudiante (Universidad / Instituto)",
  ADULTO_MAYOR_60: "Adulto Mayor (+60 años)",
};

export function openPersonalizedAgreementPdf(data: AgreementPdfData): boolean {
  if (typeof window === "undefined") return false;
  const popup = window.open("", "_blank", "width=840,height=920");
  if (!popup) return false;

  const today = new Date().toLocaleDateString("es-PE", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const rowsHtml = STANDARD_PILOT_LADDER.map(
    (s) => `
      <tr>
        <td><strong>${s.label}</strong></td>
        <td>S/ ${s.maxCap}</td>
        <td>${(s.tem * 100).toFixed(2)} %</td>
        <td>S/ ${(s.maxCap * s.tem).toFixed(2)}</td>
      </tr>`
  ).join("");

  const guardianBlock = data.isMinorStudent
    ? `
      <div class="box warn">
        <strong>Respaldo Legal para Estudiante Menor de Edad (16–17 años):</strong><br/>
        Titular Legal del Contrato y Billetera: <strong>${data.guardianFullName || "Por confirmar"}</strong>
        (DNI: ${data.guardianDni || "--------"} · ${data.guardianRelation || "Padre/Tutor"}).<br/>
        Tope prudencial aplicable hasta cumplir 18 años: <strong>S/ ${MINOR_STUDENT_MAX_CAP}</strong>.
        Al cumplir 18 años, el estudiante hereda su historial y puntos intactos.
      </div>`
    : "";

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Guía y Acuerdo Solidario TDY (${AGREEMENT_PDF_VERSION})</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; }
    h1 { color: #065f46; margin: 0 0 4px; font-size: 22px; }
    h2 { color: #047857; font-size: 15px; margin-top: 20px; border-bottom: 1px solid #d1fae5; padding-bottom: 4px; }
    .meta { font-size: 12px; color: #475569; margin-bottom: 16px; }
    .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; font-size: 13px; margin: 12px 0; }
    .warn { background: #fffbeb; border-color: #fcd34d; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 10px; text-align: left; }
    th { background: #ecfdf5; color: #065f46; }
    ul { padding-left: 18px; font-size: 13px; }
    li { margin-bottom: 6px; }
    .footer { margin-top: 24px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
    @media print { .no-print { display: none; } body { margin: 16px; } }
    .btn { background: #10b981; color: #022c22; border: 0; padding: 10px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; margin-bottom: 16px; }
  </style>
</head>
<body>
  <button class="btn no-print" onclick="window.print()">Guardar como PDF / Imprimir</button>
  <h1>TDY — Guía Clara y Acuerdo Solidario</h1>
  <div class="meta">Versión: <strong>${AGREEMENT_PDF_VERSION}</strong> · Fecha de emisión: ${today} · Iquitos, Perú</div>

  <div class="box">
    <strong>Titular:</strong> ${data.fullName || "Nuevo Integrante TDY"} · <strong>DNI:</strong> ${data.dni || "--------"}<br/>
    <strong>Perfil:</strong> ${VERTICAL_LABEL[data.vertical]} · <strong>Distrito:</strong> ${data.district}<br/>
    <strong>Billetera inmutable registrada:</strong> ${data.walletProvider} (${data.walletPhone || "Por confirmar"})
  </div>
  ${guardianBlock}

  <h2>1. Reglas simples de tu préstamo (Sin costos ocultos)</h2>
  <ul>
    <li><strong>Siempre ves el costo en soles antes de aceptar:</strong> respetamos el tope legal del Perú (Ley 31143 / BCRP: máximo 6.48 % mensual). Al pagar puntual tu tasa baja progresivamente hasta el <strong>piso mínimo de 5.00 % mensual</strong>.</li>
    <li><strong>1 día de gracia sin recargo:</strong> si tienes un inconveniente de señal o billetera, tienes 1 día adicional sin costo. Desde el día 2 aplica únicamente la mora legal BCRP (≤ 0.97 % mensual).</li>
    <li><strong>Pago anticipado sin penalidad:</strong> si pagas antes de los 30 días, solo pagas el interés de los días realmente usados.</li>
  </ul>

  <h2>2. Escalera de montos (Años 1–2: de S/ 50 hasta S/ 500)</h2>
  <table>
    <thead>
      <tr><th>Etapa</th><th>Monto máximo</th><th>Tasa mensual (TEM)</th><th>Interés aprox. al tope (30 días)</th></tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <p style="font-size:12px;color:#475569;margin-top:6px;">
    <strong>Embajadores VIP (Mes 7+):</strong> tras completar 6 ciclos impecables y guiar duplas puntuales, puedes acceder a niveles Bronce (2 duplas / S/ 600), Plata (4 duplas / S/ 750) y Oro (6 duplas / hasta S/ 1,000) siempre al <strong>5.00 % mensual</strong> y sujeto a la regla de protección del 10 % del fondo activo.
  </p>

  <h2>3. Respaldo en grupo y seguridad contra fraudes</h2>
  <ul>
    <li><strong>Tu grupo confirma contigo:</strong> para evitar pedidos sin tu permiso, tu préstamo solo sale a tu billetera registrada, con tu PIN de 6 dígitos, un video breve de 5 segundos y la aprobación de tus compañeros de grupo.</li>
    <li><strong>Apoyo ante atrasos:</strong> si un compañero se atrasa 1 día, el grupo recibe un aviso privado para apoyarse (Rescate Amistoso) o cancelar y desvincularse protegiendo su historial.</li>
    <li><strong>Protección al buen pagador:</strong> si tu grupo se disuelve sin deuda, tu historial y monto quedan protegidos por 90 días.</li>
  </ul>

  <h2>4. Privacidad garantizada (Ley 32183 y Ley 29733 — Perú)</h2>
  <ul>
    <li>TDY <strong>nunca</strong> solicita acceso a tus contactos, galería completa ni ubicación GPS en segundo plano.</li>
    <li>Nunca subas fotos de rostros de menores de edad.</li>
    <li>Los videos breves de confirmación se <strong>eliminan automáticamente</strong> de Google Drive tras cancelar tu préstamo (30–90 días), conservando solo el código de auditoría.</li>
  </ul>

  <div class="footer">
    Documento informativo y de consentimiento informado de TDY (Finanzas solidarias). Al marcar "Acepto" en la aplicación, confirmas haber leído y comprendido estas reglas.
  </div>
</body>
</html>`;

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  return true;
}

export function buildAgreementWhatsAppUrl(data: AgreementPdfData): string {
  const targetPhone = data.walletPhone && data.walletPhone.length >= 9 ? data.walletPhone : "965812409";
  const text = `Hola ${data.fullName || ""}! Aquí tienes tu resumen de la Guía TDY (${AGREEMENT_PDF_VERSION}):
1) Montos de S/ 50 a S/ 500 (tasa transparente 6.48% bajando hasta piso 5.00% mensual, 1 día de gracia).
2) Seguridad: desembolso solo a tu ${data.walletProvider} registrado, con PIN y aprobación de tu grupo.
3) Privacidad Ley 32183/29733: cero acceso a contactos y borrado automático de videos al cancelar.
4) Premios: pagar puntual suma puntos para sorteos mensuales.`;
  return buildWhatsAppLink(targetPhone, text);
}
