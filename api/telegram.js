export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return res.status(500).json({ error: 'Faltan variables TELEGRAM_BOT_TOKEN o TELEGRAM_CHAT_ID en Vercel' });
  }

  const { asset, tf, dirLabel, prob, reg, liqLabel, zone, dir4hLabel } = req.body || {};

  const text = [
    `🚨 *PRO TERMINAL · ALERTA OB*`,
    `• *Activo:* ${asset} (${tf})`,
    `• *Bloque:* OB ${dirLabel}`,
    `• *Probabilidad:* ${prob}% (${reg})`,
    `• *Liquidez:* ${liqLabel}`,
    `• *Zona:* \`${zone}\``,
    `• *Sesgo 4h:* ${dir4hLabel}`
  ].join('\n');

  try {
    const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' })
    });

    if (!tgRes.ok) {
      const errData = await tgRes.text();
      return res.status(502).json({ error: 'Error de Telegram', detail: errData });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}