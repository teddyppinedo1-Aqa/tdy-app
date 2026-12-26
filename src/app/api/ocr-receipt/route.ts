import { NextResponse } from "next/server";

interface OcrRequestBody {
  imageDataUrl?: string;
  fileName?: string;
  expectedAmount?: number;
  selectedWallet?: "YAPE" | "PLIN" | "BIM";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as OcrRequestBody;
    const { imageDataUrl, selectedWallet = "YAPE" } = body;

    if (!imageDataUrl) {
      return NextResponse.json(
        { error: "Se requiere una captura de comprobante comprimida (< 80 KB)." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    // Si GEMINI_API_KEY está configurada, realiza pre-lectura real (nunca sustituye conciliación bancaria)
    if (apiKey && imageDataUrl.startsWith("data:image/")) {
      const [meta, base64Data] = imageDataUrl.split(",");
      const mimeMatch = meta.match(/data:(image\/[a-zA-Z0-9.+-]+);base64/);
      const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const geminiRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text:
                    'Eres un lector OCR para comprobantes peruanos de Yape, Plin o Bim. Extrae ÚNICAMENTE un JSON válido sin markdown con estas claves: {"walletProvider":"YAPE|PLIN|BIM","operationNumber":"string|null","amount":number|null,"date":"YYYY-MM-DD|null","confidence":"ALTA|MEDIA|BAJA"}. NUNCA inventes valores; si no es legible devuelve null.',
                },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.0,
            responseMimeType: "application/json",
          },
        }),
      });

      if (geminiRes.ok) {
        const payload = await geminiRes.json();
        const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text);
          return NextResponse.json({
            source: "GEMINI_API_LIVE",
            model,
            requiresManualVerification: true,
            walletProvider: parsed.walletProvider || selectedWallet,
            operationNumber: parsed.operationNumber || "",
            amount: parsed.amount ? Number(parsed.amount) : null,
            date: parsed.date || null,
            confidence: parsed.confidence || "MEDIA",
            note: "Pre-lectura asistida por IA. Requiere conciliación humana contra el estado de cuenta antes de aprobar.",
          });
        }
      }
    }

    // Seguridad: NUNCA inventar números de operación ni montos cuando falta API key o falla Gemini
    return NextResponse.json({
      source: "MANUAL_VERIFICATION_REQUIRED",
      model: `${model} (no configurado)`,
      requiresManualVerification: true,
      walletProvider: selectedWallet,
      operationNumber: "",
      amount: null,
      date: null,
      confidence: "MANUAL",
      note: "OCR no disponible en este entorno. Ingresa el número de operación manualmente; el equipo de Backoffice lo verificará contra el estado de cuenta.",
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo procesar la pre-lectura del comprobante." },
      { status: 500 }
    );
  }
}
