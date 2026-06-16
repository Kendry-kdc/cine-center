// backend/src/routes/authRoutes.js
//
// Este archivo define las URLs (endpoints) relacionadas a autenticación
// y los conecta con las funciones del authController.

const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

// =========================================================
// POST /api/v1/auth/registro
// Público (sin token). Crea un nuevo CLIENTE.
// =========================================================
router.post('/registro', authController.registro);

// =========================================================
// POST /api/v1/auth/login
// Público (sin token). Devuelve un JWT si las credenciales son correctas.
// =========================================================
router.post('/login', authController.login);

// =========================================================
// GET /api/v1/auth/me
// Protegido. Requiere header: Authorization: Bearer <token>
// Devuelve los datos del usuario autenticado.
// =========================================================
router.get('/me', authMiddleware, authController.me);

module.exports = router;