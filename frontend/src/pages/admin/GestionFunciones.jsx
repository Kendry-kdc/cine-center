// frontend/src/pages/admin/GestionFunciones.jsx
//
// CRUD de funciones (proyecciones). El admin elige película, sala,
// fecha y hora de inicio. La hora de fin la calcula automáticamente
// el trigger de la base de datos (duración + 30 min de limpieza).

import { useState, useEffect } from 'react';
import api from '../../services/api';

function GestionFunciones() {
  const [funciones, setFunciones] = useState([]);
  const [peliculas, setPeliculas] = useState([]);
  const [salas, setSalas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const [form, setForm] = useState({
    codpelicula: '',
    codsala: '',
    fecha: '',
    horainicio: ''
  });

  useEffect(() => { cargarDatos(); }, []);

  async function cargarDatos() {
    setCargando(true);
    try {
      const [fRes, pRes, sRes] = await Promise.all([
        api.get('/admin/funciones'),
        api.get('/admin/peliculas'),
        // No hay endpoint de "todas las salas" admin todavía,
        // usamos las sucursales + un truco: pedimos funciones
        // pasadas no sirve, así que pedimos directamente
        // un pequeño catálogo de salas (lo agregamos abajo).
        api.get('/admin/salas')
      ]);
      setFunciones(fRes.data.funciones);
      setPeliculas(pRes.data.peliculas);
      setSalas(sRes.data.salas);
    } catch (err) {
      console.error('Error cargando datos de funciones:', err);
    } finally {
      setCargando(false);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  function abrirFormNuevo() {
    setForm({ codpelicula: '', codsala: '', fecha: '', horainicio: '' });
    setMostrarForm(true);
    setError('');
    setExito('');
  }

  async function handleCrear() {
    setError('');
    setExito('');

    if (!form.codpelicula || !form.codsala || !form.fecha || !form.horainicio) {
      setError('Todos los campos son obligatorios');
      return;
    }

    try {
      const res = await api.post('/admin/funciones', form);
      setExito(`Función creada correctamente. Hora de fin calculada: ${res.data.horafin}`);
      setMostrarForm(false);
      cargarDatos();
    } catch (err) {
      // Aquí pueden aparecer los mensajes de los triggers de PostgreSQL
      // (choque de horarios, fuera de horario comercial, etc.)
      setError(err.response?.data?.error || 'Error al crear la función');
    }
  }

  async function handleEliminar(id, pelicula) {
    if (!confirm(`¿Eliminar la función de "${pelicula}"?`)) return;
    try {
      await api.delete(`/admin/funciones/${id}`);
      setExito('Función eliminada');
      cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo eliminar');
    }
  }

  // Fecha mínima seleccionable: hoy
  const hoy = new Date().toISOString().split('T')[0];

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-8">
      <div className="max-w-6xl mx-auto">

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">📅 Gestión de Funciones</h1>
          <button
            onClick={abrirFormNuevo}
            className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-sm font-semibold"
          >
            + Nueva función
          </button>
        </div>

        {exito && <div className="bg-green-900 border border-green-700 text-green-300 text-sm px-4 py-2 rounded-lg mb-4">{exito}</div>}
        {error && <div className="bg-red-900 border border-red-700 text-red-300 text-sm px-4 py-2 rounded-lg mb-4">{error}</div>}

        {/* FORMULARIO */}
        {mostrarForm && (
          <div className="bg-gray-800 rounded-xl p-6 mb-6 space-y-4">
            <h2 className="font-semibold">Nueva función</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-400 block mb-1">Película *</label>
                <select
                  name="codpelicula"
                  value={form.codpelicula}
                  onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {peliculas.map(p => (
                    <option key={p.codpelicula} value={p.codpelicula}>
                      {p.titulodistribucion} ({p.duracion} min)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Sala *</label>
                <select
                  name="codsala"
                  value={form.codsala}
                  onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {salas.map(s => (
                    <option key={s.codsala} value={s.codsala}>
                      {s.nombresala} — {s.nombresucursal} ({s.nrobutacas} butacas)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Fecha *</label>
                <input
                  type="date"
                  name="fecha"
                  value={form.fecha}
                  onChange={handleChange}
                  min={hoy}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">
                  Hora de inicio * <span className="text-gray-500">(08:00 - 23:00)</span>
                </label>
                <input
                  type="time"
                  name="horainicio"
                  value={form.horainicio}
                  onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                />
              </div>
            </div>

            <p className="text-xs text-gray-500">
              ℹ️ La hora de fin se calcula automáticamente (duración de la película + 30 min de limpieza).
              No se permiten funciones que choquen de horario en la misma sala.
            </p>

            <div className="flex gap-3">
              <button onClick={handleCrear}
                className="bg-red-600 hover:bg-red-700 px-6 py-2 rounded-lg text-sm font-semibold">
                Crear función
              </button>
              <button onClick={() => setMostrarForm(false)}
                className="bg-gray-700 hover:bg-gray-600 px-6 py-2 rounded-lg text-sm">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* TABLA */}
        {cargando ? (
          <p className="text-gray-400">Cargando funciones...</p>
        ) : funciones.length === 0 ? (
          <p className="text-gray-500">No hay funciones registradas todavía.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700">
                  <th className="text-left py-3 px-2">Película</th>
                  <th className="text-left py-3 px-2 hidden sm:table-cell">Sala</th>
                  <th className="text-left py-3 px-2">Fecha</th>
                  <th className="text-left py-3 px-2">Horario</th>
                  <th className="text-left py-3 px-2 hidden sm:table-cell">Vendidos</th>
                  <th className="text-right py-3 px-2">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {funciones.map(f => (
                  <tr key={f.codfuncion} className="border-b border-gray-800 hover:bg-gray-800">
                    <td className="py-3 px-2 font-medium">{f.pelicula}</td>
                    <td className="py-3 px-2 hidden sm:table-cell text-gray-400">
                      {f.sala} — {f.sucursal}
                    </td>
                    <td className="py-3 px-2 text-gray-400">
                      {new Date(f.fecha).toLocaleDateString('es-BO')}
                    </td>
                    <td className="py-3 px-2 text-gray-400">
                      {f.horainicio?.slice(0, 5)} - {f.horafin?.slice(0, 5)}
                    </td>
                    <td className="py-3 px-2 hidden sm:table-cell text-gray-400">
                      {parseInt(f.vendidos)}/{f.nrobutacas}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <button onClick={() => handleEliminar(f.codfuncion, f.pelicula)}
                        className="text-red-400 hover:text-red-300 text-xs">
                        Eliminar
                      </button>
                    </td>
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

export default GestionFunciones;