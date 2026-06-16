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
// Mapa completo de asientos de la sala para esta función.
// Marca cuáles están OCUPADOS (tienen entrada) y cuáles LIBRES.
// =========================================================
async function asientosDeFuncion(req, res, next) {
  try {
    const { id } = req.params;

    // Primero obtenemos la sala de esta función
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

    // Asientos YA OCUPADOS en esta función
    const ocupadosResult = await pool.query(
      `SELECT a.fila, a.nroasiento
       FROM asiento a
       INNER JOIN entrada e ON e.codentrada = a.codentrada
       WHERE e.codfuncion = $1`,
      [id]
    );

    // Creamos un Set para búsqueda rápida: "A-1", "A-2", etc.
    const ocupados = new Set(
      ocupadosResult.rows.map(a => `${a.fila}-${a.nroasiento}`)
    );

    // Generamos el mapa completo de asientos de la sala.
    // Usamos filas de letras (A, B, C...) y nroasiento 1..N por fila.
    // Calculamos asumiendo 10 asientos por fila (configurable).
    const ASIENTOS_POR_FILA = 10;
    const totalFilas = Math.ceil(nrobutacas / ASIENTOS_POR_FILA);
    const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    const mapaAsientos = [];
    let contadorTotal = 0;

    for (let f = 0; f < totalFilas && contadorTotal < nrobutacas; f++) {
      const fila = letras[f];
      const asientosEnFila = [];

      for (let n = 1; n <= ASIENTOS_POR_FILA && contadorTotal < nrobutacas; n++) {
        const clave = `${fila}-${n}`;
        asientosEnFila.push({
          fila,
          nroasiento: n,
          estado: ocupados.has(clave) ? 'OCUPADO' : 'LIBRE'
        });
        contadorTotal++;
      }

      mapaAsientos.push({ fila, asientos: asientosEnFila });
    }

    res.json({
      codsala,
      nrobutacas,
      ocupados: ocupadosResult.rows.length,
      libres: nrobutacas - ocupadosResult.rows.length,
      mapa: mapaAsientos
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