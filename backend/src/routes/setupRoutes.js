// backend/src/routes/setupRoutes.js

const express = require('express');
const router = express.Router();
const setupController = require('../controllers/setupController');

router.post('/activar-admin', setupController.activarAdminInicial);

module.exports = router;