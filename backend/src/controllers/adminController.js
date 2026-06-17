// backend/src/controllers/adminController.js
//
// Controller del panel administrador.
// Gestión de películas, funciones, usuarios y reportes.

const { pool } = require('../database/connection');
const { hashearPassword } = require('../utils/bcrypt');

// =========================================================
// DASHBOARD
// GET /api/v1/admin/dashboard
// KPIs del negocio: ventas hoy, ingresos, ocupación.
// =========================================================
async function dashboard(req, res, next) {
  try {
    const [ventasHoy, ingresosMes, funcionesHoy, totalUsuarios] = await Promise.all([

      // Ventas del día
      pool.query(
        `SELECT COUNT(*) AS total, COALESCE(SUM(preciofinal), 0) AS ingresos
         FROM entrada WHERE fechacompra = CURRENT_DATE`
      ),

      // Ingresos del mes actual
      pool.query(
        `SELECT COALESCE(SUM(preciofinal), 0) AS total
         FROM entrada
         WHERE EXTRACT(MONTH FROM fechacompra) = EXTRACT(MONTH FROM CURRENT_DATE)
           AND EXTRACT(YEAR FROM fechacompra) = EXTRACT(YEAR FROM CURRENT_DATE)`
      ),

      // Funciones programadas hoy con ocupación
      pool.query(
        `SELECT
          f.codfuncion,
          TRIM(p.titulodistribucion) AS pelicula,
          f.horainicio,
          TRIM(s.nombresala)         AS sala,
          s.nrobutacas,
          (
            SELECT COUNT(*) FROM asiento a
            INNER JOIN entrada e ON e.codentrada = a.codentrada
            WHERE e.codfuncion = f.codfuncion
          ) AS vendidos
         FROM funcion f
         INNER JOIN pelicula p ON p.codpelicula = f.codpelicula
         INNER JOIN sala s     ON s.codsala = f.codsala
         WHERE f.fecha = CURRENT_DATE
         ORDER BY f.horainicio`
      ),

      // Total de usuarios por tipo
      pool.query(
        `SELECT tipousuario, COUNT(*) AS total
         FROM usuario
         GROUP BY tipousuario`
      )
    ]);

    res.json({
      ventasHoy: {
        cantidad: parseInt(ventasHoy.rows[0].total),
        ingresos: parseFloat(ventasHoy.rows[0].ingresos).toFixed(2)
      },
      ingresosMes: parseFloat(ingresosMes.rows[0].total).toFixed(2),
      funcionesHoy: funcionesHoy.rows.map(f => ({
        ...f,
        vendidos: parseInt(f.vendidos),
        porcentaje: Math.round((parseInt(f.vendidos) / f.nrobutacas) * 100)
      })),
      usuarios: totalUsuarios.rows
    });

  } catch (error) {
    next(error);
  }
}

// =========================================================
// PELÍCULAS
// =========================================================
async function listarTodasPeliculas(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT
        p.codpelicula,
        TRIM(p.titulooriginal)     AS titulooriginal,
        TRIM(p.titulodistribucion) AS titulodistribucion,
        p.duracion,
        p.anioproduccion           AS aniopro,
        p.fechaestreno,
        TRIM(g.genero)             AS genero,
        TRIM(c.tipoclasificacion)  AS clasificacion,
        p.idgenero,
        p.codclasificacion
       FROM pelicula p
       LEFT JOIN genero g         ON g.codgenero = p.idgenero
       LEFT JOIN clasificacion c  ON c.codclasificacion = p.codclasificacion
       ORDER BY p.titulodistribucion ASC`
    );
    res.json({ total: result.rows.length, peliculas: result.rows });
  } catch (error) { next(error); }
}

async function crearPelicula(req, res, next) {
  try {
    const {
      titulooriginal, titulodistribucion, idioma, subtituloesp,
      aniopro, urlreferencia, fechaestreno, resumen,
      duracion, pelicalificacion, idpais, codclasificacion, idgenero
    } = req.body;

    if (!titulooriginal || !titulodistribucion || !duracion) {
      return res.status(400).json({
        error: 'Título original, título de distribución y duración son obligatorios'
      });
    }

    const result = await pool.query(
      `INSERT INTO pelicula
        (titulooriginal, titulodistribucion, idiomaoriginal, subespanol,
         anioproduccion, url, fechaestreno, resumen,
         duracion, pelicalificacion, idpais, codclasificacion, idgenero)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING codpelicula`,
      [titulooriginal, titulodistribucion, idioma, subtituloesp || false,
       aniopro || null, urlreferencia, fechaestreno || null, resumen,
       duracion, pelicalificacion || null, idpais || null, codclasificacion || null, idgenero || null]
    );

    res.status(201).json({
      message: 'Película creada correctamente',
      codpelicula: result.rows[0].codpelicula
    });
  } catch (error) { next(error); }
}

async function actualizarPelicula(req, res, next) {
  try {
    const { id } = req.params;
    const {
      titulooriginal, titulodistribucion, idioma, subtituloesp,
      aniopro, urlreferencia, fechaestreno, resumen,
      duracion, pelicalificacion, idpais, codclasificacion, idgenero
    } = req.body;

    await pool.query(
      `UPDATE pelicula SET
        titulooriginal=$1, titulodistribucion=$2, idiomaoriginal=$3,
        subespanol=$4, anioproduccion=$5, url=$6,
        fechaestreno=$7, resumen=$8, duracion=$9,
        pelicalificacion=$10, idpais=$11, codclasificacion=$12, idgenero=$13
       WHERE codpelicula=$14`,
      [titulooriginal, titulodistribucion, idioma, subtituloesp || false,
       aniopro || null, urlreferencia, fechaestreno || null, resumen,
       duracion, pelicalificacion || null, idpais || null, codclasificacion || null, idgenero || null, id]
    );

    res.json({ message: 'Película actualizada correctamente' });
  } catch (error) { next(error); }
}

async function eliminarPelicula(req, res, next) {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM pelicula WHERE codpelicula = $1', [id]);
    res.json({ message: 'Película eliminada correctamente' });
  } catch (error) { next(error); }
}
// =========================================================
// FUNCIONES
// =========================================================
async function listarTodasFunciones(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT
        f.codfuncion,
        f.fecha,
        f.horainicio,
        f.horafin,
        TRIM(p.titulodistribucion) AS pelicula,
        TRIM(s.nombresala)         AS sala,
        TRIM(su.nombresucursal)    AS sucursal,
        s.nrobutacas,
        (
          SELECT COUNT(*) FROM asiento a
          INNER JOIN entrada e ON e.codentrada = a.codentrada
          WHERE e.codfuncion = f.codfuncion
        ) AS vendidos
       FROM funcion f
       INNER JOIN pelicula p  ON p.codpelicula = f.codpelicula
       INNER JOIN sala s      ON s.codsala = f.codsala
       INNER JOIN sucursal su ON su.codsucursal = s.codsucursal
       ORDER BY f.fecha DESC, f.horainicio ASC`
    );
    res.json({ total: result.rows.length, funciones: result.rows });
  } catch (error) { next(error); }
}

async function crearFuncion(req, res, next) {
  try {
    const { codpelicula, codsala, fecha, horainicio } = req.body;

    if (!codpelicula || !codsala || !fecha || !horainicio) {
      return res.status(400).json({ error: 'Todos los campos son obligatorios' });
    }

    // horafin la calcula el trigger tr_controlar_y_calcular_funcion
    const result = await pool.query(
      `INSERT INTO funcion (codpelicula, codsala, fecha, horainicio)
       VALUES ($1, $2, $3, $4)
       RETURNING codfuncion, horafin`,
      [codpelicula, codsala, fecha, horainicio]
    );

    res.status(201).json({
      message: 'Función creada. La hora de fin fue calculada automáticamente.',
      codfuncion: result.rows[0].codfuncion,
      horafin: result.rows[0].horafin
    });
  } catch (error) { next(error); }
}

async function eliminarFuncion(req, res, next) {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM funcion WHERE codfuncion = $1', [id]);
    res.json({ message: 'Función eliminada correctamente' });
  } catch (error) { next(error); }
}

// =========================================================
// SALAS (para selects del formulario de funciones)
// =========================================================
async function listarSalas(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT
        s.codsala,
        TRIM(s.nombresala) AS nombresala,
        s.nrobutacas,
        s.codsucursal,
        TRIM(su.nombresucursal) AS nombresucursal
       FROM sala s
       INNER JOIN sucursal su ON su.codsucursal = s.codsucursal
       ORDER BY su.nombresucursal, s.nombresala`
    );
    res.json({ total: result.rows.length, salas: result.rows });
  } catch (error) { next(error); }
}
// =========================================================
// USUARIOS
// =========================================================
async function listarUsuarios(req, res, next) {
  try {
    const { tipo } = req.query;

    let sql = `
      SELECT ci, TRIM(nombre) AS nombre, TRIM(apellido) AS apellido,
             telefono, correo, tipousuario
      FROM usuario
    `;
    const valores = [];

    if (tipo) {
      valores.push(tipo.toUpperCase());
      sql += ` WHERE tipousuario = $1`;
    }

    sql += ` ORDER BY apellido, nombre`;

    const result = await pool.query(sql, valores);
    res.json({ total: result.rows.length, usuarios: result.rows });
  } catch (error) { next(error); }
}

async function crearUsuario(req, res, next) {
  try {
    const { ci, nombre, apellido, telefono, correo, contrasenia, tipousuario } = req.body;

    if (!ci || !nombre || !apellido || !correo || !contrasenia || !tipousuario) {
      return res.status(400).json({ error: 'Todos los campos son obligatorios' });
    }

    if (!['CAJERO', 'ADMIN'].includes(tipousuario.toUpperCase())) {
      return res.status(400).json({ error: 'Solo se puede crear CAJERO o ADMIN desde aquí' });
    }

    const existe = await pool.query('SELECT ci FROM usuario WHERE ci = $1', [ci]);
    if (existe.rows.length > 0) {
      return res.status(409).json({ error: 'Ya existe un usuario con ese CI' });
    }

    const hash = await hashearPassword(contrasenia);

    await pool.query(
      `INSERT INTO usuario (ci, nombre, apellido, telefono, correo, contrasenia, tipousuario)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [ci, nombre, apellido, telefono, correo, hash, tipousuario.toUpperCase()]
    );

    res.status(201).json({ message: `Usuario ${tipousuario} creado correctamente` });
  } catch (error) { next(error); }
}

async function eliminarUsuario(req, res, next) {
  try {
    const { ci } = req.params;

    // No permitir eliminar al admin que está haciendo la petición
    if (parseInt(ci) === req.user.ci) {
      return res.status(400).json({ error: 'No puedes eliminar tu propio usuario' });
    }

    await pool.query('DELETE FROM usuario WHERE ci = $1', [ci]);
    res.json({ message: 'Usuario eliminado correctamente' });
  } catch (error) { next(error); }
}

// =========================================================
// REPORTES
// =========================================================
async function reporteVentas(req, res, next) {
  try {
    const { desde, hasta } = req.query;

    const result = await pool.query(
      `SELECT
        e.codentrada,
        e.fechacompra,
        e.preciofinal,
        e.ventainternet,
        TRIM(p.titulodistribucion) AS pelicula,
        TRIM(su.nombresucursal)    AS sucursal,
        TRIM(u.nombre || ' ' || u.apellido) AS cliente
       FROM entrada e
       INNER JOIN funcion f   ON f.codfuncion = e.codfuncion
       INNER JOIN pelicula p  ON p.codpelicula = f.codpelicula
       INNER JOIN sala s      ON s.codsala = f.codsala
       INNER JOIN sucursal su ON su.codsucursal = s.codsucursal
       INNER JOIN usuario u   ON u.ci = e.cicliente
       WHERE e.fechacompra BETWEEN $1 AND $2
       ORDER BY e.fechacompra DESC`,
      [desde || '2020-01-01', hasta || new Date().toISOString().split('T')[0]]
    );

    const totalIngresos = result.rows.reduce(
      (sum, e) => sum + parseFloat(e.preciofinal), 0
    );

    res.json({
      desde: desde || '2020-01-01',
      hasta: hasta || new Date().toISOString().split('T')[0],
      totalVentas: result.rows.length,
      totalIngresos: totalIngresos.toFixed(2),
      ventasOnline: result.rows.filter(e => e.ventainternet).length,
      ventasPresencial: result.rows.filter(e => !e.ventainternet).length,
      ventas: result.rows
    });

  } catch (error) { next(error); }
}

// =========================================================
// BITÁCORAS
// =========================================================
async function bitacoraVentas(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT
        id_bita,
        operacion,
        fecha,
        usuario_bd,
        codentrada_nuevo,
        cicliente_nuevo,
        preciofinal_nuevo,
        ventainternet_nuevo,
        codfuncion_nuevo
       FROM bitacora.bita_ventas
       ORDER BY fecha DESC
       LIMIT 100`
    );
    res.json({ total: result.rows.length, registros: result.rows });
  } catch (error) { next(error); }
}

async function bitacoraPrecios(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT
        id_bita,
        operacion,
        fecha,
        usuario_bd,
        codentrada,
        preciobase_anterior,
        preciofinal_anterior,
        preciobase_nuevo,
        preciofinal_nuevo
       FROM bitacora.bita_precios
       ORDER BY fecha DESC
       LIMIT 100`
    );
    res.json({ total: result.rows.length, registros: result.rows });
  } catch (error) { next(error); }
}

module.exports = {
  dashboard,
  listarTodasPeliculas,
  crearPelicula,
  actualizarPelicula,
  eliminarPelicula,
  listarTodasFunciones,
  crearFuncion,
  eliminarFuncion,
  listarSalas,
  listarUsuarios,
  crearUsuario,
  eliminarUsuario,
  reporteVentas,
  bitacoraVentas,
  bitacoraPrecios
};