// frontend/src/pages/SeleccionAsientos.jsx
//
// Página donde el cliente selecciona asientos y confirma la compra.

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function SeleccionAsientos() {
  const { id } = useParams(); // codfuncion
  const navigate = useNavigate();
  const { isAuthenticated, isCliente } = useAuth();

  const [funcion, setFuncion] = useState(null);
  const [mapa, setMapa] = useState([]);
  const [seleccionados, setSeleccionados] = useState([]);
  const [descuentos, setDescuentos] = useState([]);
  const [descuentoElegido, setDescuentoElegido] = useState('');
  const [cargando, setCargando] = useState(true);
  const [comprando, setComprando] = useState(false);
  const [error, setError] = useState('');

  const PRECIO_BASE = 50;

  useEffect(() => {
    async function cargar() {
      try {
        const [funRes, asientoRes, descRes] = await Promise.all([
          api.get(`/funciones/${id}`),
          api.get(`/funciones/${id}/asientos`),
          api.get('/descuentos')
        ]);
        setFuncion(funRes.data.funcion);
        setMapa(asientoRes.data.mapa);
        setDescuentos(descRes.data.descuentos);
      } catch {
        setError('No se pudo cargar la información de la función.');
      } finally {
        setCargando(false);
      }
    }
    cargar();
  }, [id]);

  function toggleAsiento(fila, nroasiento) {
    const clave = `${fila}-${nroasiento}`;
    setSeleccionados(prev =>
      prev.includes(clave)
        ? prev.filter(a => a !== clave)
        : [...prev, clave]
    );
  }

  function calcularPrecio() {
    let total = PRECIO_BASE * seleccionados.length;
    if (descuentoElegido) {
      const desc = descuentos.find(d => d.coddescuento == descuentoElegido);
      if (desc) total = total * (1 - desc.porcentaje / 100);
    }
    return total.toFixed(2);
  }

  async function handleComprar() {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (seleccionados.length === 0) {
      setError('Selecciona al menos un asiento.');
      return;
    }

    if (isCliente && !descuentoElegido) {
      setError('Las compras online requieren seleccionar un descuento.');
      return;
    }

    setComprando(true);
    setError('');

    try {
      const asientosBody = seleccionados.map(clave => {
        const [fila, nroasiento] = clave.split('-');
        return { fila, nroasiento: parseInt(nroasiento) };
      });

      const res = await api.post('/entradas', {
        codfuncion: parseInt(id),
        asientos: asientosBody,
        coddescuento: descuentoElegido ? parseInt(descuentoElegido) : null
      });

      navigate(`/entrada/${res.data.codentrada}?nuevo=true`);

    } catch (err) {
      setError(err.response?.data?.error || 'Error al procesar la compra.');
      setComprando(false);
    }
  }

  if (cargando) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">Cargando sala...</p>
    </div>
  );

  if (error && !funcion) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-red-400">{error}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950 text-white pb-12">

      {/* INFO DE LA FUNCIÓN */}
      <div className="bg-gray-900 py-6 px-4 mb-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold">{funcion?.titulodistribucion}</h1>
          <p className="text-gray-400 mt-1">
            {funcion?.nombresucursal} — {funcion?.nombresala} |{' '}
            {funcion?.fecha && new Date(funcion.fecha).toLocaleDateString('es-BO', {
              weekday: 'long', day: 'numeric', month: 'long'
            })} | {funcion?.horainicio?.slice(0, 5)}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 space-y-8">

        {/* PANTALLA */}
        <div className="text-center">
          <div className="bg-white h-2 rounded-full max-w-xl mx-auto mb-2 opacity-30" />
          <p className="text-gray-500 text-xs uppercase tracking-widest">Pantalla</p>
        </div>

        {/* MAPA DE ASIENTOS */}
        <div className="space-y-2">
          {mapa.map(({ fila, asientos }) => (
            <div key={fila} className="flex items-center gap-2 justify-center">
              <span className="text-gray-500 text-sm w-4">{fila}</span>
              <div className="flex gap-1 flex-wrap justify-center">
                {asientos.map(({ nroasiento, estado }) => {
                  const clave = `${fila}-${nroasiento}`;
                  const seleccionado = seleccionados.includes(clave);
                  const ocupado = estado === 'OCUPADO';

                  return (
                    <button
                      key={nroasiento}
                      disabled={ocupado}
                      onClick={() => !ocupado && toggleAsiento(fila, nroasiento)}
                      title={`${fila}${nroasiento}`}
                      className={`
                        w-8 h-8 rounded-t-lg text-xs font-bold transition
                        ${ocupado
                          ? 'bg-gray-700 text-gray-600 cursor-not-allowed'
                          : seleccionado
                            ? 'bg-red-600 text-white scale-110'
                            : 'bg-gray-600 hover:bg-gray-500 text-gray-200'
                        }
                      `}
                    >
                      {nroasiento}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* LEYENDA */}
        <div className="flex gap-6 justify-center text-sm">
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-gray-600 inline-block" /> Libre
          </span>
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-red-600 inline-block" /> Seleccionado
          </span>
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-gray-700 inline-block" /> Ocupado
          </span>
        </div>

        {/* RESUMEN Y COMPRA */}
        <div className="bg-gray-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Resumen de compra</h2>

          <p className="text-gray-300">
            Asientos seleccionados:{' '}
            <span className="text-white font-semibold">
              {seleccionados.length > 0 ? seleccionados.join(', ') : 'Ninguno'}
            </span>
          </p>

          {/* Descuento (obligatorio en compra online) */}
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              Descuento {isCliente && <span className="text-red-400">* obligatorio</span>}
            </label>
            <select
              value={descuentoElegido}
              onChange={e => setDescuentoElegido(e.target.value)}
              className="bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 w-full"
            >
              <option value="">Sin descuento</option>
              {descuentos.map(d => (
                <option key={d.coddescuento} value={d.coddescuento}>
                  {d.descripcion} (-{d.porcentaje}%)
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-between items-center border-t border-gray-700 pt-4">
            <div>
              <p className="text-gray-400 text-sm">Precio base: Bs. {(PRECIO_BASE * seleccionados.length).toFixed(2)}</p>
              <p className="text-xl font-bold text-red-400">Total: Bs. {calcularPrecio()}</p>
            </div>
            <button
              onClick={handleComprar}
              disabled={comprando || seleccionados.length === 0}
              className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white font-bold px-8 py-3 rounded-xl transition"
            >
              {comprando ? 'Procesando...' : 'Confirmar compra'}
            </button>
          </div>

          {error && (
            <div className="bg-red-900 border border-red-700 text-red-300 text-sm px-4 py-2 rounded-lg">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SeleccionAsientos;