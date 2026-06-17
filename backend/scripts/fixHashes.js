// backend/scripts/fixHashes.js
//
// Script de un solo uso: actualiza la contraseña 'PENDIENTE_HASH'
// de todos los usuarios CAJERO y CLIENTE recién insertados por SQL,
// generando el hash real de bcrypt para que el login funcione.
//
// Ejecutar con: node scripts/fixHashes.js
// (desde la carpeta backend/, con el servidor apagado o no, no importa)

require('dotenv').config();
const { pool } = require('../src/database/connection');
const { hashearPassword } = require('../src/utils/bcrypt');

async function fixHashes() {
  try {
    console.log('🔐 Generando hashes reales...');

    const hashCajero = await hashearPassword('cajero123');
    const hashCliente = await hashearPassword('cliente123');

    const resultCajeros = await pool.query(
      `UPDATE usuario SET contrasenia = $1
       WHERE tipousuario = 'CAJERO' AND contrasenia = 'PENDIENTE_HASH'
       RETURNING ci`,
      [hashCajero]
    );

    const resultClientes = await pool.query(
      `UPDATE usuario SET contrasenia = $1
       WHERE tipousuario = 'CLIENTE' AND contrasenia = 'PENDIENTE_HASH'
       RETURNING ci`,
      [hashCliente]
    );

    console.log(`✅ ${resultCajeros.rows.length} cajeros actualizados (contraseña: cajero123)`);
    console.log(`✅ ${resultClientes.rows.length} clientes actualizados (contraseña: cliente123)`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error actualizando hashes:', error.message);
    process.exit(1);
  }
}

fixHashes();