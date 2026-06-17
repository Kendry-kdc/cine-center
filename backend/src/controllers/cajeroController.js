// backend/src/controllers/cajeroController.js
//
// Controller exclusivo para operaciones del CAJERO:
// - Buscar clientes por CI
// - Ver funciones del día
// - Ver su turno asignado
// Nota: la venta en sí usa entradaController.crearEntrada

const { pool } = require('../database/connection');

// =========================================================
// GET /api/v1/cajero/buscar-cliente?ci=12345678
// Busca un cliente por su CI para la venta presencial.
// =========================================================
async function buscarCliente(req, res, next) {
  try {
    const { ci } = req.query;

    if (!ci) {
      return res.status(400).json({ error: 'Se requiere el CI del cliente' });
    }

    const result = await pool.query(
      `SELECT ci, TRIM(nombre) AS nombre, TRIM(apellido) AS apellido,
              telefono, correo
       FROM usuario
       WHERE ci = $1 AND tipousuario = 'CLIENTE'`,
      [ci]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }

    res.json({ cliente: result.rows[0] });

  } catch (error) {
    next(error);
  }
}

// =========================================================
// GET /api/v1/cajero/mi-turno
// Devuelve el turno asignado al cajero autenticado HOY.
// =========================================================
async function miTurno(req, res, next) {
  try {
    const { ci } = req.user;

    const result = await pool.query(
      `SELECT
        at.codhorario,
        at.fechaturno,
        TRIM(t.tipoturno)  AS tipoturno,
        t.horainicio,
        t.horafin,
        su.codsucursal,
        TRIM(su.nombresucursal)   AS sucursal,
        TRIM(su.direccionsucursal) AS direccion,
        ca.nrocaja
       FROM asignacion_turno at
       INNER JOIN turno t      ON t.codturno = at.codturno
       INNER JOIN caja ca      ON ca.codcaja = at.codcaja
       INNER JOIN sucursal su  ON su.codsucursal = ca.codsucursal
       WHERE at.cicajero = $1
         AND at.fechaturno = CURRENT_DATE`,
      [ci]
    );

    if (result.rows.length === 0) {
      return res.json({
        turno: null,
        message: 'No tienes turno asignado para hoy'
      });
    }

    res.json({ turno: result.rows[0] });

  } catch (error) {
    next(error);
  }
}

// =========================================================
// GET /api/v1/cajero/ventas-hoy
// Ventas realizadas por el cajero autenticado hoy.
// =========================================================
async function ventasHoy(req, res, next) {
  try {
    const { ci } = req.user;

    const result = await pool.query(
      `SELECT
        e.codentrada,
        e.fechacompra,
        e.preciobase,
        e.preciofinal,
        TRIM(p.titulodistribucion) AS pelicula,
        f.horainicio,
        TRIM(s.nombresala)         AS sala,
        TRIM(u.nombre)             AS nombre_cliente,
        TRIM(u.apellido)           AS apellido_cliente,
        (
          SELECT STRING_AGG(a.fila || a.nroasiento::text, ', ')
          FROM asiento a WHERE a.codentrada = e.codentrada
        ) AS asientos
       FROM entrada e
       INNER JOIN funcion f   ON f.codfuncion = e.codfuncion
       INNER JOIN pelicula p  ON p.codpelicula = f.codpelicula
       INNER JOIN sala s      ON s.codsala = f.codsala
       INNER JOIN usuario u   ON u.ci = e.cicliente
       WHERE e.cicajero = $1
         AND e.fechacompra = CURRENT_DATE
       ORDER BY e.codentrada DESC`,
      [ci]
    );

    res.json({
      total: result.rows.length,
      totalIngresos: result.rows.reduce((sum, e) => sum + parseFloat(e.preciofinal), 0).toFixed(2),
      ventas: result.rows
    });

  } catch (error) {
    next(error);
  }
}

module.exports = {
  buscarCliente,
  miTurno,
  ventasHoy
};