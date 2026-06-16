// backend/src/routes/peliculaRoutes.js

const express = require('express');
const router = express.Router();
const peliculaController = require('../controllers/peliculaController');

// GET /api/v1/peliculas
router.get('/', peliculaController.listarPeliculas);

// GET /api/v1/peliculas/:id
router.get('/:id', peliculaController.detallePelicula);

// GET /api/v1/peliculas/:id/funciones
router.get('/:id/funciones', peliculaController.funcionesDePelicula);

module.exports = router;