// frontend/src/pages/admin/GestionPeliculas.jsx

import { useState, useEffect } from 'react';
import api from '../../services/api';

function GestionPeliculas() {
  const [peliculas, setPeliculas] = useState([]);
  const [generos, setGeneros] = useState([]);
  const [clasificaciones, setClasificaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({
    titulooriginal: '', titulodistribucion: '', idioma: '',
    subtituloesp: false, aniopro: '', urlreferencia: '',
    fechaestreno: '', resumen: '', duracion: '',
    pelicalificacion: '', idpais: '', codclasificacion: '', idgenero: ''
  });
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  useEffect(() => { cargarDatos(); }, []);

  async function cargarDatos() {
    setCargando(true);
    try {
      const [pRes, gRes, cRes] = await Promise.all([
        api.get('/admin/peliculas'),
        api.get('/generos'),
        api.get('/clasificaciones')
      ]);
      setPeliculas(pRes.data.peliculas);
      setGeneros(gRes.data.generos);
      setClasificaciones(cRes.data.clasificaciones);
    } catch (err) {
      console.error('Error cargando datos de películas:', err);
    } finally {
      setCargando(false);
    }
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  }

  function abrirFormNuevo() {
    setEditando(null);
    setForm({
      titulooriginal: '', titulodistribucion: '', idioma: '',
      subtituloesp: false, aniopro: '', urlreferencia: '',
      fechaestreno: '', resumen: '', duracion: '',
      pelicalificacion: '', idpais: '', codclasificacion: '', idgenero: ''
    });
    setMostrarForm(true);
    setError('');
    setExito('');
  }

  function abrirFormEditar(p) {
    setEditando(p.codpelicula);
    setForm({
      titulooriginal: p.titulooriginal || '',
      titulodistribucion: p.titulodistribucion || '',
      idioma: p.idioma || '',
      subtituloesp: p.subtituloesp || false,
      aniopro: p.aniopro || '',
      urlreferencia: p.urlreferencia || '',
      fechaestreno: p.fechaestreno?.split('T')[0] || '',
      resumen: p.resumen || '',
      duracion: p.duracion || '',
      pelicalificacion: p.pelicalificacion || '',
      idpais: p.idpais || '',
      codclasificacion: p.codclasificacion || '',
      idgenero: p.idgenero || ''
    });
    setMostrarForm(true);
    setError('');
    setExito('');
  }

  async function handleGuardar() {
    setError('');
    try {
      if (editando) {
        await api.put(`/admin/peliculas/${editando}`, form);
        setExito('Película actualizada correctamente');
      } else {
        await api.post('/admin/peliculas', form);
        setExito('Película creada correctamente');
      }
      setMostrarForm(false);
      cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar');
    }
  }

  async function handleEliminar(id, titulo) {
    if (!confirm(`¿Eliminar "${titulo}"? Esta acción no se puede deshacer.`)) return;
    try {
      await api.delete(`/admin/peliculas/${id}`);
      setExito('Película eliminada');
      cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo eliminar');
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-8">
      <div className="max-w-6xl mx-auto">

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">🎬 Gestión de Películas</h1>
          <button
            onClick={abrirFormNuevo}
            className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-sm font-semibold"
          >
            + Nueva película
          </button>
        </div>

        {exito && <div className="bg-green-900 border border-green-700 text-green-300 text-sm px-4 py-2 rounded-lg mb-4">{exito}</div>}
        {error && <div className="bg-red-900 border border-red-700 text-red-300 text-sm px-4 py-2 rounded-lg mb-4">{error}</div>}

        {/* FORMULARIO */}
        {mostrarForm && (
          <div className="bg-gray-800 rounded-xl p-6 mb-6 space-y-4">
            <h2 className="font-semibold">{editando ? 'Editar película' : 'Nueva película'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { name: 'titulooriginal', label: 'Título original', required: true },
                { name: 'titulodistribucion', label: 'Título distribución', required: true },
                { name: 'idioma', label: 'Idioma' },
                { name: 'aniopro', label: 'Año de producción', type: 'number' },
                { name: 'duracion', label: 'Duración (min)', type: 'number', required: true },
                { name: 'pelicalificacion', label: 'Calificación (0-10)', type: 'number' },
                { name: 'fechaestreno', label: 'Fecha de estreno', type: 'date' },
                { name: 'urlreferencia', label: 'URL de referencia' },
              ].map(field => (
                <div key={field.name}>
                  <label className="text-sm text-gray-400 block mb-1">
                    {field.label} {field.required && <span className="text-red-400">*</span>}
                  </label>
                  <input
                    name={field.name}
                    type={field.type || 'text'}
                    value={form[field.name]}
                    onChange={handleChange}
                    className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                  />
                </div>
              ))}

              <div>
                <label className="text-sm text-gray-400 block mb-1">Género</label>
                <select name="idgenero" value={form.idgenero} onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm">
                  <option value="">Seleccionar...</option>
                  {generos.map(g => <option key={g.codgenero} value={g.codgenero}>{g.genero}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Clasificación</label>
                <select name="codclasificacion" value={form.codclasificacion} onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm">
                  <option value="">Seleccionar...</option>
                  {clasificaciones.map(c => (
                    <option key={c.codclasificacion} value={c.codclasificacion}>
                      {c.tipoclasificacion}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-400 block mb-1">Resumen</label>
              <textarea
                name="resumen"
                value={form.resumen}
                onChange={handleChange}
                rows={3}
                className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="subtituloesp" checked={form.subtituloesp} onChange={handleChange} />
              Subtítulos en español
            </label>

            <div className="flex gap-3">
              <button onClick={handleGuardar}
                className="bg-red-600 hover:bg-red-700 px-6 py-2 rounded-lg text-sm font-semibold">
                {editando ? 'Guardar cambios' : 'Crear película'}
              </button>
              <button onClick={() => setMostrarForm(false)}
                className="bg-gray-700 hover:bg-gray-600 px-6 py-2 rounded-lg text-sm">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* TABLA DE PELÍCULAS */}
        {cargando ? (
          <p className="text-gray-400">Cargando...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700">
                  <th className="text-left py-3 px-2">Título</th>
                  <th className="text-left py-3 px-2 hidden sm:table-cell">Género</th>
                  <th className="text-left py-3 px-2 hidden sm:table-cell">Clasificación</th>
                  <th className="text-left py-3 px-2 hidden sm:table-cell">Duración</th>
                  <th className="text-right py-3 px-2">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {peliculas.map(p => (
                  <tr key={p.codpelicula} className="border-b border-gray-800 hover:bg-gray-800">
                    <td className="py-3 px-2">
                      <p className="font-medium">{p.titulodistribucion}</p>
                      <p className="text-gray-500 text-xs">{p.titulooriginal}</p>
                    </td>
                    <td className="py-3 px-2 hidden sm:table-cell text-gray-400">{p.genero}</td>
                    <td className="py-3 px-2 hidden sm:table-cell text-gray-400">{p.clasificacion}</td>
                    <td className="py-3 px-2 hidden sm:table-cell text-gray-400">{p.duracion} min</td>
                    <td className="py-3 px-2 text-right">
                      <button onClick={() => abrirFormEditar(p)}
                        className="text-blue-400 hover:text-blue-300 text-xs mr-3">
                        Editar
                      </button>
                      <button onClick={() => handleEliminar(p.codpelicula, p.titulodistribucion)}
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

export default GestionPeliculas;