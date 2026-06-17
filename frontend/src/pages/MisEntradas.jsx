// frontend/src/pages/MisEntradas.jsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

function MisEntradas() {
  const [entradas, setEntradas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function cargar() {
      try {
        const res = await api.get('/entradas/mis-entradas');
        setEntradas(res.data.entradas);
      } catch {
        setError('No se pudieron cargar tus entradas.');
      } finally {
        setCargando(false);
      }
    }
    cargar();
  }, []);

  if (cargando) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">Cargando tus entradas...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-10">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">🎟️ Mis Entradas</h1>

        {error && <p className="text-red-400 mb-4">{error}</p>}

        {entradas.length === 0 && !error && (
          <div className="text-center py-16 text-gray-500">
            <p className="text-4xl mb-4">🎭</p>
            <p>No has comprado entradas todavía.</p>
            <Link to="/" className="text-red-400 hover:underline mt-2 block">
              Ver cartelera
            </Link>
          </div>
        )}

        <div className="space-y-4">
          {entradas.map((entrada, idx) => (
            <div key={idx}
              className="bg-gray-800 rounded-xl p-5 flex flex-col sm:flex-row justify-between gap-4">

              <div>
                <h3 className="font-bold text-lg">{entrada.pelicula}</h3>
                <p className="text-gray-400 text-sm">
                  {entrada.sucursal} — {entrada.sala}
                </p>
                <p className="text-gray-400 text-sm">
                  📅 {new Date(entrada.fechafuncion).toLocaleDateString('es-BO')} | ⏰ {entrada.horainicio?.slice(0, 5)}
                </p>
                <p className="text-gray-400 text-sm">💺 Asientos: {entrada.asientos}</p>
                {entrada.descuento && (
                  <p className="text-green-400 text-xs mt-1">
                    Descuento: {entrada.descuento} (-{entrada.porcentaje}%)
                  </p>
                )}
              </div>

              <div className="text-right flex flex-col justify-between items-end">
                <div>
                  <p className="text-gray-500 text-xs">
                    {entrada.ventainternet ? '🌐 Online' : '🏢 Presencial'}
                  </p>
                  <p className="text-2xl font-bold text-red-400">
                    Bs. {parseFloat(entrada.preciofinal).toFixed(2)}
                  </p>
                </div>
                <Link
                  to={`/entrada/${entrada.codentradaPrincipal}`}
                  className="bg-gray-700 hover:bg-gray-600 text-sm px-4 py-1 rounded-lg transition"
                >
                  Ver detalle
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default MisEntradas;