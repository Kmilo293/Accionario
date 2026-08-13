import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Layers, RefreshCw, Building2, TrendingUp, Plus, X, DollarSign, ArrowLeftRight, FileText, Coins, ShoppingCart, Trash2 } from 'lucide-react';

interface InventarioViewProps {
  usuarioId: number;
}

const fechaHoy = () => {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
};

const formatearFecha = (f: string) => {
  const [y, m, d] = f.split('-').map(Number);
  if (!y || !m || !d) return f;
  return new Date(y, m - 1, d).toLocaleDateString('es-VE');
};

export const InventarioView: React.FC<InventarioViewProps> = ({ usuarioId }) => {
  const [inventario, setInventario] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [acciones, setAcciones] = useState<any[]>([]);
  const [enviando, setEnviando] = useState(false);

  const [formAccionId, setFormAccionId] = useState<number | ''>('');
  const [formCantidad, setFormCantidad] = useState('');
  const [formPrecio, setFormPrecio] = useState('');
  const [formFecha, setFormFecha] = useState(fechaHoy());
  const [formPerfilId, setFormPerfilId] = useState<number | ''>('');
  const [perfiles, setPerfiles] = useState<any[]>([]);
  const [formError, setFormError] = useState('');
  const [carrito, setCarrito] = useState<any[]>([]);

  const [modalVenta, setModalVenta] = useState<any | null>(null);
  const [formVentaCantidad, setFormVentaCantidad] = useState('');
  const [formVentaPrecio, setFormVentaPrecio] = useState('');
  const [formVentaFecha, setFormVentaFecha] = useState('');
  const [formVentaError, setFormVentaError] = useState('');
  const [enviandoVenta, setEnviandoVenta] = useState(false);

  const [modalFactura, setModalFactura] = useState<any | null>(null);
  const [transaccionesItem, setTransaccionesItem] = useState<any[]>([]);
  const [cargandoFactura, setCargandoFactura] = useState(false);

  const [modalDividendo, setModalDividendo] = useState(false);
  const [divAccionId, setDivAccionId] = useState<number | ''>('');
  const [divCosto, setDivCosto] = useState('');
  const [divFecha, setDivFecha] = useState(fechaHoy());
  const [divForma, setDivForma] = useState<'cantidad' | 'proporcion' | 'porcentaje'>('cantidad');
  const [divCantidad, setDivCantidad] = useState('');
  const [divDenominador, setDivDenominador] = useState('');
  const [divPorcentaje, setDivPorcentaje] = useState('');
  const [divError, setDivError] = useState('');
  const [tenenciaGlobal, setTenenciaGlobal] = useState(0);
  const [enviandoDividendo, setEnviandoDividendo] = useState(false);
  const [resultadoDividendo, setResultadoDividendo] = useState<any | null>(null);
  const [nombresUsuarios, setNombresUsuarios] = useState<any[]>([]);

  const cargarInventario = async () => {
    setCargando(true);
    try {
      if (window.api?.inventario) {
        const data = await window.api.inventario.obtenerPorUsuario(usuarioId);
        setInventario(data || []);
      }
    } catch (error) {
      console.error('Error cargando inventario:', error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarInventario();
  }, [usuarioId]);

  const totalInvertido = inventario.reduce(
    (acc, item) => acc + item.cantidad * item.precioCompraPromedio,
    0
  );

  const totalesPorMoneda = (() => {
    const map = new Map<string, number>();
    for (const item of carrito) {
      const moneda = item.accion?.moneda?.moneda || 'Bs.';
      map.set(moneda, (map.get(moneda) || 0) + item.cantidad * item.precio);
    }
    return Array.from(map.entries());
  })();

  const fmtMoneda = (v: number) => v.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const abrirModal = async () => {
    setFormAccionId('');
    setFormCantidad('');
    setFormPrecio('');
    setFormFecha(fechaHoy());
    setFormPerfilId('');
    setFormError('');
    setCarrito([]);
    try {
      if (window.api?.acciones) {
        const data = await window.api.acciones.obtenerTodas();
        setAcciones(data || []);
      }
      if (window.api?.tarifas) {
        const perfs = await window.api.tarifas.obtenerPerfilesPorUsuario(usuarioId);
        setPerfiles(perfs || []);
      }
    } catch (err) {
      console.error('Error cargando acciones:', err);
    }
    setModalAbierto(true);
  };

  const agregarAlCarrito = () => {
    setFormError('');
    if (!formAccionId) { setFormError('Selecciona una acción'); return; }
    const cantidad = parseInt(formCantidad);
    if (!cantidad || cantidad <= 0) { setFormError('Cantidad inválida'); return; }
    const precio = parseFloat(formPrecio);
    if (!precio || precio <= 0) { setFormError('Precio inválido'); return; }
    const accion = acciones.find((a) => a.id === formAccionId);
    setCarrito([...carrito, { accionId: formAccionId, accion, cantidad, precio }]);
    setFormAccionId('');
    setFormCantidad('');
    setFormPrecio('');
  };

  const quitarDelCarrito = (index: number) => {
    setCarrito(carrito.filter((_, i) => i !== index));
  };

  const confirmarCompra = async () => {
    setFormError('');
    if (carrito.length === 0) { setFormError('Agrega al menos un ítem a la lista'); return; }
    if (!formFecha) { setFormError('Selecciona una fecha'); return; }

    setEnviando(true);
    try {
      if (window.api?.transacciones) {
        const items = carrito.map((item) => {
          const monedaId = item.accion?.moneda?.id || 1;
          return {
            accionId: item.accionId,
            cantidad: item.cantidad,
            precioUnitario: item.precio,
            monedaId
          };
        });

        await window.api.transacciones.registrarCompras({
          items,
          fecha: formFecha,
          usuarioId,
          perfilTarifaId: formPerfilId ? Number(formPerfilId) : undefined
        });
      }
      setModalAbierto(false);
      cargarInventario();
    } catch (err: any) {
      setFormError(err?.message || 'Error al registrar compra');
    } finally {
      setEnviando(false);
    }
  };

  const abrirVenta = (item: any) => {
    setModalVenta(item);
    setFormVentaCantidad(item.cantidad.toString());
    setFormVentaPrecio('');
    setFormVentaFecha(fechaHoy());
    setFormVentaError('');
  };

  const handleVenta = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormVentaError('');
    const item = modalVenta;
    if (!item) return;

    const cantidad = parseInt(formVentaCantidad);
    if (!cantidad || cantidad <= 0 || cantidad > item.cantidad) {
      setFormVentaError(`Cantidad inválida (máx: ${item.cantidad})`);
      return;
    }
    const precio = parseFloat(formVentaPrecio);
    if (!precio || precio <= 0) { setFormVentaError('Precio inválido'); return; }
    if (!formVentaFecha) { setFormVentaError('Selecciona una fecha'); return; }

    setEnviandoVenta(true);
    try {
      const monedaId = item.accion?.moneda?.id || item.monedaId || 1;
      if (window.api?.transacciones) {
        await window.api.transacciones.registrar({
          accionId: item.accionId,
          tipo: 'VENTA',
          fecha: formVentaFecha,
          cantidad,
          precioUnitario: precio,
          monedaId,
          usuarioId
        });
      }
      setModalVenta(null);
      cargarInventario();
    } catch (err: any) {
      setFormVentaError(err?.message || 'Error al registrar venta');
    } finally {
      setEnviandoVenta(false);
    }
  };

  const abrirFactura = async (item: any) => {
    setCargandoFactura(true);
    try {
      if (window.api?.transacciones) {
        const all = await window.api.transacciones.obtenerPorUsuario(usuarioId);
        const filtradas = all.filter((t: any) => t.accionId === item.accionId);
        setTransaccionesItem(filtradas);
      }
    } catch (err) {
      console.error('Error cargando transacciones:', err);
    } finally {
      setCargandoFactura(false);
    }
    setModalFactura(item);
  };

  const abrirDividendo = async () => {
    setDivAccionId('');
    setDivCosto('');
    setDivFecha(fechaHoy());
    setDivForma('cantidad');
    setDivCantidad('');
    setDivDenominador('');
    setDivPorcentaje('');
    setDivError('');
    setTenenciaGlobal(0);
    try {
      if (window.api?.acciones) {
        const data = await window.api.acciones.obtenerTodas();
        setAcciones(data || []);
      }
    } catch (err) {
      console.error('Error cargando acciones:', err);
    }
    setModalDividendo(true);
  };

  useEffect(() => {
    if (!modalDividendo || !divAccionId) {
      setTenenciaGlobal(0);
      return;
    }
    let activo = true;
    window.api?.inventario
      ?.obtenerTenenciaGlobal(Number(divAccionId))
      .then((t) => {
        if (activo) setTenenciaGlobal(t || 0);
      })
      .catch((err) => {
        console.error('Error cargando tenencia global:', err);
        if (activo) setTenenciaGlobal(0);
      });
    return () => {
      activo = false;
    };
  }, [modalDividendo, divAccionId]);

  const calcularNuevasAcciones = (): number | null => {
    if (divForma === 'cantidad') {
      const n = parseInt(divCantidad);
      return isNaN(n) || n <= 0 ? null : n;
    }
    if (divForma === 'proporcion') {
      const d = parseInt(divDenominador);
      return isNaN(d) || d <= 0 || !tenenciaGlobal ? null : Math.floor(tenenciaGlobal / d);
    }
    const p = parseFloat(divPorcentaje);
    return isNaN(p) || p <= 0 || !tenenciaGlobal ? null : Math.floor((tenenciaGlobal * p) / 100);
  };

  const nuevasAcciones = calcularNuevasAcciones();

  const handleEmitirDividendo = async () => {
    setDivError('');
    if (!divAccionId) { setDivError('Selecciona una acción'); return; }
    const costo = parseFloat(divCosto);
    if (costo === null || costo < 0) { setDivError('Costo por acción nueva inválido'); return; }
    if (!divFecha) { setDivError('Selecciona una fecha'); return; }

    let input: any = {
      accionId: Number(divAccionId),
      fecha: divFecha,
      costoNuevaAccion: costo,
      forma: divForma
    };

    if (divForma === 'cantidad') {
      const n = parseInt(divCantidad);
      if (!n || n <= 0) { setDivError('Cantidad de acciones nueva inválida'); return; }
      input.cantidad = n;
    } else if (divForma === 'proporcion') {
      const d = parseInt(divDenominador);
      if (!d || d <= 0) { setDivError('Proporción inválida'); return; }
      input.denominador = d;
    } else {
      const p = parseFloat(divPorcentaje);
      if (!p || p <= 0) { setDivError('Porcentaje inválido'); return; }
      input.porcentaje = p;
    }

    setEnviandoDividendo(true);
    try {
      let res: any = null;
      if (window.api?.transacciones) {
        res = await window.api.transacciones.emitirDividendo(input);
      }
      if (window.api?.usuarios) {
        const users = await window.api.usuarios.obtenerTodos();
        setNombresUsuarios(users || []);
      }
      setResultadoDividendo(res);
      setModalDividendo(false);
      cargarInventario();
    } catch (err: any) {
      setDivError(err?.message || 'Error al emitir dividendo');
    } finally {
      setEnviandoDividendo(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 md:space-y-7 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <Layers size={22} />
            </div>
            Inventario de Acciones
          </h1>
          <p className="text-slate-400 text-xs mt-1">Posiciones activas en cartera</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={abrirModal}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-4 py-2.5 rounded-xl transition-all text-xs font-medium shadow-sm"
          >
            <Plus size={14} /> Agregar Compra
          </button>
          <button
            onClick={abrirDividendo}
            className="flex items-center gap-2 bg-amber-600/90 hover:bg-amber-500 active:scale-95 text-white px-4 py-2.5 rounded-xl transition-all text-xs font-medium shadow-sm"
          >
            <Coins size={14} /> Emitir Dividendo
          </button>
          <button
          onClick={cargarInventario}
          className="flex items-center gap-2 bg-slate-850 hover:bg-slate-800 active:scale-95 text-slate-300 hover:text-white px-4 py-2.5 rounded-xl border border-slate-750/80 transition-all text-xs font-medium shadow-sm"
        >
          <RefreshCw size={14} className={cargando ? 'animate-spin text-emerald-400' : 'text-slate-400'} /> Actualizar
          </button>
        </div>
      </div>

      {cargando ? (
        <div className="p-12 text-center text-slate-500 text-sm animate-pulse">Cargando inventario de acciones...</div>
      ) : inventario.length === 0 ? (
        <div className="p-12 text-center space-y-3 bg-slate-900/50 border border-slate-800/80 rounded-2xl">
          <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700/50 text-slate-500 flex items-center justify-center mx-auto">
            <Building2 size={22} />
          </div>
          <div className="text-slate-300 font-semibold text-sm">Sin posiciones activas</div>
          <p className="text-slate-500 text-xs max-w-sm mx-auto">
            Aún no hay inventario registrado para este perfil. Las posiciones aparecen al registrar transacciones de compra.
          </p>
        </div>
      ) : (
        <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-5 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/80">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-blue-400" />
              <h2 className="font-semibold text-white text-sm">Posiciones Activas</h2>
            </div>
            <span className="text-xs text-slate-400 font-mono">{inventario.length} Registros</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="p-4 font-semibold">Símbolo</th>
                  <th className="p-4 font-semibold">Fecha</th>
                  <th className="p-4 font-semibold">Cantidad</th>
                  <th className="p-4 font-semibold">Precio x Acción</th>
                  <th className="p-4 font-semibold">Total</th>
                  <th className="p-4 font-semibold">Rend. Bs.</th>
                  <th className="p-4 font-semibold">Rend. USD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {inventario.map((item) => {
                  const total = item.cantidad * item.precioCompraPromedio;
                  const moneda = item.accion?.moneda?.moneda || 'Bs.';
                  const fmt = (v: number) => v.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                  const renderRendimiento = (r: number | null) => {
                    if (r == null) return <span className="text-slate-600">—</span>;
                    const positivo = r >= 0;
                    return (
                      <span className={`font-mono font-bold ${positivo ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {positivo ? '+' : ''}{r.toFixed(2)}%
                      </span>
                    );
                  };
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-4">
                        <span className="font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-xs font-mono">
                          {item.accion?.simbolo}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-slate-400">
                        {formatearFecha(item.ultimaFecha)}
                      </td>
                      <td className="p-4 font-mono text-white">{item.cantidad.toLocaleString()}</td>
                      <td className="p-4 font-mono text-slate-300">
                        {moneda} {item.precioCompraPromedio.toFixed(2)}
                      </td>
                      <td className="p-4 font-mono text-emerald-400 font-bold">
                        {moneda} {fmt(total)}
                      </td>
                      <td className="p-4">
                        {renderRendimiento(item.rendimientoBs)}
                      </td>
                      <td className="p-4">
                        {renderRendimiento(item.rendimientoUsd)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 flex justify-end">
            <span className="text-xs text-slate-400">
              Total Invertido:{' '}
              <span className="font-mono text-emerald-400 font-bold">
                Bs. {totalInvertido.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </span>
          </div>
        </div>
      )}

      {modalAbierto && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          style={{ background: 'rgba(11, 17, 32, 0.85)' }}
          onClick={() => setModalAbierto(false)}
        >
          <div
            className="rounded-2xl p-5 sm:p-7 w-full max-w-3xl space-y-5 border border-slate-700/80 shadow-2xl my-auto"
            style={{ background: 'rgba(15, 23, 42, 0.95)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
                  <DollarSign size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white leading-tight">Registrar Compra</h2>
                  <p className="text-xs text-slate-400">Agrega los ítems a la lista y compra todo junto</p>
                </div>
              </div>
              <button
                onClick={() => setModalAbierto(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl bg-slate-900 border border-slate-800 transition-colors shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
              <div className="md:col-span-2 space-y-4">
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Acción</label>
                  <select
                    value={formAccionId}
                    onChange={(e) => setFormAccionId(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 appearance-none"
                  >
                    <option value="">Seleccionar acción...</option>
                    {acciones.map((a) => (
                      <option key={a.id} value={a.id}>{a.simbolo} - {a.nombre}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Cantidad</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={formCantidad}
                      onChange={(e) => setFormCantidad(e.target.value)}
                      placeholder="Ej: 100"
                      className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Precio Unitario</label>
                    <input
                      type="number"
                      min="0.0001"
                      step="0.0001"
                      value={formPrecio}
                      onChange={(e) => setFormPrecio(e.target.value)}
                      placeholder="Ej: 125.5050"
                      className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={agregarAlCarrito}
                  className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-slate-200 border border-slate-700 font-semibold text-xs py-2.5 rounded-xl transition-all"
                >
                  <Plus size={14} className="text-emerald-400" /> Agregar a la lista
                </button>

                <div className="border-t border-slate-800 pt-4 space-y-4">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Fecha</label>
                    <input
                      type="date"
                      value={formFecha}
                      onChange={(e) => setFormFecha(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Perfil de Comisiones</label>
                    <select
                      value={formPerfilId}
                      onChange={(e) => setFormPerfilId(e.target.value ? Number(e.target.value) : '')}
                      className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 appearance-none"
                    >
                      <option value="">Sin perfil</option>
                      {perfiles.map((p) => (
                        <option key={p.id} value={p.id}>{p.nombre}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="md:col-span-3 flex flex-col min-h-0">
                <div className="flex items-center gap-2 pb-2">
                  <ShoppingCart size={14} className="text-emerald-400" />
                  <span className="text-xs font-semibold text-white uppercase tracking-wider">Lista de Compra</span>
                  <span className="text-xs text-slate-500 font-mono ml-auto">{carrito.length} {carrito.length === 1 ? 'ítem' : 'ítems'}</span>
                </div>

                <div className="max-h-64 overflow-y-auto space-y-2 pr-1 flex-1">
                  {carrito.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                      Aún no has agregado acciones. Usa el formulario de la izquierda.
                    </div>
                  ) : (
                    carrito.map((item, idx) => {
                      const moneda = item.accion?.moneda?.moneda || 'Bs.';
                      return (
                        <div key={idx} className="bg-slate-900/70 border border-slate-800 rounded-xl px-3.5 py-3 flex items-center gap-3">
                          <span className="font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-[11px] font-mono shrink-0">
                            {item.accion?.simbolo}
                          </span>
                          <div className="text-[11px] text-slate-400 leading-tight min-w-0">
                            <div>
                              <span className="text-white font-semibold font-mono">{item.cantidad.toLocaleString()}</span> acciones
                            </div>
                            <div className="font-mono">{moneda} {item.precio.toFixed(4)} / acción</div>
                          </div>
                          <div className="ml-auto flex items-center gap-2 shrink-0">
                            <span className="font-mono font-bold text-emerald-300 text-sm">
                              {moneda} {fmtMoneda(item.cantidad * item.precio)}
                            </span>
                            <button
                              onClick={() => quitarDelCarrito(idx)}
                              className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors"
                              title="Quitar de la lista"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {carrito.length > 0 && (
                  <div className="border-t border-slate-800 pt-3 mt-3 space-y-1.5">
                    {totalesPorMoneda.map(([moneda, total]) => (
                      <div key={moneda} className="flex justify-between text-xs">
                        <span className="text-slate-400">Subtotal ({moneda})</span>
                        <span className="font-mono font-bold text-white">{moneda} {fmtMoneda(total)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm pt-1.5 border-t border-slate-800/60">
                      <span className="text-slate-300 font-semibold">Total</span>
                      <div className="flex gap-2.5">
                        {totalesPorMoneda.map(([moneda, total]) => (
                          <span key={moneda} className="font-mono font-bold text-emerald-300">
                            {moneda} {fmtMoneda(total)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {formError && (
                  <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg mt-3">{formError}</div>
                )}

                <button
                  type="button"
                  disabled={enviando || carrito.length === 0}
                  onClick={confirmarCompra}
                  className="w-full mt-3 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {enviando ? 'Registrando compras...' : `Comprar${carrito.length > 0 ? ` (${carrito.length} ${carrito.length === 1 ? 'ítem' : 'ítems'})` : ''}`}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {modalVenta && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          style={{ background: 'rgba(11, 17, 32, 0.85)' }}
          onClick={() => setModalVenta(null)}
        >
          <div
            className="rounded-2xl p-5 sm:p-7 w-full max-w-md space-y-5 border border-slate-700/80 shadow-2xl my-auto"
            style={{ background: 'rgba(15, 23, 42, 0.95)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400">
                  <ArrowLeftRight size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white leading-tight">Registrar Venta</h2>
                  <p className="text-xs text-slate-400">
                    {modalVenta.accion?.simbolo} — Disponible: {modalVenta.cantidad}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalVenta(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl bg-slate-900 border border-slate-800 transition-colors shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleVenta} className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Cantidad a Vender</label>
                <input
                  type="number"
                  min="1"
                  max={modalVenta.cantidad}
                  step="1"
                  value={formVentaCantidad}
                  onChange={(e) => setFormVentaCantidad(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Precio Venta (Bs.)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formVentaPrecio}
                  onChange={(e) => setFormVentaPrecio(e.target.value)}
                  placeholder="Ej: 150.00"
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Fecha</label>
                <input
                  type="date"
                  value={formVentaFecha}
                  onChange={(e) => setFormVentaFecha(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              {formVentaError && (
                <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg">{formVentaError}</div>
              )}

              <button
                type="submit"
                disabled={enviandoVenta}
                className="w-full bg-rose-600 hover:bg-rose-500 active:scale-[0.98] text-white font-bold text-xs py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {enviandoVenta ? 'Procesando...' : 'Registrar Venta'}
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}

      {modalDividendo && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          style={{ background: 'rgba(11, 17, 32, 0.85)' }}
          onClick={() => setModalDividendo(false)}
        >
          <div
            className="rounded-2xl p-5 sm:p-7 w-full max-w-md space-y-5 border border-slate-700/80 shadow-2xl my-auto"
            style={{ background: 'rgba(15, 23, 42, 0.95)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                  <Coins size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white leading-tight">Emitir Dividendo</h2>
                  <p className="text-xs text-slate-400">Emisión de acciones nuevas</p>
                </div>
              </div>
              <button
                onClick={() => setModalDividendo(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl bg-slate-900 border border-slate-800 transition-colors shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Acción</label>
                <select
                  value={divAccionId}
                  onChange={(e) => setDivAccionId(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 appearance-none"
                >
                  <option value="">Seleccionar acción...</option>
                  {acciones.map((a) => (
                    <option key={a.id} value={a.id}>{a.simbolo} - {a.nombre}</option>
                  ))}
                </select>
                {tenenciaGlobal > 0 && (
                  <p className="text-[11px] text-slate-500 mt-1.5">Posees {tenenciaGlobal.toLocaleString()} acciones de esta empresa</p>
                )}
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Costo por Acción Nueva (Bs.)</label>
                <input
                  type="number"
                  min="0.0001"
                  step="0.0001"
                  value={divCosto}
                  onChange={(e) => setDivCosto(e.target.value)}
                  placeholder="Ej: 125.5050"
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Fecha de Emisión</label>
                <input
                  type="date"
                  value={divFecha}
                  onChange={(e) => setDivFecha(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Forma de Expresar las Nuevas Acciones</label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'cantidad', label: 'Cantidad' },
                    { id: 'proporcion', label: 'Proporción' },
                    { id: 'porcentaje', label: 'Porcentaje' }
                  ] as const).map((op) => (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => setDivForma(op.id)}
                      className={`px-2 py-2 rounded-xl border text-[11px] font-semibold transition-all ${
                        divForma === op.id
                          ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                          : 'bg-slate-900 border-slate-700/80 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                      }`}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
              </div>

              {divForma === 'cantidad' && (
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Nuevas Acciones a Emitir</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={divCantidad}
                    onChange={(e) => setDivCantidad(e.target.value)}
                    placeholder="Ej: 100"
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              )}

              {divForma === 'proporcion' && (
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Proporción (1 acción nueva por cada...)</label>
                  <div className="flex items-center gap-2.5">
                    <div className="bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white shrink-0">1</div>
                    <span className="text-slate-500 font-mono text-sm">/</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={divDenominador}
                      onChange={(e) => setDivDenominador(e.target.value)}
                      placeholder="52"
                      className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">Ej: 1/52 → 1 acción nueva por cada 52 que poseas</p>
                </div>
              )}

              {divForma === 'porcentaje' && (
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Porcentaje de las Acciones Poseídas</label>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={divPorcentaje}
                      onChange={(e) => setDivPorcentaje(e.target.value)}
                      placeholder="5"
                      className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                    />
                    <span className="text-slate-400 font-mono text-sm shrink-0">%</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">Ej: 5% de tu tenencia actual</p>
                </div>
              )}

              {nuevasAcciones !== null && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-3.5 py-2.5 text-xs space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>Acciones nuevas</span>
                    <span className="font-mono font-bold text-amber-300">{nuevasAcciones.toLocaleString()}</span>
                  </div>
                  {parseFloat(divCosto) > 0 && (
                    <div className="flex justify-between text-slate-300">
                      <span>Costo total</span>
                      <span className="font-mono font-bold text-amber-300">
                        Bs. {(nuevasAcciones * parseFloat(divCosto)).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {divError && (
                <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg">{divError}</div>
              )}

              <button
                type="button"
                disabled={enviandoDividendo}
                onClick={handleEmitirDividendo}
                className="w-full bg-amber-600 hover:bg-amber-500 active:scale-[0.98] text-white font-bold text-xs py-3 rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {enviandoDividendo ? 'Emitiendo...' : 'Emitir Dividendo'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {resultadoDividendo && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          style={{ background: 'rgba(11, 17, 32, 0.85)' }}
          onClick={() => setResultadoDividendo(null)}
        >
          <div
            className="rounded-2xl p-5 sm:p-7 w-full max-w-md space-y-5 border border-slate-700/80 shadow-2xl my-auto"
            style={{ background: 'rgba(15, 23, 42, 0.95)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
                  <Coins size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white leading-tight">Dividendo Emitido</h2>
                  <p className="text-xs text-slate-400">Acciones nuevas registradas</p>
                </div>
              </div>
              <button
                onClick={() => setResultadoDividendo(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl bg-slate-900 border border-slate-800 transition-colors shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Total de acciones nuevas</span>
              <span className="font-mono font-bold text-emerald-300 text-lg">
                {resultadoDividendo.cantidadTotal.toLocaleString()}
              </span>
            </div>

            {(resultadoDividendo.porUsuario?.length || 0) > 1 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Desglose por usuario</p>
                {resultadoDividendo.porUsuario.map((pu: any) => {
                  const nombre = nombresUsuarios.find((u: any) => u.id === pu.usuarioId)?.nombre || `Usuario ${pu.usuarioId}`;
                  return (
                    <div key={pu.usuarioId} className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5">
                      <span className="text-xs text-slate-300">{nombre}</span>
                      <span className="font-mono font-bold text-emerald-300">+{pu.cantidad.toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => setResultadoDividendo(null)}
              className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs py-3 rounded-xl transition-all"
            >
              Entendido
            </button>
          </div>
        </div>,
        document.body
      )}

      {modalFactura && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          style={{ background: 'rgba(11, 17, 32, 0.85)' }}
          onClick={() => { setModalFactura(null); setTransaccionesItem([]); }}
        >
          <div
            className="rounded-2xl p-5 sm:p-7 w-full max-w-2xl space-y-5 border border-slate-700/80 shadow-2xl my-auto"
            style={{ background: 'rgba(15, 23, 42, 0.95)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
                  <FileText size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white leading-tight">
                    Factura — {modalFactura.accion?.simbolo}
                  </h2>
                  <p className="text-xs text-slate-400">Historial de transacciones</p>
                </div>
              </div>
              <button
                onClick={() => { setModalFactura(null); setTransaccionesItem([]); }}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl bg-slate-900 border border-slate-800 transition-colors shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            {cargandoFactura ? (
              <div className="p-8 text-center text-slate-500 text-xs animate-pulse">Cargando transacciones...</div>
            ) : transaccionesItem.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">Sin transacciones registradas</div>
            ) : (
              <div className="max-h-80 overflow-y-auto space-y-3 pr-1">
                {transaccionesItem.map((t: any) => {
                  const totalBruto = t.cantidad * t.precioUnitario;
                  const adicionales = t.adicionales || [];
                  const totalAdicionales = adicionales.reduce((acc: number, ad: any) => acc + ad.montoCalculado, 0);
                  const totalGasto = totalBruto + totalAdicionales;
                  const esCompra = t.tipo === 'COMPRA';
                  return (
                    <div key={t.id} className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-300 text-[11px]">{t.fecha}</span>
                          <span className={`px-2 py-0.5 rounded-md font-semibold text-[10px] ${
                            esCompra
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}>
                            {esCompra ? 'COMPRA' : 'VENTA'}
                          </span>
                        </div>
                        <span className="font-mono text-slate-400 text-xs">
                          {t.cantidad.toLocaleString()} x Bs. {t.precioUnitario.toFixed(2)}
                        </span>
                      </div>

                      <div className="border-t border-slate-800/60 pt-2.5 space-y-1 text-[11px]">
                        <div className="flex justify-between text-slate-400">
                          <span>Subtotal operación</span>
                          <span className="font-mono">Bs. {totalBruto.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>

                        {adicionales.length === 0 ? (
                          <div className="flex justify-between text-slate-500">
                            <span>Sin comisiones</span>
                          </div>
                        ) : (
                          adicionales.map((ad: any) => (
                            <div key={ad.id} className="flex justify-between text-slate-400">
                              <span>
                                {ad.nombre}{' '}
                                <span className="text-slate-500">
                                  ({ad.tipo_calculo === 'PORCENTAJE' ? `${ad.valor}%` : `Bs. ${ad.valor}`})
                                </span>
                              </span>
                              <span className="font-mono text-amber-400">Bs. {ad.montoCalculado.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                          ))
                        )}

                        <div className="flex justify-between text-amber-400 font-semibold pt-1.5 mt-1 border-t border-slate-800/60">
                          <span>Adicionales (total)</span>
                          <span className="font-mono">Bs. {totalAdicionales.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>

                        <div className="flex justify-between text-white font-bold pt-1.5 border-t border-slate-800/60">
                          <span>Total</span>
                          <span className="font-mono">Bs. {totalGasto.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
