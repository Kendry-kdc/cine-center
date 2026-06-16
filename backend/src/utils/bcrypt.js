// backend/src/utils/bcrypt.js
//
// bcrypt es un algoritmo diseñado específicamente para contraseñas.
// Nunca guardamos la contraseña real en la base de datos, sino un
// "hash": una transformación de un solo sentido (no se puede revertir).
//
// Ejemplo:
//   contraseña real:  "cli123"
//   hash guardado:    "$2b$12$KIXQ7z8N9q...." (60 caracteres, distinto cada vez)
//
// Al hacer login, NO desencriptamos el hash. En su lugar, hasheamos
// la contraseña que el usuario escribió y comparamos los dos hashes.

const bcrypt = require('bcryptjs');

// SALT_ROUNDS define cuántas veces se aplica el algoritmo de hashing.
// A mayor número, más seguro pero más lento. 12 es un estándar recomendado.
const SALT_ROUNDS = 12;

// ===== HASHEAR CONTRASEÑA =====
// La usamos al REGISTRAR un usuario nuevo.
async function hashearPassword(passwordPlano) {
  return bcrypt.hash(passwordPlano, SALT_ROUNDS);
}

// ===== COMPARAR CONTRASEÑA =====
// La usamos al hacer LOGIN.
// passwordPlano: lo que el usuario escribió en el formulario
// hashGuardado: lo que está guardado en la columna "contrasenia"
// Devuelve true/false
async function compararPassword(passwordPlano, hashGuardado) {
  return bcrypt.compare(passwordPlano, hashGuardado);
}

module.exports = {
  hashearPassword,
  compararPassword
};