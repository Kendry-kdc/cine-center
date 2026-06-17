// frontend/src/pages/admin/Dashboard.jsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

function Dashboard() {
  const [data, setData] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard')
      .then(res => setData(res.data))
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  if (cargando) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">Cargando dashboard...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-8">
      <div className="max-w-6xl mx-auto space-y-8">

        <h1 className="text-3xl font-bold">📊 Panel Administrador</h1>

        {/* ===== KPIs ===== */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-sm">Ventas hoy</p>
            <p className="text-4xl font-bold text-red-400 mt-1">
              {data?.ventasHoy.cantidad}
            </p>
          </div>
          <div className="bg-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-sm">Ingresos hoy (Bs.)</p>
            <p className="text-4xl font-bold text-green-400 mt-1">
              {data?.ventasHoy.ingresos}
            </p>
          </div>
          <div className="bg-gray-800 rounded-xl p-5">
            <p className="text-gray-400 text-sm">Ingresos del mes (Bs.)</p>
            <p className="text-4xl font-bold text-yellow-400 mt-1">
              {data?.ingresosMes}
            </p>
          </div>
        </div>

        {/* ===== ACCESOS RÁPIDOS ===== */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: '🎬 Películas', to: '/admin/peliculas' },
            { label: '📅 Funciones', to: '/admin/funciones' },
            { label: '👥 Usuarios',  to: '/admin/usuarios' },
            { label: '📈 Reportes',  to: '/admin/reportes' },
            { label: '📋 Bitácora Ventas', to: '/admin/bitacora/ventas' },
            { label: '💰 Bitácora Precios', to: '/admin/bitacora/precios' },
          ].map(item => (
            <Link
              key={item.to}
              to={item.to}
              className="bg-gray-800 hover:bg-gray-700 rounded-xl p-4 text-center text-sm font-semibold transition"
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* ===== FUNCIONES DE HOY ===== */}
        <div>
          <h2 className="text-xl font-bold mb-4">Funciones de hoy</h2>
          {data?.funcionesHoy.length === 0 ? (
            <p className="text-gray-500">No hay funciones programadas para hoy.</p>
          ) : (
            <div className="space-y-3">
              {data?.funcionesHoy.map(f => (
                <div key={f.codfuncion} className="bg-gray-800 rounded-xl p-4 flex justify-between items-center">
                  <div>
                    <p className="font-bold">{f.pelicula}</p>
                    <p className="text-gray-400 text-sm">{f.sala} — {f.horainicio?.slice(0, 5)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-400">{f.vendidos}/{f.nrobutacas} vendidos</p>
                    <div className="w-32 bg-gray-700 rounded-full h-2 mt-1">
                      <div
                        className="bg-red-500 h-2 rounded-full"
                        style={{ width: `${f.porcentaje}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{f.porcentaje}% ocupado</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ===== USUARIOS ===== */}
        <div>
          <h2 className="text-xl font-bold mb-4">Usuarios registrados</h2>
          <div className="flex gap-4">
            {data?.usuarios.map(u => (
              <div key={u.tipousuario} className="bg-gray-800 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold">{u.total}</p>
                <p className="text-gray-400 text-sm">{u.tipousuario}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;