// backend/src/routes/funcionRoutes.js

const express = require('express');
const router = express.Router();
const funcionController = require('../controllers/funcionController');

// GET /api/v1/funciones?fecha=YYYY-MM-DD
router.get('/', funcionController.listarFunciones);

// GET /api/v1/funciones/:id
router.get('/:id', funcionController.detalleFuncion);

// GET /api/v1/funciones/:id/asientos
router.get('/:id/asientos', funcionController.asientosDeFuncion);

module.exports = router;