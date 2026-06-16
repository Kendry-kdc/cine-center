// backend/src/controllers/catalogoController.js
//
// Endpoints de catálogos: géneros, clasificaciones, descuentos, sucursales.
// Todos públicos (sin autenticación).

const { pool } = require('../database/connection');

async function listarGeneros(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT codgenero, TRIM(genero) AS genero
       FROM genero
       ORDER BY genero ASC`
    );
    res.json({ generos: result.rows });
  } catch (error) { next(error); }
}

async function listarClasificaciones(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT codclasificacion, TRIM(tipoclasificacion) AS tipoclasificacion
       FROM clasificacion
       ORDER BY codclasificacion ASC`
    );
    res.json({ clasificaciones: result.rows });
  } catch (error) { next(error); }
}

async function listarDescuentos(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT coddescuento, TRIM(descripciondescuento) AS descripcion, porcentaje
       FROM descuento
       ORDER BY descripciondescuento ASC`
    );
    res.json({ descuentos: result.rows });
  } catch (error) { next(error); }
}

async function listarSucursales(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT codsucursal, TRIM(nombresucursal) AS nombresucursal,
              TRIM(direccionsucursal) AS direccionsucursal
       FROM sucursal
       ORDER BY nombresucursal ASC`
    );
    res.json({ sucursales: result.rows });
  } catch (error) { next(error); }
}

module.exports = {
  listarGeneros,
  listarClasificaciones,
  listarDescuentos,
  listarSucursales
};  