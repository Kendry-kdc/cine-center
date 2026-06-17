// frontend/src/components/Navbar.jsx
//
// Barra de navegación superior. Muestra distintos enlaces según:
// - Si hay alguien logueado o no
// - Qué rol tiene (CLIENTE, CAJERO, ADMIN)

import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const { usuario, logout, isAuthenticated, isCliente, isCajero, isAdmin } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="bg-gray-900 text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ===== LOGO / MARCA ===== */}
          <Link to="/" className="flex items-center gap-2 text-xl font-bold text-red-500">
            🎬 <span>Cine Center</span>
          </Link>

          {/* ===== ENLACES PRINCIPALES (siempre visibles) ===== */}
          <div className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link to="/" className="hover:text-red-400 transition">Cartelera</Link>

            {/* ===== ENLACES SOLO PARA CLIENTE ===== */}
            {isCliente && (
              <Link to="/cliente/entradas" className="hover:text-red-400 transition">
                Mis Entradas
              </Link>
            )}

            {/* ===== ENLACES SOLO PARA CAJERO ===== */}
            {isCajero && (
              <Link to="/cajero/venta" className="hover:text-red-400 transition">
                Venta Presencial
              </Link>
            )}

            {/* ===== ENLACES SOLO PARA ADMIN ===== */}
            {isAdmin && (
  <>
    <Link to="/admin/dashboard" className="hover:text-red-400 transition">
      Dashboard
    </Link>
    <Link to="/admin/peliculas" className="hover:text-red-400 transition">
      Películas
    </Link>
    <Link to="/admin/funciones" className="hover:text-red-400 transition">
      Funciones
    </Link>
    <Link to="/admin/usuarios" className="hover:text-red-400 transition">
      Usuarios
    </Link>
  </>
)}
          </div>

          {/* ===== SECCIÓN DERECHA: SESIÓN ===== */}
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-gray-300 hidden sm:inline">
                  Hola, <span className="font-semibold text-white">{usuario.nombre}</span>
                  {' '}
                  <span className="text-xs uppercase bg-red-600 px-2 py-0.5 rounded-full">
                    {usuario.tipousuario}
                  </span>
                </span>
                <button
                  onClick={handleLogout}
                  className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-md text-sm font-semibold transition"
                >
                  Cerrar sesión
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-md text-sm font-semibold hover:bg-gray-800 transition"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/registro"
                  className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-md text-sm font-semibold transition"
                >
                  Registrarse
                </Link>
              </>
            )}
          </div>

        </div>
      </div>
    </nav>
  );
}

export default Navbar;