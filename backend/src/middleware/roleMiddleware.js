// backend/src/middleware/roleMiddleware.js
//
// Este middleware se usa DESPUÉS de authMiddleware, porque depende
// de que req.user ya exista.
//
// Es una "fábrica de middlewares": requireRole(...) no es el middleware
// en sí, sino una función que DEVUELVE el middleware configurado
// con los roles permitidos.
//
// Uso en rutas:
//   router.post('/peliculas', authMiddleware, requireRole('ADMIN'), peliculaController.crear)
//   router.post('/entradas', authMiddleware, requireRole('CLIENTE', 'CAJERO'), entradaController.crear)

function requireRole(...rolesPermitidos) {
  // Esta es la función que Express ejecutará realmente
  return (req, res, next) => {

    // Si por alguna razón este middleware se usa sin authMiddleware antes,
    // req.user no existiría. Lo verificamos por seguridad.
    if (!req.user) {
      return res.status(401).json({
        error: 'No autenticado'
      });
    }

    const { tipousuario } = req.user;

    if (!rolesPermitidos.includes(tipousuario)) {
      return res.status(403).json({
        error: `Acceso denegado. Se requiere uno de estos roles: ${rolesPermitidos.join(', ')}`
      });
    }

    next();
  };
}

module.exports = requireRole;