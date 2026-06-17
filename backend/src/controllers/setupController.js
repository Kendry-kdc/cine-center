// backend/src/controllers/setupController.js
//
// ⚠️ CONTROLLER TEMPORAL — SOLO PARA CONFIGURACIÓN INICIAL.
// Permite generar el hash de la contraseña del primer ADMIN
// sin necesidad de estar ya logueado (huevo y gallina).
//
// Está protegido por una clave secreta en el body, NO por JWT.
// Bórralo (o comenta su ruta en app.js) después de usarlo.

const { pool } = require('../database/connection');
const { hashearPassword } = require('../utils/bcrypt');

async function activarAdminInicial(req, res, next) {
  try {
    const { claveSetup, ci, nuevaContrasenia } = req.body;

    // Clave de un solo uso definida en .env, no en el código
    if (claveSetup !== process.env.SETUP_SECRET) {
      return res.status(403).json({ error: 'Clave de configuración incorrecta' });
    }

    if (!ci || !nuevaContrasenia) {
      return res.status(400).json({ error: 'Se requiere ci y nuevaContrasenia' });
    }

    const hash = await hashearPassword(nuevaContrasenia);

    const result = await pool.query(
      `UPDATE usuario SET contrasenia = $1 WHERE ci = $2 AND tipousuario = 'ADMIN'
       RETURNING ci, nombre, tipousuario`,
      [hash, ci]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No se encontró un ADMIN con ese CI' });
    }

    res.json({
      message: 'Contraseña de administrador actualizada correctamente',
      usuario: result.rows[0]
    });

  } catch (error) {
    next(error);
  }
}

module.exports = { activarAdminInicial };