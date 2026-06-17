// backend/src/routes/adminRoutes.js

const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Todas las rutas admin requieren ADMIN
router.use(authMiddleware);
router.use(requireRole('ADMIN'));

// Dashboard
router.get('/dashboard', adminController.dashboard);

// Películas
router.get('/peliculas',        adminController.listarTodasPeliculas);
router.post('/peliculas',       adminController.crearPelicula);
router.put('/peliculas/:id',    adminController.actualizarPelicula);
router.delete('/peliculas/:id', adminController.eliminarPelicula);

// Funciones
router.get('/funciones',        adminController.listarTodasFunciones);
router.post('/funciones',       adminController.crearFuncion);
router.delete('/funciones/:id', adminController.eliminarFuncion);

// Usuarios
router.get('/usuarios',         adminController.listarUsuarios);
router.post('/usuarios',        adminController.crearUsuario);
router.delete('/usuarios/:ci',  adminController.eliminarUsuario);

// Reportes
router.get('/reportes/ventas',  adminController.reporteVentas);

// Bitácoras
router.get('/bitacora/ventas',  adminController.bitacoraVentas);
router.get('/bitacora/precios', adminController.bitacoraPrecios);

// Salas (para selects)
router.get('/salas', adminController.listarSalas);

module.exports = router;