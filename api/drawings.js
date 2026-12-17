/**
 * Serverless Function para Vercel: /api/drawings
 * Guarda y recupera los dibujos privados de cada usuario usando
 * Upstash Redis / Vercel KV (Variables de entorno: KV_REST_API_URL y KV_REST_API_TOKEN
 * o UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN).
 */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  const redisUrl = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/$/, '');
  const redisToken = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();

  if (!redisUrl || !redisToken) {
    return res.status(503).json({
      ok: false,
      error: 'Almacenamiento en la nube no configurado aún en Vercel (KV_REST_API_URL / UPSTASH_REDIS_REST_URL).'
    });
  }

  try {
    if (req.method === 'GET') {
      const email = String(req.query.email || '').toLowerCase().trim();
      if (!email) {
        return res.status(400).json({ ok: false, error: 'Correo requerido.' });
      }
      const key = `djorgeleal:drawings:${email}`;
      const r = await fetch(`${redisUrl}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${redisToken}` },
        cache: 'no-store'
      });
      const data = await r.json();
      let parsed = {};
      if (data && data.result) {
        try {
          const first = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
          parsed = typeof first === 'string' ? JSON.parse(first) : (first || {});
        } catch (e) {
          parsed = {};
        }
      }
      return res.status(200).json({ ok: true, drawings: parsed });
    }

    if (req.method === 'POST') {
      const { email: rawEmail, drawings } = req.body || {};
      const email = String(rawEmail || '').toLowerCase().trim();
      if (!email || !drawings || typeof drawings !== 'object') {
        return res.status(400).json({ ok: false, error: 'Datos inválidos.' });
      }
      const key = `djorgeleal:drawings:${email}`;
      const r = await fetch(`${redisUrl}/set/${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'text/plain'
        },
        body: JSON.stringify(drawings)
      });
      if (!r.ok) {
        return res.status(500).json({ ok: false, error: 'No se pudo escribir en la base de datos.' });
      }
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ ok: false, error: 'Método no permitido.' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Error interno al sincronizar dibujos.' });
  }
}