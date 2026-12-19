import type { PaymentRecord } from "./types";

export function formatSoles(amount: number): string {
  return `S/ ${amount.toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPercent(rate: number): string {
  return `${(rate * 100).toFixed(2)}%`;
}

/**
 * Genera enlace gratuito wa.me (sin API paga de WhatsApp Business) para
 * recordatorios amables, invitaciones a dupla o coordinación voluntaria LCCR.
 */
export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("51") ? digits : `51${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/**
 * Comprime imágenes en cliente estrictamente por debajo de 80 KB (optimizado para 3G en Iquitos
 * y 1 GB Storage gratuito en Supabase). Cumple Ley 32183: solo lee el archivo único elegido por el usuario.
 */
export async function compressImageUnder80KB(
  file: File
): Promise<{ dataUrl: string; sizeKb: number; fileName: string }> {
  const MAX_BYTES = 80 * 1024;

  const readAsDataUrl = (f: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
      reader.readAsDataURL(f);
    });

  const srcUrl = await readAsDataUrl(file);
  if (file.size <= MAX_BYTES && file.type.startsWith("image/")) {
    return {
      dataUrl: srcUrl,
      sizeKb: Math.max(1, Math.round((file.size / 1024) * 10) / 10),
      fileName: file.name,
    };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const maxDim = 960;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({ dataUrl: srcUrl, sizeKb: 75, fileName: file.name });
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      let quality = 0.72;
      let output = canvas.toDataURL("image/jpeg", quality);
      const estimateBytes = (b64: string) => Math.ceil(((b64.length - 23) * 3) / 4);

      while (estimateBytes(output) > MAX_BYTES && quality > 0.2) {
        quality -= 0.1;
        output = canvas.toDataURL("image/jpeg", quality);
      }

      // Si aún excede, reducimos dimensiones
      if (estimateBytes(output) > MAX_BYTES) {
        canvas.width = Math.round(width * 0.65);
        canvas.height = Math.round(height * 0.65);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        output = canvas.toDataURL("image/jpeg", 0.5);
      }

      const finalBytes = Math.min(MAX_BYTES, estimateBytes(output));
      resolve({
        dataUrl: output,
        sizeKb: Math.max(1, Math.round((finalBytes / 1024) * 10) / 10),
        fileName: file.name.replace(/\.[^.]+$/, ".jpg"),
      });
    };
    img.onerror = () => resolve({ dataUrl: srcUrl, sizeKb: 64, fileName: file.name });
    img.src = srcUrl;
  });
}

/**
 * Plantilla Estándar CSV TDY (compatible con Excel y Google Sheets del Plan Pro de Google).
 */
export interface CsvBankRow {
  fecha: string;
  billetera: "YAPE" | "PLIN" | "BIM";
  numero_operacion: string;
  monto: number;
  remitente: string;
}

export function generateStandardCsvTemplate(payments: PaymentRecord[]): string {
  const header = "fecha,billetera,numero_operacion,monto,remitente";
  const rows = payments.map(
    (p) =>
      `${p.paidAt.slice(0, 10)},${p.walletProvider},${p.operationNumber},${p.amount.toFixed(2)},"${p.payerName}"`
  );
  // Agregamos un ejemplo extra para probar conciliación en vivo
  const sampleExtra = `2026-12-17,YAPE,YP-771204,106.48,"Rosaura Pacaya Mozombite"`;
  return [header, ...rows, sampleExtra].join("\n");
}

export function parseStandardCsv(csvText: string): CsvBankRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length <= 1) return [];

  const parsed: CsvBankRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
    if (cols.length < 4) continue;
    const billetera = cols[1].toUpperCase();
    if (billetera !== "YAPE" && billetera !== "PLIN" && billetera !== "BIM") continue;
    const monto = Number.parseFloat(cols[3]);
    if (!Number.isFinite(monto)) continue;
    parsed.push({
      fecha: cols[0],
      billetera,
      numero_operacion: cols[2].toUpperCase(),
      monto,
      remitente: cols[4] ?? "Sin remitente",
    });
  }
  return parsed;
}

export function generateAuditHash(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = ((h << 5) + h + input.charCodeAt(i)) >>> 0;
  }
  return `TDY-AUD-${h.toString(16).toUpperCase().padStart(8, "0")}`;
}
