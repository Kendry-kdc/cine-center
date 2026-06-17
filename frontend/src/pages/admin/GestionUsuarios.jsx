// frontend/src/pages/admin/GestionUsuarios.jsx
//
// Gestión de usuarios CAJERO y ADMIN.
// Los CLIENTE no se gestionan aquí (se registran ellos mismos
// desde la página pública de Registro).

import { useState, useEffect } from 'react';
import api from '../../services/api';

function GestionUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [cargando, setCargando] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const [form, setForm] = useState({
    ci: '',
    nombre: '',
    apellido: '',
    telefono: '',
    correo: '',
    contrasenia: '',
    tipousuario: 'CAJERO'
  });

  useEffect(() => { cargarUsuarios(); }, [filtroTipo]);

  async function cargarUsuarios() {
    setCargando(true);
    try {
      const query = filtroTipo ? `?tipo=${filtroTipo}` : '';
      const res = await api.get(`/admin/usuarios${query}`);
      setUsuarios(res.data.usuarios);
    } catch (err) {
      console.error('Error cargando usuarios:', err);
    } finally {
      setCargando(false);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  function abrirFormNuevo() {
    setForm({
      ci: '', nombre: '', apellido: '', telefono: '',
      correo: '', contrasenia: '', tipousuario: 'CAJERO'
    });
    setMostrarForm(true);
    setError('');
    setExito('');
  }

  async function handleCrear() {
    setError('');
    setExito('');

    if (!form.ci || !form.nombre || !form.apellido || !form.correo || !form.contrasenia) {
      setError('Todos los campos son obligatorios');
      return;
    }

    if (form.contrasenia.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    try {
      await api.post('/admin/usuarios', form);
      setExito(`Usuario ${form.tipousuario} creado correctamente`);
      setMostrarForm(false);
      cargarUsuarios();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al crear usuario');
    }
  }

  async function handleEliminar(ci, nombre) {
    if (!confirm(`¿Eliminar al usuario "${nombre}" (CI: ${ci})?`)) return;
    try {
      await api.delete(`/admin/usuarios/${ci}`);
      setExito('Usuario eliminado correctamente');
      cargarUsuarios();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo eliminar el usuario');
    }
  }

  const badgeColor = {
    CLIENTE: 'bg-blue-900 text-blue-300',
    CAJERO: 'bg-yellow-900 text-yellow-300',
    ADMIN: 'bg-red-900 text-red-300'
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-8">
      <div className="max-w-5xl mx-auto">

        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h1 className="text-2xl font-bold">👥 Gestión de Usuarios</h1>
          <button
            onClick={abrirFormNuevo}
            className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-sm font-semibold"
          >
            + Nuevo cajero / admin
          </button>
        </div>

        {exito && <div className="bg-green-900 border border-green-700 text-green-300 text-sm px-4 py-2 rounded-lg mb-4">{exito}</div>}
        {error && !mostrarForm && <div className="bg-red-900 border border-red-700 text-red-300 text-sm px-4 py-2 rounded-lg mb-4">{error}</div>}

        {/* FORMULARIO */}
        {mostrarForm && (
          <div className="bg-gray-800 rounded-xl p-6 mb-6 space-y-4">
            <h2 className="font-semibold">Nuevo usuario</h2>

            {error && (
              <div className="bg-red-900 border border-red-700 text-red-300 text-sm px-4 py-2 rounded-lg">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-400 block mb-1">Tipo de usuario *</label>
                <select
                  name="tipousuario"
                  value={form.tipousuario}
                  onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                >
                  <option value="CAJERO">CAJERO</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">CI *</label>
                <input
                  type="number"
                  name="ci"
                  value={form.ci}
                  onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Nombre *</label>
                <input
                  type="text"
                  name="nombre"
                  value={form.nombre}
                  onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Apellido *</label>
                <input
                  type="text"
                  name="apellido"
                  value={form.apellido}
                  onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Teléfono</label>
                <input
                  type="number"
                  name="telefono"
                  value={form.telefono}
                  onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Correo *</label>
                <input
                  type="email"
                  name="correo"
                  value={form.correo}
                  onChange={handleChange}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Contraseña *</label>
                <input
                  type="password"
                  name="contrasenia"
                  value={form.contrasenia}
                  onChange={handleChange}
                  placeholder="Mínimo 6 caracteres"
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={handleCrear}
                className="bg-red-600 hover:bg-red-700 px-6 py-2 rounded-lg text-sm font-semibold">
                Crear usuario
              </button>
              <button onClick={() => { setMostrarForm(false); setError(''); }}
                className="bg-gray-700 hover:bg-gray-600 px-6 py-2 rounded-lg text-sm">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* FILTRO */}
        <div className="flex gap-2 mb-4">
          {['', 'CLIENTE', 'CAJERO', 'ADMIN'].map(tipo => (
            <button
              key={tipo}
              onClick={() => setFiltroTipo(tipo)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition
                ${filtroTipo === tipo ? 'bg-red-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
            >
              {tipo || 'Todos'}
            </button>
          ))}
        </div>

        {/* TABLA */}
        {cargando ? (
          <p className="text-gray-400">Cargando usuarios...</p>
        ) : usuarios.length === 0 ? (
          <p className="text-gray-500">No hay usuarios para este filtro.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700">
                  <th className="text-left py-3 px-2">CI</th>
                  <th className="text-left py-3 px-2">Nombre</th>
                  <th className="text-left py-3 px-2 hidden sm:table-cell">Correo</th>
                  <th className="text-left py-3 px-2 hidden sm:table-cell">Teléfono</th>
                  <th className="text-left py-3 px-2">Tipo</th>
                  <th className="text-right py-3 px-2">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map(u => (
                  <tr key={u.ci} className="border-b border-gray-800 hover:bg-gray-800">
                    <td className="py-3 px-2 text-gray-400">{u.ci}</td>
                    <td className="py-3 px-2">{u.nombre} {u.apellido}</td>
                    <td className="py-3 px-2 hidden sm:table-cell text-gray-400">{u.correo}</td>
                    <td className="py-3 px-2 hidden sm:table-cell text-gray-400">{u.telefono}</td>
                    <td className="py-3 px-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${badgeColor[u.tipousuario]}`}>
                        {u.tipousuario}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <button onClick={() => handleEliminar(u.ci, `${u.nombre} ${u.apellido}`)}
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

export default GestionUsuarios;