// backend/src/controllers/peliculaController.js
//
// Controller del catálogo público de películas.
// Estos endpoints NO requieren autenticación: cualquier visitante
// puede ver la cartelera, el detalle de una película y sus funciones.
//
// NOTA: los nombres de columna de la tabla "pelicula" fueron
// actualizados para coincidir con la estructura real de la BD:
//   urlreferencia  -> url
//   idioma         -> idiomaoriginal
//   subtituloesp   -> subespanol
//   aniopro        -> anioproduccion

const { pool } = require('../database/connection');

// =========================================================
// GET /api/v1/peliculas
// Lista películas que tienen al menos una función programada
// HOY o en el futuro (cartelera vigente).
//
// Query params opcionales:
//   ?genero=ID         -> filtra por idgenero
//   ?clasificacion=ID  -> filtra por codclasificacion
// =========================================================
async function listarPeliculas(req, res, next) {
  try {
    const { genero, clasificacion } = req.query;

    let sql = `
      SELECT DISTINCT
        p.codpelicula,
        TRIM(p.titulooriginal)     AS titulooriginal,
        TRIM(p.titulodistribucion) AS titulodistribucion,
        p.duracion,
        p.pelicalificacion,
        p.fechaestreno,
        TRIM(p.resumen)            AS resumen,
        TRIM(p.url)                AS urlreferencia,
        TRIM(g.genero)             AS genero,
        g.codgenero,
        TRIM(c.tipoclasificacion)  AS clasificacion,
        c.codclasificacion,
        TRIM(pa.pais)              AS pais
      FROM pelicula p
      INNER JOIN funcion f      ON f.codpelicula = p.codpelicula
      LEFT JOIN genero g        ON g.codgenero = p.idgenero
      LEFT JOIN clasificacion c ON c.codclasificacion = p.codclasificacion
      LEFT JOIN pais pa         ON pa.idpais = p.idpais
      WHERE f.fecha >= CURRENT_DATE
    `;

    const valores = [];

    if (genero) {
      valores.push(genero);
      sql += ` AND p.idgenero = $${valores.length}`;
    }

    if (clasificacion) {
      valores.push(clasificacion);
      sql += ` AND p.codclasificacion = $${valores.length}`;
    }

    sql += ` ORDER BY titulodistribucion ASC`;

    const result = await pool.query(sql, valores);

    res.json({
      total: result.rows.length,
      peliculas: result.rows
    });

  } catch (error) {
    next(error);
  }
}

// =========================================================
// GET /api/v1/peliculas/:id
// Detalle completo de una película: info, elenco, director.
// =========================================================
async function detallePelicula(req, res, next) {
  try {
    const { id } = req.params;

    const peliculaResult = await pool.query(
      `SELECT
        p.codpelicula,
        TRIM(p.titulooriginal)     AS titulooriginal,
        TRIM(p.titulodistribucion) AS titulodistribucion,
        TRIM(p.idiomaoriginal)     AS idioma,
        p.subespanol               AS subtituloesp,
        p.anioproduccion           AS aniopro,
        TRIM(p.url)                AS urlreferencia,
        p.fechaestreno,
        TRIM(p.resumen)            AS resumen,
        p.duracion,
        p.pelicalificacion,
        TRIM(g.genero)             AS genero,
        g.codgenero,
        TRIM(c.tipoclasificacion)  AS clasificacion,
        c.codclasificacion,
        TRIM(pa.pais)              AS pais
      FROM pelicula p
      LEFT JOIN genero g        ON g.codgenero = p.idgenero
      LEFT JOIN clasificacion c ON c.codclasificacion = p.codclasificacion
      LEFT JOIN pais pa         ON pa.idpais = p.idpais
      WHERE p.codpelicula = $1`,
      [id]
    );

    if (peliculaResult.rows.length === 0) {
      return res.status(404).json({ error: 'Película no encontrada' });
    }

    const elencoResult = await pool.query(
      `SELECT
        pa.codparticipacion,
        pa.tipoparticipacion,
        TRIM(e.nombre)   AS nombre,
        TRIM(e.apellido) AS apellido,
        TRIM(pe.nombrepersonaje) AS nombrepersonaje
      FROM participacion pa
      INNER JOIN equipo e ON e.codequipo = pa.codequipo
      LEFT JOIN personaje pe ON pe.codparticipacion = pa.codparticipacion
      WHERE pa.codpelicula = $1
      ORDER BY pa.tipoparticipacion, e.apellido`,
      [id]
    );

    const directores = elencoResult.rows.filter(p => p.tipoparticipacion === 'director');
    const actores = elencoResult.rows.filter(p => p.tipoparticipacion === 'actor');

    res.json({
      pelicula: peliculaResult.rows[0],
      directores,
      actores
    });

  } catch (error) {
    next(error);
  }
}

// =========================================================
// GET /api/v1/peliculas/:id/funciones
// Funciones disponibles de una película (hoy y futuras),
// con datos de sala y sucursal.
// =========================================================
async function funcionesDePelicula(req, res, next) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT
        f.codfuncion,
        f.fecha,
        f.horainicio,
        f.horafin,
        s.codsala,
        TRIM(s.nombresala) AS nombresala,
        s.nrobutacas,
        su.codsucursal,
        TRIM(su.nombresucursal) AS nombresucursal,
        TRIM(su.direccionsucursal) AS direccionsucursal
      FROM funcion f
      INNER JOIN sala s      ON s.codsala = f.codsala
      INNER JOIN sucursal su ON su.codsucursal = s.codsucursal
      WHERE f.codpelicula = $1
        AND f.fecha >= CURRENT_DATE
      ORDER BY f.fecha ASC, f.horainicio ASC`,
      [id]
    );

    res.json({
      total: result.rows.length,
      funciones: result.rows
    });

  } catch (error) {
    next(error);
  }
}

module.exports = {
  listarPeliculas,
  detallePelicula,
  funcionesDePelicula
};