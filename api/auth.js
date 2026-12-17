/**
 * Serverless Function para Vercel: /api/auth
 * Verifica el id_token (credential) oficial de Google Sign-In
 * y comprueba si el correo pertenece a la variable de entorno ALLOWED_EMAILS.
 *
 * Variable de entorno requerida en Vercel:
 *   ALLOWED_EMAILS = "tucorreo@gmail.com, socio1@gmail.com, alumno2@gmail.com"
 *   (Opcional pero recomendado) GOOGLE_CLIENT_ID = "tu-client-id.apps.googleusercontent.com"
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ allowed: false, error: 'Método no permitido' });
  }

  try {
    const { credential } = req.body || {};
    if (!credential) {
      return res.status(400).json({ allowed: false, error: 'Token de Google no recibido.' });
    }

    // Validar el token directamente contra los servidores oficiales de Google
    const googleRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    if (!googleRes.ok) {
      return res.status(401).json({ allowed: false, error: 'Token de Google inválido o expirado.' });
    }

    const payload = await googleRes.json();
    const expectedClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (expectedClientId && payload.aud !== expectedClientId) {
      return res.status(401).json({ allowed: false, error: 'Client ID no autorizado.' });
    }

    const email = (payload.email || '').toLowerCase().trim();
    const emailVerified = payload.email_verified === 'true' || payload.email_verified === true;
    if (!email || !emailVerified) {
      return res.status(401).json({ allowed: false, error: 'El correo de Google no está verificado.' });
    }

    // Leer lista blanca desde Vercel Environment Variables
    const rawAllowed = process.env.ALLOWED_EMAILS || '';
    const allowedList = rawAllowed
      .split(',')
      .map(e => e.toLowerCase().trim())
      .filter(Boolean);

    if (!allowedList.includes(email)) {
      return res.status(403).json({
        allowed: false,
        error: `Acceso restringido: el correo ${email} no tiene permiso activo.`
      });
    }

    return res.status(200).json({
      allowed: true,
      user: {
        email,
        name: payload.name || email,
        picture: payload.picture || null
      }
    });
  } catch (err) {
    return res.status(500).json({ allowed: false, error: 'Error interno al verificar la sesión.' });
  }
}