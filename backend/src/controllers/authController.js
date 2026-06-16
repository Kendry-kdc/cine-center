// backend/src/controllers/authController.js
//
// Este controller maneja todo lo relacionado a autenticación:
// - registro: crea un nuevo CLIENTE en la tabla "usuario"
// - login: verifica credenciales y devuelve un JWT
// - me: devuelve los datos del usuario autenticado (a partir del token)

const { pool } = require('../database/connection');
const { hashearPassword, compararPassword } = require('../utils/bcrypt');
const { generarToken } = require('../utils/jwt');

// =========================================================
// POST /api/v1/auth/registro
// Crea un nuevo CLIENTE.
// Body esperado: { ci, nombre, apellido, telefono, correo, contrasenia }
// =========================================================
async function registro(req, res, next) {
  try {
    const { ci, nombre, apellido, telefono, correo, contrasenia } = req.body;

    // ===== VALIDACIÓN BÁSICA =====
    // Verificamos que llegaron todos los campos obligatorios.
    if (!ci || !nombre || !apellido || !telefono || !correo || !contrasenia) {
      return res.status(400).json({
        error: 'Todos los campos son obligatorios: ci, nombre, apellido, telefono, correo, contrasenia'
      });
    }

    // Validación simple de longitud de contraseña
    if (contrasenia.length < 6) {
      return res.status(400).json({
        error: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    // ===== VERIFICAR QUE EL CI NO EXISTA YA =====
    // ci es la clave primaria de "usuario", no puede repetirse.
    const existeCI = await pool.query(
      'SELECT ci FROM usuario WHERE ci = $1',
      [ci]
    );

    if (existeCI.rows.length > 0) {
      return res.status(409).json({
        error: 'Ya existe un usuario registrado con ese CI'
      });
    }

    // ===== VERIFICAR QUE EL CORREO NO EXISTA YA =====
    const existeCorreo = await pool.query(
      'SELECT ci FROM usuario WHERE correo = $1',
      [correo]
    );

    if (existeCorreo.rows.length > 0) {
      return res.status(409).json({
        error: 'Ya existe un usuario registrado con ese correo'
      });
    }

    // ===== HASHEAR LA CONTRASEÑA =====
    // NUNCA guardamos la contraseña en texto plano.
    const hash = await hashearPassword(contrasenia);

    // ===== INSERTAR EL NUEVO USUARIO =====
    // Todo registro público crea un usuario tipo CLIENTE.
    // CAJERO y ADMIN se crean solo desde el panel de Administrador (Fase 6).
    const insertResult = await pool.query(
      `INSERT INTO usuario (ci, nombre, apellido, telefono, correo, contrasenia, tipousuario)
       VALUES ($1, $2, $3, $4, $5, $6, 'CLIENTE')
       RETURNING ci, nombre, apellido, telefono, correo, tipousuario`,
      [ci, nombre, apellido, telefono, correo, hash]
    );

    const nuevoUsuario = insertResult.rows[0];

    // ===== GENERAR TOKEN =====
    // Tras registrarse, el usuario queda automáticamente "logueado".
    const token = generarToken({
      ci: nuevoUsuario.ci,
      nombre: nuevoUsuario.nombre,
      tipousuario: nuevoUsuario.tipousuario
    });

    res.status(201).json({
      message: 'Usuario registrado correctamente',
      token,
      usuario: nuevoUsuario
    });

  } catch (error) {
    next(error);
  }
}

// =========================================================
// POST /api/v1/auth/login
// Body esperado: { ci, contrasenia }
// =========================================================
async function login(req, res, next) {
  try {
    const { ci, contrasenia } = req.body;

    if (!ci || !contrasenia) {
      return res.status(400).json({
        error: 'CI y contraseña son obligatorios'
      });
    }

    // ===== BUSCAR EL USUARIO POR CI =====
    const result = await pool.query(
      'SELECT ci, nombre, apellido, correo, contrasenia, tipousuario FROM usuario WHERE ci = $1',
      [ci]
    );

    if (result.rows.length === 0) {
      // No revelamos si el problema es el CI o la contraseña,
      // por seguridad (evita que alguien "adivine" CIs válidos)
      return res.status(401).json({
        error: 'Credenciales inválidas'
      });
    }

    const usuario = result.rows[0];

    // ===== COMPARAR CONTRASEÑA =====
    const passwordValida = await compararPassword(contrasenia, usuario.contrasenia);

    if (!passwordValida) {
      return res.status(401).json({
        error: 'Credenciales inválidas'
      });
    }

    // ===== GENERAR TOKEN =====
    const token = generarToken({
      ci: usuario.ci,
      nombre: usuario.nombre,
      tipousuario: usuario.tipousuario
    });

    // No devolvemos la columna "contrasenia" (ni siquiera el hash) al frontend
    res.json({
      message: 'Login exitoso',
      token,
      usuario: {
        ci: usuario.ci,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        correo: usuario.correo,
        tipousuario: usuario.tipousuario
      }
    });

  } catch (error) {
    next(error);
  }
}

// =========================================================
// GET /api/v1/auth/me
// Requiere estar autenticado (authMiddleware).
// Devuelve los datos actuales del usuario desde la BD
// (no solo lo que dice el token, sino el registro real).
// =========================================================
async function me(req, res, next) {
  try {
    // req.user fue puesto por authMiddleware después de verificar el token
    const { ci } = req.user;

    const result = await pool.query(
      'SELECT ci, nombre, apellido, telefono, correo, tipousuario FROM usuario WHERE ci = $1',
      [ci]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({ usuario: result.rows[0] });

  } catch (error) {
    next(error);
  }
}

module.exports = {
  registro,
  login,
  me
};