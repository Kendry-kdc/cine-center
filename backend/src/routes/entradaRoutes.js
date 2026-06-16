// backend/src/routes/entradaRoutes.js

const express = require('express');
const router = express.Router();
const entradaController = require('../controllers/entradaController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// POST /api/v1/entradas  (CLIENTE o CAJERO)
router.post(
  '/',
  authMiddleware,
  requireRole('CLIENTE', 'CAJERO'),
  entradaController.crearEntrada
);

// GET /api/v1/entradas/mis-entradas  (solo CLIENTE)
router.get(
  '/mis-entradas',
  authMiddleware,
  requireRole('CLIENTE'),
  entradaController.misEntradas
);

// GET /api/v1/entradas/:id  (CLIENTE, CAJERO, ADMIN)
router.get(
  '/:id',
  authMiddleware,
  entradaController.detalleEntrada
);

module.exports = router;