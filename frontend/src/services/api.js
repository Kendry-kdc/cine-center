// frontend/src/services/api.js
//
// Este archivo crea una instancia de axios pre-configurada
// para hablar con nuestro backend. Cualquier componente que
// necesite hacer una petición HTTP debe importar "api" desde aquí,
// en vez de usar axios directamente.
//
// Ventajas de centralizarlo:
// 1. La URL base se define una sola vez.
// 2. El token JWT se adjunta automáticamente a CADA petición.
// 3. Si el token expira (401), podemos manejarlo en un solo lugar.

import axios from 'axios';

// Creamos la instancia con la URL base desde las variables de entorno
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL, // ej: http://localhost:3000/api/v1
});

// ===== INTERCEPTOR DE REQUEST =====
// Se ejecuta ANTES de que cada petición salga hacia el backend.
// Aquí adjuntamos el token guardado (si existe) al header Authorization.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// ===== INTERCEPTOR DE RESPONSE =====
// Se ejecuta cuando llega la respuesta del backend.
// Si el backend responde 401 (token inválido/expirado),
// limpiamos la sesión local. La redirección a /login
// la maneja AuthContext (Parte 3), para evitar dependencias circulares aquí.
api.interceptors.response.use(
  (response) => response, // si todo OK, no hacemos nada extra
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
    }
    // Re-lanzamos el error para que el componente que hizo
    // la petición pueda mostrar su propio mensaje (try/catch)
    return Promise.reject(error);
  }
);

export default api;