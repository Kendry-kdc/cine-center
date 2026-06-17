// backend/src/routes/cajeroRoutes.js

const express = require('express');
const router = express.Router();
const cajeroController = require('../controllers/cajeroController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Todas las rutas de cajero requieren estar autenticado como CAJERO
router.use(authMiddleware);
router.use(requireRole('CAJERO'));

// GET /api/v1/cajero/buscar-cliente?ci=...
router.get('/buscar-cliente', cajeroController.buscarCliente);

// GET /api/v1/cajero/mi-turno
router.get('/mi-turno', cajeroController.miTurno);

// GET /api/v1/cajero/ventas-hoy
router.get('/ventas-hoy', cajeroController.ventasHoy);

module.exports = router;