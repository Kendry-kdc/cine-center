// frontend/src/components/ProtectedRoute.jsx
//
// Componente "guardia" para rutas privadas.
// Uso en App.jsx:
//
//   <Route element={<ProtectedRoute />}>
//     <Route path="/cliente/entradas" element={<MisEntradas />} />
//   </Route>
//
//   <Route element={<ProtectedRoute rolesPermitidos={['ADMIN']} />}>
//     <Route path="/admin/dashboard" element={<Dashboard />} />
//   </Route>

import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ rolesPermitidos }) {
  const { usuario, loading, isAuthenticated } = useAuth();

  // Mientras AuthContext revisa localStorage, no decidimos nada todavía.
  // Evita redirigir a /login por error durante el primer render.
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-gray-500">Cargando...</p>
      </div>
    );
  }

  // No hay sesión -> redirige a login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Hay sesión, pero el rol no está en la lista permitida -> 403 visual
  if (rolesPermitidos && !rolesPermitidos.includes(usuario.tipousuario)) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-2">
        <h1 className="text-2xl font-bold text-red-600">Acceso denegado</h1>
        <p className="text-gray-500">No tienes permisos para ver esta página.</p>
      </div>
    );
  }

  // Todo OK: renderiza la ruta hija (Outlet = el <Route> anidado)
  return <Outlet />;
}

export default ProtectedRoute;