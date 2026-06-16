// frontend/src/pages/Login.jsx
//
// Página de inicio de sesión.
// Usa useAuth().login(ci, contrasenia) del AuthContext.

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  // Estado del formulario
  const [ci, setCi] = useState('');
  const [contrasenia, setContrasenia] = useState('');

  // Estado de UI: mensaje de error y "cargando"
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault(); // evita que el formulario recargue la página
    setError('');
    setCargando(true);

    try {
      const usuario = await login(ci, contrasenia);

      // Redirigimos según el rol del usuario que acaba de loguearse
      if (usuario.tipousuario === 'ADMIN') {
        navigate('/admin/dashboard');
      } else if (usuario.tipousuario === 'CAJERO') {
        navigate('/cajero/venta');
      } else {
        navigate('/');
      }

    } catch (err) {
      // err.response viene de axios cuando el backend respondió con error
      const mensaje = err.response?.data?.error || 'Error al iniciar sesión. Intenta de nuevo.';
      setError(mensaje);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-100 px-4">
      <div className="bg-white rounded-xl shadow-md w-full max-w-md p-8">

        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">🎬 Cine Center</h1>
          <p className="text-gray-500 mt-1">Inicia sesión en tu cuenta</p>
        </div>

        {/* Mensaje de error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-2 mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label htmlFor="ci" className="block text-sm font-medium text-gray-700 mb-1">
              Cédula de identidad
            </label>
            <input
              id="ci"
              type="number"
              value={ci}
              onChange={(e) => setCi(e.target.value)}
              required
              placeholder="Ej: 12345678"
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label htmlFor="contrasenia" className="block text-sm font-medium text-gray-700 mb-1">
              Contraseña
            </label>
            <input
              id="contrasenia"
              type="password"
              value={contrasenia}
              onChange={(e) => setContrasenia(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white font-semibold py-2 rounded-md transition"
          >
            {cargando ? 'Ingresando...' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="text-red-600 font-semibold hover:underline">
            Regístrate aquí
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;