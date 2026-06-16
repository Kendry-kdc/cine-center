// backend/src/database/connection.js
//
// Este archivo crea un "Pool" de conexiones a PostgreSQL.
// Un Pool es como un grupo de conexiones reutilizables:
// en vez de abrir y cerrar una conexión nueva en cada consulta
// (lo cual es lento), mantenemos varias conexiones abiertas
// y las reutilizamos. Esto es mucho más eficiente.

const { Pool } = require('pg');

// Creamos el pool usando la variable DATABASE_URL del archivo .env
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  // Neon (y la mayoría de bases en la nube) requieren SSL.
  // rejectUnauthorized: false permite conexiones SSL sin verificar
  // el certificado raíz manualmente (común en servicios cloud).
  ssl: {
    rejectUnauthorized: false
  },

  // Configuración del pool:
  max: 20,                     // máximo de conexiones simultáneas
  idleTimeoutMillis: 30000,     // cierra conexiones inactivas tras 30s
  connectionTimeoutMillis: 5000 // tiempo máximo para conseguir una conexión
});

// ===== EVENTOS DEL POOL =====

// Se dispara cuando una conexión nueva se establece con éxito
pool.on('connect', () => {
  console.log('🟢 Nueva conexión establecida con PostgreSQL');
});

// Se dispara si una conexión inactiva del pool tiene un error
// (ej: la base de datos se reinicia, se pierde la red, etc.)
pool.on('error', (err) => {
  console.error('🔴 Error inesperado en el pool de PostgreSQL:', err.message);
});

// ===== FUNCIÓN DE PRUEBA DE CONEXIÓN =====
// La usaremos al arrancar el servidor para confirmar que
// la base de datos responde antes de aceptar peticiones.
async function testConnection() {
  try {
    const result = await pool.query('SELECT NOW() AS hora_actual');
    console.log('✅ Conexión a PostgreSQL exitosa');
    console.log('🕒 Hora del servidor de BD:', result.rows[0].hora_actual);
    return true;
  } catch (error) {
    console.error('❌ No se pudo conectar a PostgreSQL:', error.message);
    return false;
  }
}

// ===== EXPORTAMOS =====
// pool: para hacer queries desde cualquier controller/model
// testConnection: para verificar la conexión al arrancar
module.exports = {
  pool,
  testConnection
};