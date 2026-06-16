// backend/src/utils/jwt.js
//
// JWT = JSON Web Token.
// Es un "carnet de identidad digital" que el servidor firma
// y entrega al usuario tras un login exitoso.
// El usuario lo envía en cada petición protegida, y el servidor
// verifica la firma para confirmar que es válido y no fue alterado.

const jwt = require('jsonwebtoken');

// ===== GENERAR TOKEN =====
// payload: datos que queremos guardar dentro del token
// (NUNCA poner contraseñas aquí, el token no es secreto para quien lo tiene)
function generarToken(payload) {
  return jwt.sign(
    payload,
    process.env.JWT_SECRET,          // clave secreta para firmar (está en .env)
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' } // tiempo de vida del token
  );
}

// ===== VERIFICAR TOKEN =====
// Si el token es válido y no expiró, devuelve el payload original.
// Si es inválido/expirado, jwt.verify lanza un error (lo capturamos afuera).
function verificarToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = {
  generarToken,
  verificarToken
};