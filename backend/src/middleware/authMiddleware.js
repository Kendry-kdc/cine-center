// backend/src/middleware/authMiddleware.js
//
// Este middleware protege rutas que requieren estar autenticado.
// Se coloca ANTES del controller en la definición de la ruta:
//
//   router.get('/mis-entradas', authMiddleware, entradaController.misEntradas)
//
// Flujo:
// 1. Lee el header "Authorization: Bearer <token>"
// 2. Verifica la firma del token con JWT_SECRET
// 3. Si es válido, guarda los datos en req.user y llama next()
// 4. Si no es válido (o no existe), responde 401 y NO llama next()

const { verificarToken } = require('../utils/jwt');

function authMiddleware(req, res, next) {
  // El header viene como: "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({
      error: 'No se proporcionó token de autenticación'
    });
  }

  // authHeader = "Bearer eyJhbGci..."
  // Lo separamos por el espacio para quedarnos solo con el token
  const partes = authHeader.split(' ');

  if (partes.length !== 2 || partes[0] !== 'Bearer') {
    return res.status(401).json({
      error: 'Formato de token inválido. Use: Bearer <token>'
    });
  }

  const token = partes[1];

  try {
    // Si el token es válido, esto devuelve el payload original:
    // { ci, nombre, tipousuario, iat, exp }
    const payload = verificarToken(token);

    // Adjuntamos los datos del usuario a la request.
    // A partir de aquí, cualquier controller puede leer req.user
    req.user = payload;

    next(); // continúa hacia el siguiente middleware o controller

  } catch (error) {
    // jwt.verify lanza error si: la firma no coincide, el token expiró,
    // o el formato está corrupto.
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'El token ha expirado. Inicie sesión nuevamente.' });
    }
    return res.status(401).json({ error: 'Token inválido' });
  }
}

module.exports = authMiddleware;