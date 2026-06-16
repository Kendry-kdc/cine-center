// frontend/src/context/AuthContext.jsx
//
// Context API de React: nos permite compartir el "estado de sesión"
// (usuario logueado, token, funciones login/logout) entre TODOS
// los componentes de la app, sin tener que pasarlos manualmente
// de padre a hijo en cada nivel ("prop drilling").

import { createContext, useState, useContext, useEffect } from 'react';
import api from '../services/api';

// 1. Creamos el contexto (inicialmente vacío, se llena con el Provider)
const AuthContext = createContext(null);

// 2. Componente "Provider": envuelve la app y provee los valores
export function AuthProvider({ children }) {

  // Estado del usuario actual. null = no hay sesión.
  const [usuario, setUsuario] = useState(null);

  // loading: true mientras verificamos si hay una sesión guardada
  // (evita parpadeos: mostrar "Login" un instante y luego "Hola Juan")
  const [loading, setLoading] = useState(true);

  // ===== AL CARGAR LA APP: revisar si hay sesión guardada =====
  useEffect(() => {
    const tokenGuardado = localStorage.getItem('token');
    const usuarioGuardado = localStorage.getItem('usuario');

    if (tokenGuardado && usuarioGuardado) {
      try {
        setUsuario(JSON.parse(usuarioGuardado));
      } catch {
        // Si el JSON guardado está corrupto, limpiamos todo
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');
      }
    }

    setLoading(false);
  }, []);

  // ===== FUNCIÓN: LOGIN =====
  // Llama al backend, guarda el token + usuario en localStorage y en el estado.
  async function login(ci, contrasenia) {
    const response = await api.post('/auth/login', { ci, contrasenia });
    const { token, usuario: usuarioData } = response.data;

    localStorage.setItem('token', token);
    localStorage.setItem('usuario', JSON.stringify(usuarioData));
    setUsuario(usuarioData);

    return usuarioData;
  }

  // ===== FUNCIÓN: REGISTRO =====
  async function registro(datos) {
    const response = await api.post('/auth/registro', datos);
    const { token, usuario: usuarioData } = response.data;

    localStorage.setItem('token', token);
    localStorage.setItem('usuario', JSON.stringify(usuarioData));
    setUsuario(usuarioData);

    return usuarioData;
  }

  // ===== FUNCIÓN: LOGOUT =====
  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setUsuario(null);
  }

  // Valores y funciones que estarán disponibles para TODA la app
  const value = {
    usuario,           // null si no hay sesión, o { ci, nombre, tipousuario, ... }
    loading,
    login,
    registro,
    logout,
    isAuthenticated: !!usuario,           // true/false
    isCliente: usuario?.tipousuario === 'CLIENTE',
    isCajero: usuario?.tipousuario === 'CAJERO',
    isAdmin: usuario?.tipousuario === 'ADMIN',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// 3. Hook personalizado para usar el contexto fácilmente:
//    const { usuario, login, logout } = useAuth();
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un <AuthProvider>');
  }
  return context;
}