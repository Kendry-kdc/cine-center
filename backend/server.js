// backend/server.js
// Este es el PUNTO DE ENTRADA del backend.
// Aquí es donde realmente "encendemos" el servidor.

require('dotenv').config();

const app = require('./src/app');
const { testConnection } = require('./src/database/connection');

const PORT = process.env.PORT || 3000;

// ===== FUNCIÓN DE ARRANQUE =====
// La hacemos async porque queremos probar la conexión a la BD
// ANTES de empezar a escuchar peticiones.
async function startServer() {

  console.log('🔌 Probando conexión a PostgreSQL...');
  const dbOk = await testConnection();

  if (!dbOk) {
    console.error('⚠️  El servidor arrancará igual, pero las consultas a la BD fallarán.');
    console.error('⚠️  Revisa tu DATABASE_URL en el archivo .env');
  }

  app.listen(PORT, () => {
    console.log('========================================');
    console.log(`🎬 Cine Center API`);
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`🩺 Health check: http://localhost:${PORT}/api/v1/health`);
    console.log(`🗄️  DB check:     http://localhost:${PORT}/api/v1/db-check`);
    console.log('========================================');
  });
}

startServer();