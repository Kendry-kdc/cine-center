// frontend/src/pages/cajero/VentaPresencial.jsx
//
// Pantalla principal del cajero para registrar ventas presenciales.
// Flujo: Buscar cliente → elegir función → seleccionar asientos → confirmar

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

function VentaPresencial() {
  const { usuario } = useAuth();

  // Estados del flujo de venta (pasos)
  const [paso, setPaso] = useState(1);

  // Paso 1: buscar cliente
  const [ciInput, setCiInput] = useState('');
  const [clienteEncontrado, setClienteEncontrado] = useState(null);
  const [errorCliente, setErrorCliente] = useState('');

  // Paso 2: funciones del día
  const [funciones, setFunciones] = useState([]);
  const [funcionElegida, setFuncionElegida] = useState(null);
  const [cargandoFunciones, setCargandoFunciones] = useState(false);

  // Paso 3: asientos
  const [mapa, setMapa] = useState([]);
  const [seleccionados, setSeleccionados] = useState([]);
  const [descuentos, setDescuentos] = useState([]);
  const [descuentoElegido, setDescuentoElegido] = useState('');
  const [cargandoAsientos, setCargandoAsientos] = useState(false);

  // Paso 4: confirmar
  const [procesando, setProcesando] = useState(false);
  const [exitoCodigo, setExitoCodigo] = useState(null);
  const [errorVenta, setErrorVenta] = useState('');

  const PRECIO_BASE = 50;

  // Cargar descuentos al montar
  useEffect(() => {
    api.get('/descuentos').then(res => setDescuentos(res.data.descuentos));
  }, []);

  // ===== PASO 1: BUSCAR CLIENTE =====
  async function handleBuscarCliente() {
    setErrorCliente('');
    setClienteEncontrado(null);
    try {
      const res = await api.get(`/cajero/buscar-cliente?ci=${ciInput}`);
      setClienteEncontrado(res.data.cliente);
    } catch (err) {
      setErrorCliente(err.response?.data?.error || 'Cliente no encontrado');
    }
  }

  // ===== PASO 2: CARGAR FUNCIONES DEL DÍA =====
  async function handleSeleccionarCliente() {
    setPaso(2);
    setCargandoFunciones(true);
    try {
      const res = await api.get('/funciones');
      setFunciones(res.data.funciones);
    } catch {
      setFunciones([]);
    } finally {
      setCargandoFunciones(false);
    }
  }

  // ===== PASO 3: CARGAR ASIENTOS DE LA FUNCIÓN =====
  async function handleSeleccionarFuncion(funcion) {
    setFuncionElegida(funcion);
    setPaso(3);
    setCargandoAsientos(true);
    setSeleccionados([]);
    try {
      const res = await api.get(`/funciones/${funcion.codfuncion}/asientos`);
      setMapa(res.data.mapa);
    } catch {
      setMapa([]);
    } finally {
      setCargandoAsientos(false);
    }
  }

  function toggleAsiento(codasiento) {
    setSeleccionados(prev =>
      prev.includes(codasiento) ? prev.filter(a => a !== codasiento) : [...prev, codasiento]
    );
  }

  function calcularTotal() {
    let total = PRECIO_BASE * seleccionados.length;
    if (descuentoElegido) {
      const desc = descuentos.find(d => d.coddescuento == descuentoElegido);
      if (desc) total = total * (1 - desc.porcentaje / 100);
    }
    return total.toFixed(2);
  }

  // ===== PASO 4: CONFIRMAR VENTA =====
  async function handleConfirmar() {
    if (seleccionados.length === 0) {
      setErrorVenta('Selecciona al menos un asiento');
      return;
    }
    if (!descuentoElegido) {
      setErrorVenta('Debes seleccionar un descuento');
      return;
    }
    setProcesando(true);
    setErrorVenta('');
    try {
      const res = await api.post('/entradas', {
        codfuncion: funcionElegida.codfuncion,
        cicliente: clienteEncontrado.ci,
        codasientos: seleccionados,
        coddescuento: parseInt(descuentoElegido)
      });

      setExitoCodigo(res.data.codentradas[0]);
      setPaso(5);

    } catch (err) {
      console.error('Error al procesar venta:', err);
      setErrorVenta(err.response?.data?.error || 'Error al procesar la venta');
    } finally {
      setProcesando(false);
    }
  }

  // ===== REINICIAR PARA NUEVA VENTA =====
  function nuevaVenta() {
    setPaso(1);
    setCiInput('');
    setClienteEncontrado(null);
    setFuncionElegida(null);
    setSeleccionados([]);
    setDescuentoElegido('');
    setExitoCodigo(null);
    setErrorVenta('');
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 py-8">
      <div className="max-w-4xl mx-auto">

        {/* HEADER */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold">🏢 Venta Presencial</h1>
          <span className="text-gray-400 text-sm">Cajero: {usuario?.nombre}</span>
        </div>

        {/* INDICADOR DE PASOS */}
        <div className="flex items-center mb-8 gap-2">
          {['Cliente', 'Función', 'Asientos', 'Confirmar'].map((label, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
                ${paso > i + 1 ? 'bg-green-600' : paso === i + 1 ? 'bg-red-600' : 'bg-gray-700'}`}>
                {paso > i + 1 ? '✓' : i + 1}
              </div>
              <span className={`text-sm hidden sm:inline
                ${paso === i + 1 ? 'text-white' : 'text-gray-500'}`}>
                {label}
              </span>
              {i < 3 && <div className="w-8 h-0.5 bg-gray-700" />}
            </div>
          ))}
        </div>

        {/* ===== PASO 1: BUSCAR CLIENTE ===== */}
        {paso === 1 && (
          <div className="bg-gray-800 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold">Paso 1: Identificar al cliente</h2>
            <div className="flex gap-3">
              <input
                type="number"
                value={ciInput}
                onChange={e => setCiInput(e.target.value)}
                placeholder="CI del cliente"
                className="bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 flex-1 text-white"
                onKeyDown={e => e.key === 'Enter' && handleBuscarCliente()}
              />
              <button
                onClick={handleBuscarCliente}
                className="bg-red-600 hover:bg-red-700 px-6 py-2 rounded-lg font-semibold"
              >
                Buscar
              </button>
            </div>

            {errorCliente && (
              <p className="text-red-400 text-sm">{errorCliente}</p>
            )}

            {clienteEncontrado && (
              <div className="bg-gray-700 rounded-lg p-4">
                <p className="font-bold text-lg">
                  {clienteEncontrado.nombre} {clienteEncontrado.apellido}
                </p>
                <p className="text-gray-400 text-sm">CI: {clienteEncontrado.ci}</p>
                <p className="text-gray-400 text-sm">Tel: {clienteEncontrado.telefono}</p>
                <p className="text-gray-400 text-sm">{clienteEncontrado.correo}</p>
                <button
                  onClick={handleSeleccionarCliente}
                  className="mt-3 bg-red-600 hover:bg-red-700 px-6 py-2 rounded-lg font-semibold w-full"
                >
                  Continuar con este cliente →
                </button>
              </div>
            )}
          </div>
        )}

        {/* ===== PASO 2: SELECCIONAR FUNCIÓN ===== */}
        {paso === 2 && (
          <div className="bg-gray-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Paso 2: Seleccionar función de hoy</h2>
              <button onClick={() => setPaso(1)} className="text-gray-400 text-sm hover:text-white">
                ← Volver
              </button>
            </div>

            <div className="bg-gray-700 rounded-lg px-4 py-2 text-sm">
              Cliente: <strong>{clienteEncontrado?.nombre} {clienteEncontrado?.apellido}</strong>
            </div>

            {cargandoFunciones && (
              <p className="text-gray-400">Cargando funciones...</p>
            )}

            {!cargandoFunciones && funciones.length === 0 && (
              <p className="text-gray-500">No hay funciones programadas para hoy.</p>
            )}

            <div className="space-y-3">
              {funciones.map(f => (
                <button
                  key={f.codfuncion}
                  onClick={() => handleSeleccionarFuncion(f)}
                  className="w-full bg-gray-700 hover:bg-gray-600 rounded-lg p-4 text-left transition"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold">{f.pelicula}</p>
                      <p className="text-gray-400 text-sm">{f.sucursal} — {f.sala}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-red-400 font-bold text-lg">
                        {f.horainicio?.slice(0, 5)}
                      </p>
                      <p className="text-gray-500 text-xs">
                        {parseInt(f.asientos_ocupados)}/{f.nrobutacas} vendidos
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ===== PASO 3: SELECCIONAR ASIENTOS ===== */}
        {paso === 3 && (
          <div className="bg-gray-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Paso 3: Seleccionar asientos</h2>
              <button onClick={() => setPaso(2)} className="text-gray-400 text-sm hover:text-white">
                ← Volver
              </button>
            </div>

            <div className="bg-gray-700 rounded-lg px-4 py-2 text-sm space-y-0.5">
              <p>Cliente: <strong>{clienteEncontrado?.nombre} {clienteEncontrado?.apellido}</strong></p>
              <p>Función: <strong>{funcionElegida?.pelicula}</strong> — {funcionElegida?.horainicio?.slice(0, 5)}</p>
            </div>

            {cargandoAsientos ? (
              <p className="text-gray-400">Cargando mapa de asientos...</p>
            ) : (
              <>
                {/* Pantalla */}
                <div className="text-center">
                  <div className="bg-white h-1.5 rounded-full max-w-xs mx-auto mb-1 opacity-20" />
                  <p className="text-gray-600 text-xs uppercase tracking-widest">Pantalla</p>
                </div>

                {/* Mapa */}
                <div className="space-y-1.5">
                  {mapa.map(({ fila, asientos }) => (
                    <div key={fila} className="flex items-center gap-1 justify-center">
                      <span className="text-gray-600 text-xs w-4">{fila}</span>
                      <div className="flex gap-1">
                       {asientos.map(({ codasiento, nroasiento, estado }) => {
                          const sel = seleccionados.includes(codasiento);
                          const ocup = estado === 'OCUPADO';
                          return (
                            <button
                              key={codasiento}
                              disabled={ocup}
                              onClick={() => !ocup && toggleAsiento(codasiento)}
                              className={`w-7 h-7 rounded-t-md text-xs font-bold transition
                                ${ocup ? 'bg-gray-700 text-gray-600 cursor-not-allowed'
                                  : sel ? 'bg-red-600 text-white'
                                  : 'bg-gray-600 hover:bg-gray-500 text-gray-300'}`}
                            >
                              {nroasiento}
                            </button>
                          );
                        })} 
                      </div>
                    </div>
                  ))}
                </div>

                {/* Leyenda */}
                <div className="flex gap-4 justify-center text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-gray-600 inline-block" /> Libre
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-red-600 inline-block" /> Seleccionado
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-gray-700 inline-block" /> Ocupado
                  </span>
                </div>

                {/* Descuento y total */}
                <div className="border-t border-gray-700 pt-4 space-y-3">
                  <div>
                    <label className="text-sm text-gray-400 block mb-1">
                      Descuento <span className="text-red-400">* obligatorio</span>
                    </label>
                    <select
                      value={descuentoElegido}
                      onChange={e => setDescuentoElegido(e.target.value)}
                      className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 w-full text-sm"
                    >
                      <option value="">Sin descuento</option>
                      {descuentos.map(d => (
                        <option key={d.coddescuento} value={d.coddescuento}>
                          {d.descripcion} (-{d.porcentaje}%)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm text-gray-400">
                        Asientos: {seleccionados.length > 0 ? `${seleccionados.length} seleccionado(s)` : 'Ninguno'}
                      </p>
                      <p className="text-xl font-bold text-red-400">
                        Total: Bs. {calcularTotal()}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        if (!descuentoElegido) {
                          setErrorVenta('Debes seleccionar un descuento para continuar.');
                          return;
                        }
                        setErrorVenta('');
                        setPaso(4);
                      }}
                      disabled={seleccionados.length === 0}
                      className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 px-6 py-2 rounded-lg font-semibold"
                    >
                      Continuar →
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ===== PASO 4: CONFIRMAR VENTA ===== */}
        {paso === 4 && (
          <div className="bg-gray-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Paso 4: Confirmar venta</h2>
              <button onClick={() => setPaso(3)} className="text-gray-400 text-sm hover:text-white">
                ← Volver
              </button>
            </div>

            <div className="bg-gray-700 rounded-xl p-5 space-y-2 text-sm">
              <p>🧑 Cliente: <strong>{clienteEncontrado?.nombre} {clienteEncontrado?.apellido}</strong> (CI: {clienteEncontrado?.ci})</p>
              <p>🎬 Película: <strong>{funcionElegida?.pelicula}</strong></p>
              <p>🕐 Hora: <strong>{funcionElegida?.horainicio?.slice(0, 5)}</strong></p>
              <p>🏢 Sala: <strong>{funcionElegida?.sala}</strong> — {funcionElegida?.sucursal}</p>
              <p>💺 Asientos: <strong>{seleccionados.length} seleccionado(s)</strong></p>
              <p>🏷️ Descuento: <strong>
                {descuentos.find(d => d.coddescuento == descuentoElegido)?.descripcion}
              </strong></p>
              <div className="border-t border-gray-600 pt-2 mt-2">
                <p className="text-lg font-bold text-red-400">
                  Total a cobrar: Bs. {calcularTotal()}
                </p>
              </div>
            </div>

            {errorVenta && (
              <div className="bg-red-900 border border-red-700 text-red-300 text-sm px-4 py-2 rounded-lg">
                {errorVenta}
              </div>
            )}

            <button
              onClick={handleConfirmar}
              disabled={procesando}
              className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white font-bold py-3 rounded-xl text-lg transition"
            >
              {procesando ? 'Procesando venta...' : '✅ Confirmar y registrar venta'}
            </button>
          </div>
        )}

        {/* ===== PASO 5: ÉXITO ===== */}
        {paso === 5 && (
          <div className="bg-gray-800 rounded-xl p-8 text-center space-y-4">
            <div className="text-6xl">✅</div>
            <h2 className="text-2xl font-bold text-green-400">Venta registrada con éxito</h2>
            <p className="text-gray-300">
              Entrada N° <span className="text-white font-bold text-xl">#{exitoCodigo}</span>
            </p>
            <p className="text-gray-400 text-sm">
              {clienteEncontrado?.nombre} {clienteEncontrado?.apellido} |{' '}
              {seleccionados.join(', ')} | Bs. {calcularTotal()}
            </p>
            <button
              onClick={nuevaVenta}
              className="bg-red-600 hover:bg-red-700 px-8 py-3 rounded-xl font-bold text-lg transition"
            >
              Nueva venta
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default VentaPresencial;