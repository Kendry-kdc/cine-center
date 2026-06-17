// frontend/src/pages/admin/Bitacora.jsx

import { useState, useEffect } from 'react';
import api from '../../services/api';

function Bitacora() {
  const [tab, setTab] = useState('ventas');
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;

    const cargarDatos = async () => {
      setCargando(true);
      const endpoint = tab === 'ventas'
        ? '/admin/bitacora/ventas'
        : '/admin/bitacora/precios';

      try {
        const res = await api.get(endpoint);
        if (activo) setRegistros(res.data.registros);
      } catch {
        if (activo) setRegistros([]);
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarDatos();

    return () => { activo = false; };
  }, [tab]);

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">📋 Bitácoras de Auditoría</h1>

        {/* Tabs */}
        <div className="flex gap-2">
          <button
            onClick={() => setTab('ventas')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition
              ${tab === 'ventas' ? 'bg-red-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
          >
            Bitácora de Ventas
          </button>
          <button
            onClick={() => setTab('precios')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition
              ${tab === 'precios' ? 'bg-red-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
          >
            Bitácora de Precios
          </button>
        </div>

        {cargando ? (
          <p className="text-gray-400">Cargando registros...</p>
        ) : registros.length === 0 ? (
          <p className="text-gray-500">No hay registros en esta bitácora.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700">
                  {tab === 'ventas' ? (
                    <>
                      <th className="text-left py-3 px-2">ID</th>
                      <th className="text-left py-3 px-2">Operación</th>
                      <th className="text-left py-3 px-2">Fecha</th>
                      <th className="text-left py-3 px-2">Usuario BD</th>
                      <th className="text-left py-3 px-2">Entrada</th>
                      <th className="text-left py-3 px-2">Cliente CI</th>
                      <th className="text-right py-3 px-2">Precio Final</th>
                    </>
                  ) : (
                    <>
                      <th className="text-left py-3 px-2">ID</th>
                      <th className="text-left py-3 px-2">Operación</th>
                      <th className="text-left py-3 px-2">Fecha</th>
                      <th className="text-left py-3 px-2">Usuario BD</th>
                      <th className="text-left py-3 px-2">Entrada</th>
                      <th className="text-right py-3 px-2">Precio Anterior</th>
                      <th className="text-right py-3 px-2">Precio Nuevo</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {registros.map(r => (
                  <tr key={r.id_bita} className="border-b border-gray-800 hover:bg-gray-800">
                    {tab === 'ventas' ? (
                      <>
                        <td className="py-2 px-2 text-gray-500">{r.id_bita}</td>
                        <td className="py-2 px-2">
                          <span className="bg-green-900 text-green-300 text-xs px-2 py-0.5 rounded-full">
                            {r.operacion}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-gray-400">
                          {new Date(r.fecha).toLocaleString('es-BO')}
                        </td>
                        <td className="py-2 px-2 text-gray-400">{r.usuario_bd}</td>
                        <td className="py-2 px-2">#{r.codentrada_nuevo}</td>
                        <td className="py-2 px-2 text-gray-400">{r.cicliente_nuevo}</td>
                        <td className="py-2 px-2 text-right text-red-400">
                          Bs. {parseFloat(r.preciofinal_nuevo || 0).toFixed(2)}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-2 px-2 text-gray-500">{r.id_bita}</td>
                        <td className="py-2 px-2">
                          <span className="bg-yellow-900 text-yellow-300 text-xs px-2 py-0.5 rounded-full">
                            {r.operacion}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-gray-400">
                          {new Date(r.fecha).toLocaleString('es-BO')}
                        </td>
                        <td className="py-2 px-2 text-gray-400">{r.usuario_bd}</td>
                        <td className="py-2 px-2">#{r.codentrada}</td>
                        <td className="py-2 px-2 text-right text-gray-400">
                          Bs. {parseFloat(r.preciofinal_anterior || 0).toFixed(2)}
                        </td>
                        <td className="py-2 px-2 text-right text-green-400">
                          Bs. {parseFloat(r.preciofinal_nuevo || 0).toFixed(2)}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Bitacora;