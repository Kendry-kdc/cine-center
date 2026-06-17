// backend/src/app.js

// ===== IMPORTACIONES =====
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { pool } = require('./database/connection');

// ===== CREAR LA APLICACIÓN EXPRESS =====
const app = express();

// ===== MIDDLEWARES GLOBALES =====
// Estos se ejecutan en TODAS las peticiones, en el orden en que se declaran

// 1. Helmet: agrega cabeceras HTTP de seguridad automáticamente
//    (protege contra ataques comunes como XSS, sniffing, etc.)
app.use(helmet());

// 2. CORS: permite que el frontend (React en otro puerto) pueda
//    hacer peticiones a este backend. Sin esto, el navegador
//    bloquearía las peticiones por "política de mismo origen".
// En producción, el frontend vivirá en otra URL (Vercel).
// FRONTEND_URL se define en las variables de entorno de Render.
const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL
].filter(Boolean); // filtra valores undefined si FRONTEND_URL no está definida aún

app.use(cors({
  origin: function (origin, callback) {
    // Permitir peticiones sin "origin" (ej: Postman, Thunder Client) o de la lista permitida
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('No permitido por CORS'));
    }
  },
  credentials: true
}));

// 3. Morgan: muestra en consola cada petición que llega
//    Ejemplo: "GET /api/v1/peliculas 200 15ms"
//    'dev' es un formato compacto y coloreado, ideal para desarrollo
app.use(morgan('dev'));

// 4. express.json(): permite leer el body de las peticiones POST/PUT
//    como JSON. Sin esto, req.body llegaría vacío o undefined.
app.use(express.json());

// 5. express.urlencoded(): permite leer datos de formularios HTML
//    tradicionales (no los usaremos mucho con React, pero es buena práctica)
app.use(express.urlencoded({ extended: true }));

// ===== RUTA DE PRUEBA =====
// Esta ruta nos sirve para confirmar que el servidor está vivo.
// La visitaremos en el navegador: http://localhost:3000/api/v1/health
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Servidor Cine Center funcionando correctamente',
    timestamp: new Date().toISOString()
  });
});
// ===== RUTA DE PRUEBA DE BASE DE DATOS =====
// Hace una consulta real a la tabla "cine" para confirmar
// que el flujo completo Node -> Pool -> PostgreSQL funciona.
app.get('/api/v1/db-check', async (req, res, next) => {
  try {
    const result = await pool.query('SELECT codcine, nombrecine, telefono FROM cine');

    res.json({
      status: 'ok',
      message: 'Conexión a la base de datos funcionando',
      totalRegistros: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    // Pasamos el error al middleware de errores (el último app.use)
    next(error);
  }
});



// ===== RUTAS PRINCIPALES =====
app.use('/api/v1/auth',      require('./routes/authRoutes'));
app.use('/api/v1/peliculas', require('./routes/peliculaRoutes'));
app.use('/api/v1/funciones', require('./routes/funcionRoutes'));
app.use('/api/v1/entradas',  require('./routes/entradaRoutes'));
app.use('/api/v1/cajero',    require('./routes/cajeroRoutes'));
app.use('/api/v1/admin',     require('./routes/adminRoutes'));
app.use('/api/v1',           require('./routes/catalogoRoutes'));
//app.use('/api/v1/setup', require('./routes/setupRoutes'));

// ===== MANEJO DE RUTAS NO ENCONTRADAS (404) =====
// Si ninguna ruta de arriba coincide, llegamos aquí
app.use((req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada',
    ruta: req.originalUrl
  });
});

// ===== MANEJO CENTRALIZADO DE ERRORES =====
// Express detecta esta función especial porque tiene 4 parámetros (err primero).
// Cualquier error que ocurra en controllers (con next(err)) llega aquí.
app.use((err, req, res, next) => {
  console.error('❌ Error capturado:', err.message);

  res.status(err.status || 500).json({
    error: err.message || 'Error interno del servidor'
  });
});

// ===== EXPORTAR LA APP =====
// Exportamos "app" para que server.js pueda usarla y arrancarla
module.exports = app;