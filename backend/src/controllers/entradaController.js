// backend/src/controllers/entradaController.js
//
// Controller para compra de entradas (cliente online y cajero presencial)
// y consulta del historial del cliente.

const { pool } = require('../database/connection');

// =========================================================
// POST /api/v1/entradas
// Crea una entrada con sus asientos en una transacción.
// Body: { codfuncion, asientos: [{fila, nroasiento}], coddescuento? }
//
// - Si ventainternet=true  → lo llama el cliente (desde React)
// - Si ventainternet=false → lo llama el cajero (desde React)
// =========================================================
async function crearEntrada(req, res, next) {
  const client = await pool.connect(); // cliente del pool para transacción
  try {
    const { codfuncion, asientos, coddescuento, cicliente } = req.body;
    const usuarioActual = req.user; // viene del authMiddleware

    // ===== VALIDACIONES BÁSICAS =====
    if (!codfuncion || !asientos || asientos.length === 0) {
      return res.status(400).json({
        error: 'Se requiere codfuncion y al menos un asiento'
      });
    }

    // ===== DETERMINAR CI DEL CLIENTE Y CAJERO SEGÚN ROL =====
    let ciclienteFinal, cicajeroFinal, esInternet;

    if (usuarioActual.tipousuario === 'CLIENTE') {
      // Compra online: el cliente es quien está logueado
      ciclienteFinal = usuarioActual.ci;
      cicajeroFinal = null;
      esInternet = true;
    } else if (usuarioActual.tipousuario === 'CAJERO') {
      // Venta presencial: el cajero busca al cliente por CI
      if (!cicliente) {
        return res.status(400).json({ error: 'El cajero debe indicar el CI del cliente' });
      }
      ciclienteFinal = cicliente;
      cicajeroFinal = usuarioActual.ci;
      esInternet = false;
    } else {
      return res.status(403).json({ error: 'Solo CLIENTE o CAJERO pueden crear entradas' });
    }

    // ===== VALIDACIÓN: INTERNET REQUIERE DESCUENTO =====
    // Regla de negocio RN-02 de tu BD
    if (esInternet && !coddescuento) {
      return res.status(400).json({
        error: 'Las compras online requieren seleccionar un descuento'
      });
    }

    // ===== OBTENER PRECIO BASE DE LA FUNCIÓN =====
    // Calculamos precio base como 50 (ajusta según tu BD o agrega columna precio)
    const PRECIO_BASE = 50;

    // ===== CALCULAR PRECIO FINAL CON DESCUENTO =====
    let preciofinal = PRECIO_BASE * asientos.length;

    if (coddescuento) {
      const descResult = await client.query(
        'SELECT porcentaje FROM descuento WHERE coddescuento = $1',
        [coddescuento]
      );
      if (descResult.rows.length > 0) {
        const porcentaje = parseFloat(descResult.rows[0].porcentaje);
        preciofinal = preciofinal * (1 - porcentaje / 100);
        preciofinal = Math.round(preciofinal * 100) / 100;
      }
    }

    // ===== TRANSACCIÓN =====
    // Todo el INSERT debe ocurrir junto: si un asiento falla, se revierte todo
    await client.query('BEGIN');

    // Insertar la entrada principal
    const entradaResult = await client.query(
      `INSERT INTO entrada
        (coddescuento, cicliente, cicajero, fechacompra, preciobase, preciofinal, ventainternet, codfuncion)
       VALUES ($1, $2, $3, CURRENT_DATE, $4, $5, $6, $7)
       RETURNING codentrada`,
      [
        coddescuento || null,
        ciclienteFinal,
        cicajeroFinal,
        PRECIO_BASE * asientos.length,
        preciofinal,
        esInternet,
        codfuncion
      ]
    );

    const codentrada = entradaResult.rows[0].codentrada;

    // Insertar cada asiento (el trigger de BD verifica duplicados y capacidad)
    for (const asiento of asientos) {
      await client.query(
        `INSERT INTO asiento (codentrada, codsala, fila, nroasiento)
         SELECT $1, f.codsala, $2, $3
         FROM funcion f WHERE f.codfuncion = $4`,
        [codentrada, asiento.fila, asiento.nroasiento, codfuncion]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Entrada registrada correctamente',
      codentrada,
      preciofinal,
      asientos: asientos.length
    });

  } catch (error) {
    await client.query('ROLLBACK');
    // Los errores de triggers de PostgreSQL vienen en error.message
    next(error);
  } finally {
    client.release(); // devuelve la conexión al pool
  }
}

// =========================================================
// GET /api/v1/entradas/mis-entradas
// Historial de entradas del cliente autenticado.
// =========================================================
async function misEntradas(req, res, next) {
  try {
    const { ci } = req.user;

    const result = await pool.query(
      `SELECT
        e.codentrada,
        e.fechacompra,
        e.preciobase,
        e.preciofinal,
        e.ventainternet,
        TRIM(p.titulodistribucion) AS pelicula,
        f.fecha                    AS fechafuncion,
        f.horainicio,
        TRIM(s.nombresala)         AS sala,
        TRIM(su.nombresucursal)    AS sucursal,
        TRIM(d.descripciondescuento) AS descuento,
        d.porcentaje,
        (
          SELECT STRING_AGG(a.fila || a.nroasiento::text, ', ')
          FROM asiento a WHERE a.codentrada = e.codentrada
        ) AS asientos
      FROM entrada e
      INNER JOIN funcion f   ON f.codfuncion = e.codfuncion
      INNER JOIN pelicula p  ON p.codpelicula = f.codpelicula
      INNER JOIN sala s      ON s.codsala = f.codsala
      INNER JOIN sucursal su ON su.codsucursal = s.codsucursal
      LEFT JOIN descuento d  ON d.coddescuento = e.coddescuento
      WHERE e.cicliente = $1
      ORDER BY e.fechacompra DESC`,
      [ci]
    );

    res.json({
      total: result.rows.length,
      entradas: result.rows
    });

  } catch (error) {
    next(error);
  }
}

// =========================================================
// GET /api/v1/entradas/:id
// Detalle de una entrada específica.
// =========================================================
async function detalleEntrada(req, res, next) {
  try {
    const { id } = req.params;
    const { ci, tipousuario } = req.user;

    const result = await pool.query(
      `SELECT
        e.codentrada,
        e.fechacompra,
        e.preciobase,
        e.preciofinal,
        e.ventainternet,
        e.cicliente,
        TRIM(p.titulodistribucion) AS pelicula,
        f.fecha AS fechafuncion,
        f.horainicio,
        f.horafin,
        TRIM(s.nombresala) AS sala,
        TRIM(su.nombresucursal) AS sucursal,
        TRIM(d.descripciondescuento) AS descuento
      FROM entrada e
      INNER JOIN funcion f   ON f.codfuncion = e.codfuncion
      INNER JOIN pelicula p  ON p.codpelicula = f.codpelicula
      INNER JOIN sala s      ON s.codsala = f.codsala
      INNER JOIN sucursal su ON su.codsucursal = s.codsucursal
      LEFT JOIN descuento d  ON d.coddescuento = e.coddescuento
      WHERE e.codentrada = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Entrada no encontrada' });
    }

    const entrada = result.rows[0];

    // Un cliente solo puede ver SUS propias entradas
    if (tipousuario === 'CLIENTE' && entrada.cicliente !== ci) {
      return res.status(403).json({ error: 'No tienes permiso para ver esta entrada' });
    }

    // Asientos de esta entrada
    const asientosResult = await pool.query(
      `SELECT fila, nroasiento FROM asiento WHERE codentrada = $1 ORDER BY fila, nroasiento`,
      [id]
    );

    res.json({
      entrada,
      asientos: asientosResult.rows
    });

  } catch (error) {
    next(error);
  }
}

module.exports = {
  crearEntrada,
  misEntradas,
  detalleEntrada
};