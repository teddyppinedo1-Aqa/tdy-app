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
    const { imageDataUrl, fileName = "comprobante.jpg", expectedAmount = 71.88, selectedWallet = "YAPE" } = body;

    if (!imageDataUrl) {
      return NextResponse.json(
        { error: "Se requiere una captura de comprobante comprimida (< 80 KB)." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";

    // Si el usuario configura su GEMINI_API_KEY gratuita de Google AI Studio, llama a Gemini real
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
                    'Eres un lector OCR para comprobantes peruanos de Yape, Plin o Bim. Extrae ÚNICAMENTE un JSON válido sin markdown con estas claves: {"walletProvider":"YAPE|PLIN|BIM","operationNumber":"string","amount":number,"date":"YYYY-MM-DD","confidence":"ALTA|MEDIA|BAJA"}. Si no ves un campo, estima el más probable o deja null.',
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
            temperature: 0.1,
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
            walletProvider: parsed.walletProvider || selectedWallet,
            operationNumber: parsed.operationNumber || "",
            amount: Number(parsed.amount) || expectedAmount,
            date: parsed.date || new Date().toISOString().slice(0, 10),
            confidence: parsed.confidence || "ALTA",
          });
        }
      }
    }

    // Fallback determinístico para el Piloto Demo cuando GEMINI_API_KEY no está configurada
    const prefix = selectedWallet === "YAPE" ? "YP" : selectedWallet === "PLIN" ? "PL" : "BM";
    let seed = 0;
    const fingerprint = `${fileName}|${imageDataUrl.slice(0, 120)}`;
    for (let i = 0; i < fingerprint.length; i++) {
      seed = (seed * 33 + fingerprint.charCodeAt(i)) % 900000;
    }
    const simulatedOp = `${prefix}-${String(100000 + seed)}`;

    return NextResponse.json({
      source: "GEMINI_SIMULATED_PILOT",
      model: `${model} (modo piloto sin API key)`,
      walletProvider: selectedWallet,
      operationNumber: simulatedOp,
      amount: Number(expectedAmount.toFixed(2)),
      date: new Date().toISOString().slice(0, 10),
      confidence: "MEDIA (Simulación Piloto — agrega GEMINI_API_KEY gratis en .env.local para OCR real)",
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo procesar la pre-lectura del comprobante." },
      { status: 500 }
    );
  }
}
