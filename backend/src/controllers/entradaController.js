// backend/src/controllers/entradaController.js
//
// Controller para compra de entradas (cliente online y cajero presencial)
// y consulta del historial del cliente.
//
// ⚠️ MODELO ACTUALIZADO (estructura real de la BD):
// - "asiento" son butacas físicas PRE-EXISTENTES por sala (no se crean al comprar).
// - "entrada" es 1 fila POR ASIENTO vendido (codasiento es NOT NULL y único por función,
//   validado por el trigger control_entrada()).
// - coddescuento es OBLIGATORIO siempre (NOT NULL), incluso en venta presencial.
// - preciofinal lo calcula automáticamente el trigger validar_entrada() en la BD;
//   nosotros solo enviamos preciobase.
// - Comprar "varios asientos" = crear varias filas en "entrada", una por asiento,
//   todas con el mismo codfuncion, mismo cliente/cajero y mismo descuento.

const { pool } = require('../database/connection');

// =========================================================
// POST /api/v1/entradas
// Body: { codfuncion, codasientos: [123, 124, ...], coddescuento, cicliente? }
//
// - codasientos: array de codasiento (PK de la tabla asiento), NO fila/nroasiento.
//   El frontend los obtiene de GET /funciones/:id/asientos (ver más abajo el ajuste).
// - coddescuento: OBLIGATORIO siempre ahora (NOT NULL en la BD).
// =========================================================
async function crearEntrada(req, res, next) {
  const client = await pool.connect();
  try {
    const { codfuncion, codasientos, coddescuento, cicliente } = req.body;
    const usuarioActual = req.user;

    // ===== VALIDACIONES BÁSICAS =====
    if (!codfuncion || !codasientos || codasientos.length === 0) {
      return res.status(400).json({
        error: 'Se requiere codfuncion y al menos un asiento (codasientos)'
      });
    }

    if (!coddescuento) {
      return res.status(400).json({
        error: 'El descuento es obligatorio para registrar una entrada'
      });
    }

    // ===== DETERMINAR CLIENTE Y CAJERO SEGÚN ROL =====
    let ciclienteFinal, cicajeroFinal, esInternet;

    if (usuarioActual.tipousuario === 'CLIENTE') {
      ciclienteFinal = usuarioActual.ci;
      cicajeroFinal = null;
      esInternet = true;
    } else if (usuarioActual.tipousuario === 'CAJERO') {
      if (!cicliente) {
        return res.status(400).json({ error: 'El cajero debe indicar el CI del cliente' });
      }
      ciclienteFinal = cicliente;
      cicajeroFinal = usuarioActual.ci;
      esInternet = false;
    } else {
      return res.status(403).json({ error: 'Solo CLIENTE o CAJERO pueden crear entradas' });
    }

    // ===== PRECIO BASE POR ASIENTO =====
    // Ajusta este valor si tu negocio define un precio distinto por sala/función.
    const PRECIO_BASE = 50;

    // ===== TRANSACCIÓN: 1 FILA DE ENTRADA POR CADA ASIENTO =====
    await client.query('BEGIN');

    const codentradasCreadas = [];

    for (const codasiento of codasientos) {
      // El trigger validar_entrada() calcula preciofinal automáticamente
      // a partir de preciobase y coddescuento, así que no lo enviamos.
      const result = await client.query(
        `INSERT INTO entrada
          (coddescuento, cicliente, cicajero, codfuncion, codasiento, fechacompra, preciobase, preciofinal, ventainternet)
         VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, $6, $6, $7)
         RETURNING codentrada, preciofinal`,
        [
          coddescuento,
          ciclienteFinal,
          cicajeroFinal,
          codfuncion,
          codasiento,
          PRECIO_BASE,
          esInternet
        ]
      );
      // preciofinal enviado como placeholder ($6 = preciobase); el trigger lo recalcula
      // con el descuento real antes de guardar (BEFORE INSERT sobrescribe NEW.preciofinal).
      codentradasCreadas.push(result.rows[0]);
    }

    await client.query('COMMIT');

    const totalFinal = codentradasCreadas.reduce(
      (sum, e) => sum + parseFloat(e.preciofinal), 0
    );

    res.status(201).json({
      message: 'Entrada(s) registrada(s) correctamente',
      codentradas: codentradasCreadas.map(e => e.codentrada),
      cantidadAsientos: codentradasCreadas.length,
      preciofinal: totalFinal.toFixed(2)
    });

  } catch (error) {
    await client.query('ROLLBACK');
    // Aquí llegan los mensajes de los triggers de PostgreSQL:
    // control_entrada() -> asiento ocupado / sala incorrecta
    // validar_entrada() -> cliente/cajero inválido, descuento inexistente, promo activa, etc.
    next(error);
  } finally {
    client.release();
  }
}

// =========================================================
// GET /api/v1/entradas/mis-entradas
// Historial de entradas del cliente autenticado.
// Como ahora 1 fila = 1 asiento, agrupamos por (codfuncion, fechacompra)
// para mostrarlas como "una compra" con varios asientos en el frontend.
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
        e.codfuncion,
        TRIM(p.titulodistribucion) AS pelicula,
        f.fecha                    AS fechafuncion,
        f.horainicio,
        TRIM(s.nombresala)         AS sala,
        TRIM(su.nombresucursal)    AS sucursal,
        TRIM(d.descripciondescuento) AS descuento,
        d.porcentaje,
        a.fila,
        a.nroasiento
      FROM entrada e
      INNER JOIN funcion f   ON f.codfuncion = e.codfuncion
      INNER JOIN pelicula p  ON p.codpelicula = f.codpelicula
      INNER JOIN sala s      ON s.codsala = f.codsala
      INNER JOIN sucursal su ON su.codsucursal = s.codsucursal
      INNER JOIN asiento a   ON a.codasiento = e.codasiento
      LEFT JOIN descuento d  ON d.coddescuento = e.coddescuento
      WHERE e.cicliente = $1
      ORDER BY e.fechacompra DESC, e.codfuncion, a.fila, a.nroasiento`,
      [ci]
    );

    // ===== AGRUPAR POR COMPRA (mismo codfuncion + fechacompra) =====
    // Para que el frontend vea "1 compra con 3 asientos" en vez de 3 filas sueltas.
    const grupos = {};
    for (const row of result.rows) {
      const clave = `${row.codfuncion}-${row.fechacompra}`;
      if (!grupos[clave]) {
        grupos[clave] = {
          codentradas: [],
          pelicula: row.pelicula,
          fechafuncion: row.fechafuncion,
          horainicio: row.horainicio,
          sala: row.sala,
          sucursal: row.sucursal,
          descuento: row.descuento,
          porcentaje: row.porcentaje,
          ventainternet: row.ventainternet,
          fechacompra: row.fechacompra,
          asientos: [],
          preciofinal: 0
        };
      }
      grupos[clave].codentradas.push(row.codentrada);
      grupos[clave].asientos.push(`${row.fila.trim()}${row.nroasiento}`);
      grupos[clave].preciofinal += parseFloat(row.preciofinal);
    }

    const entradasAgrupadas = Object.values(grupos).map(g => ({
      ...g,
      asientos: g.asientos.join(', '),
      preciofinal: g.preciofinal.toFixed(2),
      codentradaPrincipal: g.codentradas[0] // usado para el link "Ver detalle"
    }));

    res.json({
      total: entradasAgrupadas.length,
      entradas: entradasAgrupadas
    });

  } catch (error) {
    next(error);
  }
}

// =========================================================
// GET /api/v1/entradas/:id
// Detalle de una entrada específica (un solo asiento).
// Si quieres ver "toda la compra", el frontend puede usar
// codfuncion + fechacompra desde mis-entradas en vez de esta ruta.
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
        TRIM(d.descripciondescuento) AS descuento,
        a.fila,
        a.nroasiento
      FROM entrada e
      INNER JOIN funcion f   ON f.codfuncion = e.codfuncion
      INNER JOIN pelicula p  ON p.codpelicula = f.codpelicula
      INNER JOIN sala s      ON s.codsala = f.codsala
      INNER JOIN sucursal su ON su.codsucursal = s.codsucursal
      INNER JOIN asiento a   ON a.codasiento = e.codasiento
      LEFT JOIN descuento d  ON d.coddescuento = e.coddescuento
      WHERE e.codentrada = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Entrada no encontrada' });
    }

    const entrada = result.rows[0];

    if (tipousuario === 'CLIENTE' && entrada.cicliente !== ci) {
      return res.status(403).json({ error: 'No tienes permiso para ver esta entrada' });
    }

    // Traemos también las demás entradas de la MISMA compra
    // (mismo codfuncion + fechacompra + cicliente) para mostrar todos los asientos juntos.
    const compraResult = await pool.query(
      `SELECT e.codentrada, a.fila, a.nroasiento, e.preciofinal
       FROM entrada e
       INNER JOIN asiento a ON a.codasiento = e.codasiento
       WHERE e.codfuncion = (SELECT codfuncion FROM entrada WHERE codentrada = $1)
         AND e.fechacompra = (SELECT fechacompra FROM entrada WHERE codentrada = $1)
         AND e.cicliente = (SELECT cicliente FROM entrada WHERE codentrada = $1)
       ORDER BY a.fila, a.nroasiento`,
      [id]
    );

    res.json({
      entrada,
      asientosCompra: compraResult.rows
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