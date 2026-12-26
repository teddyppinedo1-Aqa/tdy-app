import { STANDARD_PILOT_LADDER, MINOR_STUDENT_MAX_CAP } from "./financial-engine";
import { buildWhatsAppLink } from "./utils";
import type { TdyVertical, WalletProvider } from "./types";

export const AGREEMENT_PDF_VERSION = "TDY-ACUERDO-v3.0";

export type AgreementSectionId =
  | "reglas"
  | "etapa1"
  | "escala"
  | "co-aprobacion"
  | "rescate"
  | "privacidad";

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

export function openPersonalizedAgreementPdf(
  data: AgreementPdfData,
  highlightSection?: AgreementSectionId
): boolean {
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
        <strong>Estudiante Menor de Edad (16–17 años — Art. 448 Código Civil):</strong><br/>
        Autorización de padre/madre o tutor: <strong>${data.guardianFullName || "Por confirmar"}</strong>
        (DNI: ${data.guardianDni || "--------"} · ${data.guardianRelation || "Padre/Tutor"}).<br/>
        <strong>Regla legal estricta:</strong> los menores de edad solo pueden ser beneficiarios de apoyo educativo directo en <strong>Etapa 1</strong> (pago a institución/materiales) y <strong>nunca prestatarios de crédito</strong>.
      </div>`
    : "";

  const hl = (id: AgreementSectionId) => (highlightSection === id ? "section-block highlighted" : "section-block");

  const scrollScript = highlightSection
    ? `<script>window.addEventListener("load", function(){ var el = document.getElementById("${highlightSection}"); if(el){ el.scrollIntoView({ behavior: "smooth", block: "center" }); } });</script>`
    : "";

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Guía y Acuerdo Solidario TDY (${AGREEMENT_PDF_VERSION})</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; }
    h1 { color: #065f46; margin: 0 0 4px; font-size: 22px; }
    h2 { color: #047857; font-size: 15px; margin: 0 0 8px; border-bottom: 1px solid #d1fae5; padding-bottom: 4px; }
    .meta { font-size: 12px; color: #475569; margin-bottom: 16px; }
    .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; font-size: 13px; margin: 12px 0; }
    .warn { background: #fffbeb; border-color: #fcd34d; }
    .section-block { margin-top: 18px; padding: 12px 14px; border-radius: 12px; border: 1px solid transparent; }
    .highlighted { background: #ecfdf5; border: 2px solid #10b981; box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.15); }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 10px; text-align: left; }
    th { background: #ecfdf5; color: #065f46; }
    ul { padding-left: 18px; font-size: 13px; margin: 6px 0 0; }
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

  <div id="reglas" class="${hl("reglas")}">
    <h2>Sección 1 · Reglas transparentes y marco legal (Perú)</h2>
    <ul>
      <li><strong>Enfoque actual (Etapa 1 — Impulso Gradual):</strong> aportes solidarios sin retorno financiero pagados directamente a proveedores verificados, con cuentas estrictamente separadas.</li>
      <li><strong>Hoja de Ruta futura (Etapa 2 — sujeta a registro SBS y dictamen legal):</strong> el simulador de microcrédito solidario respeta las tasas máximas del BCRP actualizadas semestralmente (Circular 0008-2021-BCRP, Ley 31143), con 1 día de gracia y prepago sin penalidad.</li>
    </ul>
  </div>

  <div id="etapa1" class="${hl("etapa1")}">
    <h2>Sección 1.5 · Etapa 1: Impulso Gradual y Graduación TDY (Sin Asistencialismo)</h2>
    <ul>
      <li><strong>Modelo de 2 Etapas:</strong> en la <strong>Etapa 1 (Impulso Gradual)</strong>, un Impulsor (Aporte Solidario / Mecenazgo sin retorno financiero) cubre el despegue pagando directo a proveedores verificados por TDY, con rampa decreciente: <strong>Mes 1: 100/0%</strong> (u <strong>90/10% – 80/20%</strong> con <em>Compromiso Inicial</em> +150 pts), <strong>Mes 2: 75/25%</strong>, <strong>Mes 3: 50/50%</strong>, <strong>Mes 4: 25/75%</strong>.</li>
      <li><strong>Red de Impulsores y Sellos de Impacto:</strong> varios Impulsores (personas, marcas aliadas o <em>Impulsor Anónimo</em>) pueden unirse en un mismo caso desde S/ 20/mes eligiendo cuántos meses apoyar (1 a 4 meses). Los Impulsores visibles obtienen Sellos de Impacto (<strong>Bronce, Plata, Oro y Diamante</strong>) y figuran en el Top de Marcas con Propósito. Si un caso supera el 100%, el excedente cubre meses siguientes o refuerza el Fondo Solidario.</li>
      <li><strong>Graduación al 100% (Mes 5):</strong> al completar los 4 meses, el miembro asciende (<em>Aguilucho → Águila</em>, <em>Cadete → Oficial</em> o <em>Calichín → Minorista</em>) y pasa a la <strong>Etapa 2 (Crédito Solidario)</strong>; el Impulsor recibe su Certificado de Graduación y queda libre para apoyar a otra persona.</li>
      <li><strong>Transparencia de Redes Sociales:</strong> el 100% de los ingresos por monetización o patrocinios de los videos de impacto se destina exclusivamente al fondo solidario de la Asociación Civil TDY.</li>
    </ul>
  </div>

  <div id="escala" class="${hl("escala")}">
    <h2>Sección 2 · Escalera de montos (Años 1–2: de S/ 50 hasta S/ 500)</h2>
    <table>
      <thead>
        <tr><th>Etapa</th><th>Monto máximo</th><th>Tasa mensual (TEM)</th><th>Interés aprox. al tope (30 días)</th></tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <p style="font-size:12px;color:#475569;margin-top:6px;">
      <strong>Embajadores VIP (Mes 7+):</strong> tras completar 6 ciclos impecables y guiar duplas puntuales, puedes acceder a niveles Bronce (2 duplas / S/ 600), Plata (4 duplas / S/ 750) y Oro (6 duplas / hasta S/ 1,000) siempre al <strong>5.00 % mensual</strong> y sujeto a la regla de protección del 10 % del fondo activo.
    </p>
  </div>

  <div id="co-aprobacion" class="${hl("co-aprobacion")}">
    <h2>Sección 3.1 · Co-Aprobación Solidaria de tu Grupo (Antifraude)</h2>
    <ul>
      <li><strong>¿Para qué sirve?</strong> Evita que otra persona pida un préstamo usando tu celular sin tu permiso.</li>
      <li><strong>Cómo funciona:</strong> cuando un integrante de tu grupo (ej. <em>Guerreras de Belén</em>) solicita un préstamo, primero valida su billetera inmutable, su PIN y un video breve de 5 s; luego sus compañeros reciben el aviso en TDY para pulsar <strong>Aprobar</strong> o <strong>No aprobar</strong>.</li>
      <li><strong>Quórum:</strong> en Duplas aprueba tu pareja (1/1); en Cuartetos aprueban 2 compañeros; en Sextetos u Octetos aprueban 3. Si alguien marca <strong>No aprobar</strong>, el desembolso se detiene inmediatamente.</li>
    </ul>
  </div>

  <div id="rescate" class="${hl("rescate")}">
    <h2>Sección 3.2 · Aviso de Atraso y Tipos de Rescate Solidario</h2>
    <ul>
      <li><strong>Aviso temprano privado (Día 1 de gracia):</strong> si un integrante no registra su pago a tiempo, su grupo recibe un aviso privado para escribirle por WhatsApp y coordinar antes de que pierdan beneficios.</li>
      <li><strong>Apoyo Amistoso (máx. 1 vez por ciclo):</strong> si tu compañero tuvo una emergencia real, puedes cubrir su cuota pendiente para salvar el 100 % de la tasa, puntos y ranking del grupo sin reportarlo como moroso.</li>
      <li><strong>Pagar, Reportar y Desvincularme (Subrogación Art. 1260 C.C.):</strong> si es morosidad injustificada, pagas el saldo para proteger intacto tu historial y tasa (+100 pts de Integridad), te desvinculas automáticamente del compañero y el moroso queda bloqueado en TDY hasta reembolsarte.</li>
    </ul>
  </div>

  <div id="privacidad" class="${hl("privacidad")}">
    <h2>Sección 4 · Privacidad y Protección de Datos (Ley 29733 y D.S. 016-2024-JUS — Perú)</h2>
    <ul>
      <li>TDY <strong>nunca</strong> solicita acceso a tus contactos, galería completa ni ubicación GPS en segundo plano (bloqueado mediante cabeceras técnicas <code>Permissions-Policy</code>).</li>
      <li>Cumplimos con el consentimiento informado, derechos ARCO y protección de menores (nunca se publican rostros ni datos identificables de menores).</li>
      <li>Los datos en la nube se almacenan en AWS (EE. UU. — <code>us-east-2</code>) con aislamiento Row Level Security (RLS).</li>
    </ul>
  </div>

  <div class="footer">
    Documento informativo y de consentimiento informado de TDY (Finanzas solidarias). Al marcar "Acepto" en la aplicación, confirmas haber leído y comprendido estas reglas.
  </div>
  ${scrollScript}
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
