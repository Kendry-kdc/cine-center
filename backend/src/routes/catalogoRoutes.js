// backend/src/routes/catalogoRoutes.js

const express = require('express');
const router = express.Router();
const catalogoController = require('../controllers/catalogoController');

router.get('/generos',          catalogoController.listarGeneros);
router.get('/clasificaciones',  catalogoController.listarClasificaciones);
router.get('/descuentos',       catalogoController.listarDescuentos);
router.get('/sucursales',       catalogoController.listarSucursales);

module.exports = router;