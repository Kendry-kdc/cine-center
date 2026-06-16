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

function App() {
  return (
    <AuthProvider>
      <Navbar />
      <Routes>

        {/* ===== RUTAS PÚBLICAS ===== */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/pelicula/:id" element={<DetallePelicula />} />
        <Route path="/funcion/:id" element={<SeleccionAsientos />} />

        {/* ===== RUTAS CLIENTE ===== */}
        <Route element={<ProtectedRoute rolesPermitidos={['CLIENTE']} />}>
          <Route path="/cliente/entradas" element={<MisEntradas />} />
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