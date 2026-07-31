import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Layers, RefreshCw, Building2, TrendingUp, Plus, X, DollarSign, ArrowLeftRight, FileText } from 'lucide-react';

interface InventarioViewProps {
  usuarioId: number;
}

export const InventarioView: React.FC<InventarioViewProps> = ({ usuarioId }) => {
  const [inventario, setInventario] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [acciones, setAcciones] = useState<any[]>([]);
  const [enviando, setEnviando] = useState(false);

  const [formAccionId, setFormAccionId] = useState<number | ''>('');
  const [formCantidad, setFormCantidad] = useState('');
  const [formPrecio, setFormPrecio] = useState('');
  const [formFecha, setFormFecha] = useState(new Date().toISOString().split('T')[0]);
  const [formError, setFormError] = useState('');

  const [modalVenta, setModalVenta] = useState<any | null>(null);
  const [formVentaCantidad, setFormVentaCantidad] = useState('');
  const [formVentaPrecio, setFormVentaPrecio] = useState('');
  const [formVentaFecha, setFormVentaFecha] = useState('');
  const [formVentaError, setFormVentaError] = useState('');
  const [enviandoVenta, setEnviandoVenta] = useState(false);

  const [modalFactura, setModalFactura] = useState<any | null>(null);
  const [transaccionesItem, setTransaccionesItem] = useState<any[]>([]);
  const [cargandoFactura, setCargandoFactura] = useState(false);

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

  const abrirModal = async () => {
    setFormAccionId('');
    setFormCantidad('');
    setFormPrecio('');
    setFormFecha(new Date().toISOString().split('T')[0]);
    setFormError('');
    try {
      if (window.api?.acciones) {
        const data = await window.api.acciones.obtenerTodas();
        setAcciones(data || []);
      }
    } catch (err) {
      console.error('Error cargando acciones:', err);
    }
    setModalAbierto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formAccionId) { setFormError('Selecciona una acción'); return; }
    const cantidad = parseInt(formCantidad);
    if (!cantidad || cantidad <= 0) { setFormError('Cantidad inválida'); return; }
    const precio = parseFloat(formPrecio);
    if (!precio || precio <= 0) { setFormError('Precio inválido'); return; }
    if (!formFecha) { setFormError('Selecciona una fecha'); return; }

    setEnviando(true);
    try {
      const accion = acciones.find((a) => a.id === formAccionId);
      const monedaId = accion?.moneda?.id || 1;
      if (window.api?.transacciones) {
        await window.api.transacciones.registrar({
          accionId: formAccionId,
          tipo: 'COMPRA',
          fecha: formFecha,
          cantidad,
          precioUnitario: precio,
          monedaId,
          usuarioId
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
    setFormVentaFecha(new Date().toISOString().split('T')[0]);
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
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="p-4 font-semibold">Símbolo</th>
                  <th className="p-4 text-right font-semibold">Cantidad</th>
                  <th className="p-4 text-right font-semibold">Precio x Acción</th>
                  <th className="p-4 text-right font-semibold">Total</th>
                  <th className="p-4 text-right font-semibold">Última Transacción</th>
                  <th className="p-4 text-center font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {inventario.map((item) => {
                  const total = item.cantidad * item.precioCompraPromedio;
                  const moneda = item.accion?.moneda?.moneda || 'Bs.';
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-4">
                        <span className="font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-xs font-mono">
                          {item.accion?.simbolo}
                        </span>
                      </td>
                      <td className="p-4 text-right font-mono text-white">{item.cantidad.toLocaleString()}</td>
                      <td className="p-4 text-right font-mono text-slate-300">
                        {moneda} {item.precioCompraPromedio.toFixed(2)}
                      </td>
                      <td className="p-4 text-right font-mono text-emerald-400 font-bold">
                        {moneda} {total.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="p-4 text-right font-mono text-slate-400 text-xs">
                        {item.ultimaFecha || '-'}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => abrirVenta(item)}
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
                            title="Vender"
                          >
                            <ArrowLeftRight size={14} />
                          </button>
                          <button
                            onClick={() => abrirFactura(item)}
                            className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-500/10 hover:text-blue-300 transition-colors"
                            title="Ver Factura"
                          >
                            <FileText size={14} />
                          </button>
                        </div>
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
            className="rounded-2xl p-5 sm:p-7 w-full max-w-md space-y-5 border border-slate-700/80 shadow-2xl my-auto"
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
                  <p className="text-xs text-slate-400">Agregar acciones al inventario</p>
                </div>
              </div>
              <button
                onClick={() => setModalAbierto(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl bg-slate-900 border border-slate-800 transition-colors shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Precio Unitario (Bs.)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formPrecio}
                  onChange={(e) => setFormPrecio(e.target.value)}
                  placeholder="Ej: 125.50"
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Fecha</label>
                <input
                  type="date"
                  value={formFecha}
                  onChange={(e) => setFormFecha(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {formError && (
                <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg">{formError}</div>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {enviando ? 'Registrando...' : 'Registrar Compra'}
              </button>
            </form>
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
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-900 z-10">
                    <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider">
                      <th className="p-3 font-semibold">Fecha</th>
                      <th className="p-3 font-semibold">Tipo</th>
                      <th className="p-3 text-right font-semibold">Cantidad</th>
                      <th className="p-3 text-right font-semibold">Precio</th>
                      <th className="p-3 text-right font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {transaccionesItem.map((t: any) => {
                      const totalTx = t.cantidad * t.precioUnitario;
                      const esCompra = t.tipo === 'COMPRA';
                      return (
                        <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="p-3 font-mono text-slate-300">{t.fecha}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-md font-semibold ${
                              esCompra
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}>
                              {esCompra ? 'COMPRA' : 'VENTA'}
                            </span>
                          </td>
                          <td className="p-3 text-right font-mono text-white">{t.cantidad.toLocaleString()}</td>
                          <td className="p-3 text-right font-mono text-slate-300">Bs. {t.precioUnitario.toFixed(2)}</td>
                          <td className="p-3 text-right font-mono font-bold text-white">Bs. {totalTx.toLocaleString('es-VE', { minimumFractionDigits: 2 })}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
