// frontend/src/pages/admin/Reportes.jsx

import { useState } from 'react';
import api from '../../services/api';

function Reportes() {
  const hoy = new Date().toISOString().split('T')[0];
  const [desde, setDesde] = useState('2025-01-01');
  const [hasta, setHasta] = useState(hoy);
  const [data, setData] = useState(null);
  const [cargando, setCargando] = useState(false);

  async function handleBuscar() {
    setCargando(true);
    try {
      const res = await api.get(`/admin/reportes/ventas?desde=${desde}&hasta=${hasta}`);
      setData(res.data);
    } catch (err) {
      console.error('Error generando reporte:', err);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">📈 Reportes de Ventas</h1>

        {/* Filtros */}
        <div className="flex flex-wrap gap-4 items-end bg-gray-800 rounded-xl p-5">
          <div>
            <label className="text-sm text-gray-400 block mb-1">Desde</label>
            <input type="date" value={desde} onChange={e => setDesde(e.target.value)}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-sm text-gray-400 block mb-1">Hasta</label>
            <input type="date" value={hasta} onChange={e => setHasta(e.target.value)}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm" />
          </div>
          <button onClick={handleBuscar}
            className="bg-red-600 hover:bg-red-700 px-6 py-2 rounded-lg text-sm font-semibold">
            Generar reporte
          </button>
        </div>

        {cargando && <p className="text-gray-400">Generando reporte...</p>}

        {data && !cargando && (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-gray-800 rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-red-400">{data.totalVentas}</p>
                <p className="text-gray-400 text-sm">Ventas totales</p>
              </div>
              <div className="bg-gray-800 rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-green-400">Bs. {data.totalIngresos}</p>
                <p className="text-gray-400 text-sm">Ingresos totales</p>
              </div>
              <div className="bg-gray-800 rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-blue-400">{data.ventasOnline}</p>
                <p className="text-gray-400 text-sm">Ventas online</p>
              </div>
              <div className="bg-gray-800 rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-yellow-400">{data.ventasPresencial}</p>
                <p className="text-gray-400 text-sm">Ventas presencial</p>
              </div>
            </div>

            {/* Tabla */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-400 border-b border-gray-700">
                    <th className="text-left py-3 px-2">#</th>
                    <th className="text-left py-3 px-2">Fecha</th>
                    <th className="text-left py-3 px-2">Película</th>
                    <th className="text-left py-3 px-2 hidden sm:table-cell">Cliente</th>
                    <th className="text-left py-3 px-2 hidden sm:table-cell">Canal</th>
                    <th className="text-right py-3 px-2">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.ventas.map(v => (
                    <tr key={v.codentrada} className="border-b border-gray-800 hover:bg-gray-800">
                      <td className="py-2 px-2 text-gray-500">#{v.codentrada}</td>
                      <td className="py-2 px-2 text-gray-400">
                        {new Date(v.fechacompra).toLocaleDateString('es-BO')}
                      </td>
                      <td className="py-2 px-2">{v.pelicula}</td>
                      <td className="py-2 px-2 hidden sm:table-cell text-gray-400">{v.cliente}</td>
                      <td className="py-2 px-2 hidden sm:table-cell">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${v.ventainternet ? 'bg-blue-900 text-blue-300' : 'bg-yellow-900 text-yellow-300'}`}>
                          {v.ventainternet ? 'Online' : 'Presencial'}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-right text-red-400 font-semibold">
                        Bs. {parseFloat(v.preciofinal).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Reportes;