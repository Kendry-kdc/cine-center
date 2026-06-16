// frontend/src/pages/Registro.jsx
//
// Página de registro de un nuevo CLIENTE.
// Usa useAuth().registro(datos) del AuthContext.

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Registro() {
  const { registro } = useAuth();
  const navigate = useNavigate();

  // Estado del formulario: un solo objeto con todos los campos
  const [form, setForm] = useState({
    ci: '',
    nombre: '',
    apellido: '',
    telefono: '',
    correo: '',
    contrasenia: '',
    confirmarContrasenia: '',
  });

  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  // Función genérica para actualizar cualquier campo del formulario.
  // "name" viene del atributo name="..." de cada <input>
  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // ===== VALIDACIONES EN EL FRONTEND =====
    // Estas son solo para mejorar la experiencia (feedback inmediato).
    // El backend SIEMPRE vuelve a validar (nunca confiamos solo en el frontend).
    if (form.contrasenia !== form.confirmarContrasenia) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (form.contrasenia.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setCargando(true);

    try {
      // Enviamos solo los campos que el backend espera
      // (sin "confirmarContrasenia", que es solo del frontend)
      await registro({
        ci: form.ci,
        nombre: form.nombre,
        apellido: form.apellido,
        telefono: form.telefono,
        correo: form.correo,
        contrasenia: form.contrasenia,
      });

      navigate('/'); // tras registrarse, va directo a la cartelera

    } catch (err) {
      const mensaje = err.response?.data?.error || 'Error al registrar usuario. Intenta de nuevo.';
      setError(mensaje);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-100 px-4 py-8">
      <div className="bg-white rounded-xl shadow-md w-full max-w-lg p-8">

        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">🎬 Crear cuenta</h1>
          <p className="text-gray-500 mt-1">Regístrate para comprar entradas online</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-2 mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Fila: Nombre y Apellido */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
              <input
                name="nombre"
                type="text"
                value={form.nombre}
                onChange={handleChange}
                required
                placeholder="Carlos"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Apellido</label>
              <input
                name="apellido"
                type="text"
                value={form.apellido}
                onChange={handleChange}
                required
                placeholder="Mendoza"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          {/* Fila: CI y Teléfono */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cédula de identidad</label>
              <input
                name="ci"
                type="number"
                value={form.ci}
                onChange={handleChange}
                required
                placeholder="12345678"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
              <input
                name="telefono"
                type="number"
                value={form.telefono}
                onChange={handleChange}
                required
                placeholder="70012345"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          {/* Correo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Correo electrónico</label>
            <input
              name="correo"
              type="email"
              value={form.correo}
              onChange={handleChange}
              required
              placeholder="correo@ejemplo.com"
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          {/* Fila: Contraseña y Confirmar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
              <input
                name="contrasenia"
                type="password"
                value={form.contrasenia}
                onChange={handleChange}
                required
                placeholder="Mínimo 6 caracteres"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar contraseña</label>
              <input
                name="confirmarContrasenia"
                type="password"
                value={form.confirmarContrasenia}
                onChange={handleChange}
                required
                placeholder="Repite la contraseña"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white font-semibold py-2 rounded-md transition"
          >
            {cargando ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-red-600 font-semibold hover:underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Registro;