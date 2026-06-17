// frontend/src/pages/Home.jsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

function Home() {
  const [peliculas, setPeliculas] = useState([]);
  const [generos, setGeneros] = useState([]);
  const [clasificaciones, setClasificaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Filtros
  const [filtroGenero, setFiltroGenero] = useState('');
  const [filtroClasificacion, setFiltroClasificacion] = useState('');

  // ===== CARGAR CATÁLOGOS AL MONTAR =====
  useEffect(() => {
    async function cargarCatalogos() {
      try {
        const [gRes, cRes] = await Promise.all([
          api.get('/generos'),
          api.get('/clasificaciones')
        ]);
        setGeneros(gRes.data.generos);
        setClasificaciones(cRes.data.clasificaciones);
      } catch (err) {
        console.error('Error cargando catálogos', err);
      }
    }
    cargarCatalogos();
  }, []);

  // ===== CARGAR PELÍCULAS (con filtros) =====
  useEffect(() => {
    async function cargarPeliculas() {
      setCargando(true);
      setError('');
      try {
        const params = {};
        if (filtroGenero) params.genero = filtroGenero;
        if (filtroClasificacion) params.clasificacion = filtroClasificacion;

        const res = await api.get('/peliculas', { params });
        setPeliculas(res.data.peliculas);
      } catch (err) {
        console.error('Error al cargar cartelera:', err);
        setError('No se pudo cargar la cartelera. Intenta de nuevo.');
      } finally {
        setCargando(false);
      }
    }
    cargarPeliculas();
  }, [filtroGenero, filtroClasificacion]);

  return (
    <div className="min-h-screen bg-gray-950">

      {/* ===== HERO ===== */}
      <div className="bg-gradient-to-b from-gray-900 to-gray-950 py-14 px-4 text-center">
        <h1 className="text-5xl font-bold text-white mb-2">🎬 Cartelera</h1>
        <p className="text-gray-400 text-lg">Elige tu película y vive la experiencia</p>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-12">

        {/* ===== FILTROS ===== */}
        <div className="flex flex-wrap gap-4 mb-8">
          <select
            value={filtroGenero}
            onChange={e => setFiltroGenero(e.target.value)}
            className="bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2 text-sm"
          >
            <option value="">Todos los géneros</option>
            {generos.map(g => (
              <option key={g.codgenero} value={g.codgenero}>{g.genero}</option>
            ))}
          </select>

          <select
            value={filtroClasificacion}
            onChange={e => setFiltroClasificacion(e.target.value)}
            className="bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2 text-sm"
          >
            <option value="">Todas las clasificaciones</option>
            {clasificaciones.map(c => (
              <option key={c.codclasificacion} value={c.codclasificacion}>
                {c.tipoclasificacion}
              </option>
            ))}
          </select>

          {(filtroGenero || filtroClasificacion) && (
            <button
              onClick={() => { setFiltroGenero(''); setFiltroClasificacion(''); }}
              className="text-red-400 text-sm hover:underline"
            >
              Limpiar filtros
            </button>
          )}
        </div>

        {/* ===== ESTADO: CARGANDO ===== */}
        {cargando && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-gray-800 rounded-xl h-80 animate-pulse" />
            ))}
          </div>
        )}

        {/* ===== ESTADO: ERROR ===== */}
        {error && !cargando && (
          <div className="text-center text-red-400 py-10">{error}</div>
        )}

        {/* ===== ESTADO: SIN RESULTADOS ===== */}
        {!cargando && !error && peliculas.length === 0 && (
          <div className="text-center text-gray-500 py-16">
            <p className="text-4xl mb-4">🎭</p>
            <p className="text-lg">No hay películas en cartelera con esos filtros.</p>
          </div>
        )}

        {/* ===== GRID DE PELÍCULAS ===== */}
        {!cargando && !error && peliculas.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {peliculas.map(pelicula => (
              <TarjetaPelicula key={pelicula.codpelicula} pelicula={pelicula} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ===== COMPONENTE TARJETA DE PELÍCULA =====
function TarjetaPelicula({ pelicula }) {
  const clasificacionColor = {
    'ATP': 'bg-green-600',
    'Ch14': 'bg-yellow-600',
    'Ch18': 'bg-red-600',
    'Con Acompañante': 'bg-orange-600',
  };

  const colorBadge = clasificacionColor[pelicula.clasificacion?.trim()] || 'bg-gray-600';

  return (
    <div className="bg-gray-800 rounded-xl overflow-hidden shadow-lg hover:scale-105 transition-transform duration-300 flex flex-col">

      {/* POSTER (imagen de placeholder con gradiente) */}
      <div className="relative h-56 bg-gradient-to-br from-red-900 to-gray-900 flex items-center justify-center">
        <span className="text-6xl">🎬</span>

        {/* Badge de clasificación */}
        {pelicula.clasificacion && (
          <span className={`absolute top-2 right-2 text-white text-xs font-bold px-2 py-1 rounded-full ${colorBadge}`}>
            {pelicula.clasificacion.trim()}
          </span>
        )}

        {/* Badge de calificación */}
        {pelicula.pelicalificacion && (
          <span className="absolute top-2 left-2 bg-black bg-opacity-60 text-yellow-400 text-xs font-bold px-2 py-1 rounded-full">
            ⭐ {pelicula.pelicalificacion}/10
          </span>
        )}
      </div>

      {/* INFO */}
      <div className="p-4 flex flex-col flex-1">
        <h3 className="text-white font-bold text-base leading-tight mb-1">
          {pelicula.titulodistribucion}
        </h3>

        {pelicula.titulooriginal !== pelicula.titulodistribucion && (
          <p className="text-gray-500 text-xs mb-2 italic">{pelicula.titulooriginal}</p>
        )}

        <div className="flex flex-wrap gap-1 mb-3">
          {pelicula.genero && (
            <span className="bg-gray-700 text-gray-300 text-xs px-2 py-0.5 rounded-full">
              {pelicula.genero}
            </span>
          )}
          {pelicula.duracion && (
            <span className="bg-gray-700 text-gray-300 text-xs px-2 py-0.5 rounded-full">
              ⏱ {pelicula.duracion} min
            </span>
          )}
        </div>

        {/* Botón */}
        <div className="mt-auto">
          <Link
            to={`/pelicula/${pelicula.codpelicula}`}
            className="block w-full text-center bg-red-600 hover:bg-red-700 text-white text-sm font-semibold py-2 rounded-lg transition"
          >
            Ver funciones
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Home;