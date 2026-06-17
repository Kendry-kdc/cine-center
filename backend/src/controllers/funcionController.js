// backend/src/controllers/funcionController.js
//
// Controller para funciones y disponibilidad de asientos.

const { pool } = require('../database/connection');

// =========================================================
// GET /api/v1/funciones/:id
// Detalle de una función con su película, sala y sucursal.
// =========================================================
async function detalleFuncion(req, res, next) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT
        f.codfuncion,
        f.fecha,
        f.horainicio,
        f.horafin,
        p.codpelicula,
        TRIM(p.titulodistribucion) AS titulodistribucion,
        TRIM(p.titulooriginal)     AS titulooriginal,
        p.duracion,
        p.pelicalificacion,
        TRIM(c.tipoclasificacion)  AS clasificacion,
        s.codsala,
        TRIM(s.nombresala)         AS nombresala,
        s.nrobutacas,
        su.codsucursal,
        TRIM(su.nombresucursal)    AS nombresucursal,
        TRIM(su.direccionsucursal) AS direccionsucursal
      FROM funcion f
      INNER JOIN pelicula p      ON p.codpelicula = f.codpelicula
      INNER JOIN sala s          ON s.codsala = f.codsala
      INNER JOIN sucursal su     ON su.codsucursal = s.codsucursal
      LEFT JOIN clasificacion c  ON c.codclasificacion = p.codclasificacion
      WHERE f.codfuncion = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Función no encontrada' });
    }

    res.json({ funcion: result.rows[0] });

  } catch (error) {
    next(error);
  }
}

// =========================================================
// GET /api/v1/funciones/:id/asientos
// Mapa completo de asientos FÍSICOS de la sala (pre-existentes
// en la tabla "asiento"). Marca cuáles están OCUPADOS para
// ESTA función específica (consultando entrada.codasiento)
// y cuáles están LIBRES.
// =========================================================
async function asientosDeFuncion(req, res, next) {
  try {
    const { id } = req.params;

    // Sala de esta función
    const funcionResult = await pool.query(
      `SELECT f.codfuncion, f.codsala, s.nrobutacas
       FROM funcion f
       INNER JOIN sala s ON s.codsala = f.codsala
       WHERE f.codfuncion = $1`,
      [id]
    );

    if (funcionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Función no encontrada' });
    }

    const { codsala, nrobutacas } = funcionResult.rows[0];

    // Todos los asientos FÍSICOS de la sala (ya deben existir en la BD)
    const asientosResult = await pool.query(
      `SELECT codasiento, fila, nroasiento
       FROM asiento
       WHERE codsala = $1
       ORDER BY fila, nroasiento`,
      [codsala]
    );

    // Asientos ocupados para ESTA función (entrada.codasiento ya es directo)
    const ocupadosResult = await pool.query(
      `SELECT codasiento FROM entrada WHERE codfuncion = $1`,
      [id]
    );
    const ocupados = new Set(ocupadosResult.rows.map(r => r.codasiento));

    // Agrupar por fila para el mapa visual
    const filasMap = {};
    for (const asiento of asientosResult.rows) {
      const fila = asiento.fila.trim();
      if (!filasMap[fila]) filasMap[fila] = [];
      filasMap[fila].push({
        codasiento: asiento.codasiento,
        nroasiento: asiento.nroasiento,
        estado: ocupados.has(asiento.codasiento) ? 'OCUPADO' : 'LIBRE'
      });
    }

    const mapa = Object.keys(filasMap)
      .sort()
      .map(fila => ({ fila, asientos: filasMap[fila] }));

    res.json({
      codsala,
      nrobutacas,
      totalAsientosFisicos: asientosResult.rows.length,
      ocupados: ocupados.size,
      libres: asientosResult.rows.length - ocupados.size,
      mapa
    });

  } catch (error) {
    next(error);
  }
}
// =========================================================
// GET /api/v1/funciones
// Lista funciones del día o por fecha.
// Query param: ?fecha=YYYY-MM-DD (default: hoy)
// =========================================================
async function listarFunciones(req, res, next) {
  try {
    const { fecha } = req.query;
    const fechaBusqueda = fecha || 'CURRENT_DATE';

    const result = await pool.query(
      `SELECT
        f.codfuncion,
        f.fecha,
        f.horainicio,
        f.horafin,
        TRIM(p.titulodistribucion) AS pelicula,
        p.duracion,
        TRIM(s.nombresala)         AS sala,
        s.nrobutacas,
        TRIM(su.nombresucursal)    AS sucursal,
        (
          SELECT COUNT(*) FROM asiento a
          INNER JOIN entrada e ON e.codentrada = a.codentrada
          WHERE e.codfuncion = f.codfuncion
        ) AS asientos_ocupados
      FROM funcion f
      INNER JOIN pelicula p  ON p.codpelicula = f.codpelicula
      INNER JOIN sala s      ON s.codsala = f.codsala
      INNER JOIN sucursal su ON su.codsucursal = s.codsucursal
      WHERE f.fecha = ${fecha ? '$1' : 'CURRENT_DATE'}
      ORDER BY f.horainicio ASC`,
      fecha ? [fecha] : []
    );

    res.json({
      fecha: fecha || new Date().toISOString().split('T')[0],
      total: result.rows.length,
      funciones: result.rows
    });

  } catch (error) {
    next(error);
  }
}

module.exports = {
  detalleFuncion,
  asientosDeFuncion,
  listarFunciones
};