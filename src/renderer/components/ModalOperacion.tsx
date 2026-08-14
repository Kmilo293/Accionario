import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, DollarSign, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { errorMessage } from '../utils';

type TipoOperacion = 'COMPRA' | 'VENTA';

export interface ModalOperacionItem {
  accionId: number;
  cantidad: number;
  precioUnitario: number;
  monedaId: number;
}

export interface ModalOperacionConfirmarInput {
  items: ModalOperacionItem[];
  fecha: string;
  perfilTarifaId?: number;
}

interface ModalOperacionProps {
  abierto: boolean;
  tipo: TipoOperacion;
  usuarioId: number;
  onCerrar: () => void;
  onConfirmar?: (input: ModalOperacionConfirmarInput) => Promise<void>;
}

const fechaHoy = () => {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
};

export const ModalOperacion: React.FC<ModalOperacionProps> = ({
  abierto,
  tipo,
  usuarioId,
  onCerrar,
  onConfirmar
}) => {
  const [acciones, setAcciones] = useState<any[]>([]);
  const [perfiles, setPerfiles] = useState<any[]>([]);
  const [formAccionId, setFormAccionId] = useState<number | ''>('');
  const [formCantidad, setFormCantidad] = useState('');
  const [formPrecio, setFormPrecio] = useState('');
  const [formFecha, setFormFecha] = useState(fechaHoy());
  const [formPerfilId, setFormPerfilId] = useState<number | ''>('');
  const [formError, setFormError] = useState('');
  const [carrito, setCarrito] = useState<any[]>([]);
  const [enviando, setEnviando] = useState(false);

  const esCompra = tipo === 'COMPRA';

  const tema = esCompra
    ? {
        titulo: 'Registrar Compra',
        subtitulo: 'Agrega los ítems a la lista y compra todo junto',
        lista: 'Lista de Compra',
        accion: 'Comprar',
        accionProgreso: 'Registrando compras...',
        iconoBox: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
        focus: 'focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20',
        plusIcon: 'text-emerald-400',
        cartIcon: 'text-emerald-400',
        simbolo: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
        subtotal: 'text-emerald-300',
        total: 'text-emerald-300',
        boton: 'bg-emerald-600 hover:bg-emerald-500'
      }
    : {
        titulo: 'Registrar Venta',
        subtitulo: 'Agrega los ítems a la lista y vende todo junto',
        lista: 'Lista de Venta',
        accion: 'Vender',
        accionProgreso: 'Registrando ventas...',
        iconoBox: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
        focus: 'focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20',
        plusIcon: 'text-blue-400',
        cartIcon: 'text-blue-400',
        simbolo: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
        subtotal: 'text-blue-300',
        total: 'text-blue-300',
        boton: 'bg-blue-600 hover:bg-blue-500'
      };

  useEffect(() => {
    if (!abierto) return;
    setFormAccionId('');
    setFormCantidad('');
    setFormPrecio('');
    setFormFecha(fechaHoy());
    setFormPerfilId('');
    setFormError('');
    setCarrito([]);
    setEnviando(false);
    (async () => {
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
    })();
  }, [abierto, usuarioId]);

  const totalesPorMoneda = (() => {
    const map = new Map<string, number>();
    for (const item of carrito) {
      const moneda = item.accion?.moneda?.moneda || 'Bs.';
      map.set(moneda, (map.get(moneda) || 0) + item.cantidad * item.precio);
    }
    return Array.from(map.entries());
  })();

  const fmtMoneda = (v: number) => v.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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

  const confirmar = async () => {
    setFormError('');
    if (carrito.length === 0) { setFormError('Agrega al menos un ítem a la lista'); return; }
    if (!formFecha) { setFormError('Selecciona una fecha'); return; }
    if (!onConfirmar) return;

    setEnviando(true);
    try {
      const items: ModalOperacionItem[] = carrito.map((item) => ({
        accionId: item.accionId,
        cantidad: item.cantidad,
        precioUnitario: item.precio,
        monedaId: item.accion?.moneda?.id || 1
      }));

      await onConfirmar({
        items,
        fecha: formFecha,
        perfilTarifaId: formPerfilId ? Number(formPerfilId) : undefined
      });
      onCerrar();
    } catch (err: any) {
      setFormError(errorMessage(err));
    } finally {
      setEnviando(false);
    }
  };

  if (!abierto) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      style={{ background: 'rgba(11, 17, 32, 0.85)' }}
      onClick={onCerrar}
    >
      <div
        className="rounded-2xl p-5 sm:p-7 w-full max-w-3xl space-y-5 border border-slate-700/80 shadow-2xl my-auto"
        style={{ background: 'rgba(15, 23, 42, 0.95)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${tema.iconoBox}`}>
              <DollarSign size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white leading-tight">{tema.titulo}</h2>
              <p className="text-xs text-slate-400">{tema.subtitulo}</p>
            </div>
          </div>
          <button
            onClick={onCerrar}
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
                className={`w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none ${tema.focus} appearance-none`}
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
                  className={`w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none ${tema.focus}`}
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
                  className={`w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none ${tema.focus}`}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={agregarAlCarrito}
              className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-slate-200 border border-slate-700 font-semibold text-xs py-2.5 rounded-xl transition-all"
            >
              <Plus size={14} className={tema.plusIcon} /> Agregar a la lista
            </button>

            <div className="border-t border-slate-800 pt-4 space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Fecha</label>
                <input
                  type="date"
                  value={formFecha}
                  onChange={(e) => setFormFecha(e.target.value)}
                  className={`w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none ${tema.focus}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Perfil de Comisiones</label>
                <select
                  value={formPerfilId}
                  onChange={(e) => setFormPerfilId(e.target.value ? Number(e.target.value) : '')}
                  className={`w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none ${tema.focus} appearance-none`}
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
              <ShoppingCart size={14} className={tema.cartIcon} />
              <span className="text-xs font-semibold text-white uppercase tracking-wider">{tema.lista}</span>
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
                      <span className={`font-bold px-2.5 py-1 rounded-lg text-[11px] font-mono shrink-0 border ${tema.simbolo}`}>
                        {item.accion?.simbolo}
                      </span>
                      <div className="text-[11px] text-slate-400 leading-tight min-w-0">
                        <div>
                          <span className="text-white font-semibold font-mono">{item.cantidad.toLocaleString()}</span> acciones
                        </div>
                        <div className="font-mono">{moneda} {item.precio.toFixed(4)} / acción</div>
                      </div>
                      <div className="ml-auto flex items-center gap-2 shrink-0">
                        <span className={`font-mono font-bold text-sm ${tema.subtotal}`}>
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
                      <span key={moneda} className={`font-mono font-bold ${tema.total}`}>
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
              onClick={confirmar}
              className={`w-full mt-3 ${tema.boton} active:scale-[0.98] text-white font-bold text-xs py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {enviando ? tema.accionProgreso : `${tema.accion}${carrito.length > 0 ? ` (${carrito.length} ${carrito.length === 1 ? 'ítem' : 'ítems'})` : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
