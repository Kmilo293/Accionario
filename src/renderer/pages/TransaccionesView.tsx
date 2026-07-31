import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, History } from 'lucide-react';

interface TransaccionesViewProps {
  usuarioId: number;
}

export const TransaccionesView: React.FC<TransaccionesViewProps> = ({ usuarioId }) => {
  const [transacciones, setTransacciones] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      if (window.api) {
        const txs = await window.api.transacciones.obtenerPorUsuario(usuarioId);
        setTransacciones(txs || []);
      }
    } catch (err) {
      console.error('Error cargando datos de transacciones:', err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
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
          <span className="text-xs text-slate-400 font-mono">{transacciones.length} Transacciones</span>
        </div>

        {cargando ? (
          <div className="p-12 text-center text-slate-500 text-sm animate-pulse">Cargando historial de operaciones...</div>
        ) : transacciones.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">No se han registrado transacciones aún.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="p-4 font-semibold">Fecha</th>
                  <th className="p-4 font-semibold">Tipo</th>
                  <th className="p-4 font-semibold">Símbolo</th>
                  <th className="p-4 text-right font-semibold">Cant.</th>
                  <th className="p-4 text-right font-semibold">P. Unit.</th>
                  <th className="p-4 text-right font-semibold">Total Bruto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {transacciones.map((tx) => {
                  const totalBruto = tx.cantidad * tx.precioUnitario;
                  return (
                    <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-4 font-mono text-slate-400 text-xs">{tx.fecha}</td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold font-mono border ${
                            tx.tipo === 'COMPRA'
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
                      <td className="p-4 text-right font-mono font-bold text-white">
                        Bs. {totalBruto.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
