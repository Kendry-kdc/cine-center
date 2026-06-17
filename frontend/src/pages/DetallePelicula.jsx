// frontend/src/pages/DetallePelicula.jsx

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';

function DetallePelicula() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [funciones, setFunciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function cargar() {
      try {
        const [detRes, funRes] = await Promise.all([
          api.get(`/peliculas/${id}`),
          api.get(`/peliculas/${id}/funciones`)
        ]);
        setData(detRes.data);
        setFunciones(funRes.data.funciones);
      } catch (err) {
        console.error('Error al cargar película:', err);
        setError('No se pudo cargar la película.');
      } finally {
        setCargando(false);
      }
    }
    cargar();
  }, [id]);

  if (cargando) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400 text-lg">Cargando película...</p>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-red-400">{error}</p>
    </div>
  );

  const { pelicula, directores, actores } = data;

  return (
    <div className="min-h-screen bg-gray-950 text-white">

      {/* ===== HERO DE LA PELÍCULA ===== */}
      <div className="bg-gradient-to-b from-red-950 to-gray-950 py-12 px-4">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row gap-8 items-start">

          {/* Poster placeholder */}
          <div className="w-full md:w-56 h-80 bg-gray-800 rounded-xl flex items-center justify-center text-7xl shrink-0">
            🎬
          </div>

          {/* Info principal */}
          <div className="flex-1">
            <h1 className="text-3xl font-bold mb-1">{pelicula.titulodistribucion}</h1>
            {pelicula.titulooriginal !== pelicula.titulodistribucion && (
              <p className="text-gray-400 italic mb-3">{pelicula.titulooriginal}</p>
            )}

            <div className="flex flex-wrap gap-2 mb-4">
              {pelicula.clasificacion && (
                <span className="bg-red-700 text-white text-sm font-bold px-3 py-1 rounded-full">
                  {pelicula.clasificacion}
                </span>
              )}
              {pelicula.genero && (
                <span className="bg-gray-700 text-sm px-3 py-1 rounded-full">{pelicula.genero}</span>
              )}
              {pelicula.duracion && (
                <span className="bg-gray-700 text-sm px-3 py-1 rounded-full">⏱ {pelicula.duracion} min</span>
              )}
              {pelicula.idioma && (
                <span className="bg-gray-700 text-sm px-3 py-1 rounded-full">🌐 {pelicula.idioma}</span>
              )}
              {pelicula.pelicalificacion && (
                <span className="bg-yellow-700 text-sm px-3 py-1 rounded-full">
                  ⭐ {pelicula.pelicalificacion}/10
                </span>
              )}
            </div>

            {pelicula.resumen && (
              <p className="text-gray-300 leading-relaxed mb-4">{pelicula.resumen}</p>
            )}

            <div className="text-sm text-gray-400 space-y-1">
              {pelicula.pais && <p>🌍 País: {pelicula.pais}</p>}
              {pelicula.aniopro && <p>📅 Año: {pelicula.aniopro}</p>}
              {pelicula.subtituloesp && <p>💬 Subtítulos en español</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-10 space-y-10">

        {/* ===== ELENCO ===== */}
        {(directores.length > 0 || actores.length > 0) && (
          <section>
            <h2 className="text-xl font-bold mb-4 border-b border-gray-700 pb-2">Equipo</h2>
            {directores.length > 0 && (
              <div className="mb-4">
                <h3 className="text-gray-400 text-sm uppercase mb-2">Dirección</h3>
                <div className="flex flex-wrap gap-3">
                  {directores.map(d => (
                    <span key={d.codparticipacion}
                      className="bg-gray-800 px-3 py-1 rounded-full text-sm">
                      🎥 {d.nombre} {d.apellido}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {actores.length > 0 && (
              <div>
                <h3 className="text-gray-400 text-sm uppercase mb-2">Reparto</h3>
                <div className="flex flex-wrap gap-3">
                  {actores.map(a => (
                    <span key={a.codparticipacion}
                      className="bg-gray-800 px-3 py-1 rounded-full text-sm">
                      🎭 {a.nombre} {a.apellido}
                      {a.nombrepersonaje && (
                        <span className="text-gray-500"> ({a.nombrepersonaje})</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ===== FUNCIONES ===== */}
        <section>
          <h2 className="text-xl font-bold mb-4 border-b border-gray-700 pb-2">
            Funciones disponibles
          </h2>
          {funciones.length === 0 ? (
            <p className="text-gray-500">No hay funciones programadas para esta película.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {funciones.map(f => (
                <div key={f.codfuncion}
                  className="bg-gray-800 rounded-xl p-4 flex flex-col gap-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold">{f.nombresucursal}</p>
                      <p className="text-gray-400 text-sm">{f.nombresala}</p>
                      <p className="text-gray-400 text-sm">{f.direccionsucursal}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-red-400 font-bold">
                        {new Date(f.fecha).toLocaleDateString('es-BO', {
                          weekday: 'short', day: 'numeric', month: 'short'
                        })}
                      </p>
                      <p className="text-white text-lg font-bold">
                        {f.horainicio?.slice(0, 5)}
                      </p>
                      <p className="text-gray-500 text-xs">hasta {f.horafin?.slice(0, 5)}</p>
                    </div>
                  </div>
                  <Link
                    to={`/funcion/${f.codfuncion}`}
                    className="block text-center bg-red-600 hover:bg-red-700 text-white text-sm font-semibold py-2 rounded-lg transition mt-2"
                  >
                    Seleccionar asientos
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default DetallePelicula;