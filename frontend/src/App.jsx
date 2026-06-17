// frontend/src/App.jsx

import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Páginas públicas
import Home from './pages/Home';
import Login from './pages/Login';
import Registro from './pages/Registro';
import DetallePelicula from './pages/DetallePelicula';
import SeleccionAsientos from './pages/SeleccionAsientos';

// Páginas cliente
import MisEntradas from './pages/MisEntradas';

// Páginas cajero
import VentaPresencial from './pages/cajero/VentaPresencial';

// Páginas admin
import Dashboard from './pages/admin/Dashboard';
import GestionPeliculas from './pages/admin/GestionPeliculas';
import Reportes from './pages/admin/Reportes';
import Bitacora from './pages/admin/Bitacora';
import GestionFunciones from './pages/admin/GestionFunciones';
import GestionUsuarios from './pages/admin/GestionUsuarios';

function App() {
  return (
    <AuthProvider>
      <Navbar />
      <Routes>

        {/* ===== PÚBLICAS ===== */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/pelicula/:id" element={<DetallePelicula />} />
        <Route path="/funcion/:id" element={<SeleccionAsientos />} />

        {/* ===== CLIENTE ===== */}
        <Route element={<ProtectedRoute rolesPermitidos={['CLIENTE']} />}>
          <Route path="/cliente/entradas" element={<MisEntradas />} />
        </Route>

        {/* ===== CAJERO ===== */}
        <Route element={<ProtectedRoute rolesPermitidos={['CAJERO']} />}>
          <Route path="/cajero/venta" element={<VentaPresencial />} />
        </Route>

        {/* ===== ADMIN ===== */}
        <Route element={<ProtectedRoute rolesPermitidos={['ADMIN']} />}>
          <Route path="/admin/dashboard"       element={<Dashboard />} />
          <Route path="/admin/peliculas"        element={<GestionPeliculas />} />
          <Route path="/admin/reportes"         element={<Reportes />} />
          <Route path="/admin/bitacora/ventas"  element={<Bitacora />} />
          <Route path="/admin/bitacora/precios" element={<Bitacora />} />
          <Route path="/admin/funciones" element={<GestionFunciones />} />
          <Route path="/admin/usuarios" element={<GestionUsuarios />} />
        </Route>

        {/* ===== 404 ===== */}
        <Route path="*" element={
          <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] gap-2 bg-gray-950 text-white">
            <h1 className="text-4xl font-bold">404</h1>
            <p className="text-gray-500">Página no encontrada</p>
          </div>
        } />

      </Routes>
    </AuthProvider>
  );
}

export default App;