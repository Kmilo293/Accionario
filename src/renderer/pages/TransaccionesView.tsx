import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, History, ChevronDown } from 'lucide-react';

interface TransaccionesViewProps {
  usuarioId: number;
}

const LIMITE_PAG = 50;

export const TransaccionesView: React.FC<TransaccionesViewProps> = ({ usuarioId }) => {
  const [transacciones, setTransacciones] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);

  const cargarPagina = async (offset: number) => {
    try {
      if (window.api) {
        return await window.api.transacciones.obtenerPorUsuario(usuarioId, { limit: LIMITE_PAG, offset });
      }
    } catch (err) {
      console.error('Error cargando datos de transacciones:', err);
    }
    return null;
  };

  //Primera página (reinicia el historial)
  const cargarPagina1 = async () => {
    setCargando(true);
    const res = await cargarPagina(0);
    setTransacciones(res?.items || []);
    setHasMore(res?.hasMore ?? false);
    setTotal(res?.total ?? 0);
    setCargando(false);
  };

  //Páginas siguientes: el offset es la cantidad ya cargada
  const cargarMas = async () => {
    if (!hasMore || cargandoMas) return;
    setCargandoMas(true);
    const res = await cargarPagina(transacciones.length);
    if (res) {
      setTransacciones((prev) => [...prev, ...(res.items || [])]);
      setHasMore(res.hasMore ?? false);
      setTotal(res.total ?? 0);
    }
    setCargandoMas(false);
  };

  useEffect(() => {
    cargarPagina1();
  }, [usuarioId]);

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 md:space-y-7 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="pb-2 border-b border-slate-800/60">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <div className="p-2 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
            <ArrowLeftRight size={22} />
          </div>
          Transacciones
        </h1>
        <p className="text-slate-400 text-xs mt-1">Módulo de compra/venta de valores y cálculo automático de comisiones</p>
      </div>

      {/* Historial de Transacciones */}
      <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/80">
          <div className="flex items-center gap-2">
            <History size={16} className="text-purple-400" />
            <h2 className="font-semibold text-white text-sm">Historial de Operaciones</h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">{total} Transacciones</span>
        </div>

        {cargando ? (
          <div className="p-12 text-center text-slate-500 text-sm animate-pulse">Cargando historial de operaciones...</div>
        ) : total === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">No se han registrado transacciones aún.</div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="p-4 font-semibold">Fecha</th>
                  <th className="p-4 font-semibold">Tipo</th>
                  <th className="p-4 font-semibold">Símbolo</th>
                  <th className="p-4 text-right font-semibold">Cant.</th>
                  <th className="p-4 text-right font-semibold">P. Unit.</th>
                  <th className="p-4 text-right font-semibold">Total Neto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {transacciones.map((tx) => {
                  return (
                    <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-4 font-mono text-slate-400 text-xs">{tx.fecha}</td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold font-mono border ${
                            tx.tipo === 'VENTA'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          }`}
                        >
                          {tx.tipo}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-white font-mono">{tx.accion?.simbolo}</td>
                      <td className="p-4 text-right font-mono text-slate-200">{tx.cantidad.toLocaleString()}</td>
                      <td className="p-4 text-right font-mono text-slate-300">
                        Bs. {tx.precioUnitario.toFixed(2)}
                      </td>
                      <td className={`p-4 text-right font-mono font-bold ${tx.tipo === 'VENTA' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        Bs. {tx.totalNeto.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {hasMore && (
            <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 flex items-center justify-center gap-3">
              <span className="text-[11px] text-slate-500 font-mono">
                Mostrando {transacciones.length} de {total}
              </span>
              <button
                type="button"
                onClick={cargarMas}
                disabled={cargandoMas}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 bg-slate-900/60 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronDown size={14} className={cargandoMas ? 'animate-bounce' : ''} />
                {cargandoMas ? 'Cargando...' : 'Cargar más'}
              </button>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  );
};
