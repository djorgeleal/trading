export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Falta GEMINI_API_KEY en Vercel' });
  }

  const { question, snapshot } = req.body || {};
  const systemPrompt = `Eres el copiloto de trading institucional y mejor amigo del usuario dentro de su terminal privada para BTCUSDT y XAUUSD.
Responde en español, directo y accionable (máximo 4-5 viñetas). Evalúa alineación con 4h, régimen (COMP/EXP) y liquidez (LIQ_BARRIDA vs LIQ_DETRAS).`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const geminiRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `DATOS DEL GRÁFICO:\n${snapshot}\n\nPREGUNTA:\n${question}` }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] }
      })
    });

    const data = await geminiRes.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No pude generar lectura en este momento.';
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}