import React, { useEffect, useState } from 'react';
import { Briefcase, TrendingUp, DollarSign, RefreshCw, PieChart } from 'lucide-react';
import { KpiCard } from '../components/KpiCard';

interface PortafolioViewProps {
  usuarioId: number;
}

export const PortafolioView: React.FC<PortafolioViewProps> = ({ usuarioId }) => {
  const [inventario, setInventario] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);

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

  const totalAcciones = inventario.reduce((acc, item) => acc + item.cantidad, 0);

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 md:space-y-7 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <Briefcase size={22} />
            </div>
            Mi Portafolio
          </h1>
          <p className="text-slate-400 text-xs mt-1">Resumen de tenencia de activos e inventario en cartera</p>
        </div>
        <button
          onClick={cargarInventario}
          className="flex items-center gap-2 bg-slate-850 hover:bg-slate-800 active:scale-95 text-slate-300 hover:text-white px-4 py-2.5 rounded-xl border border-slate-750/80 transition-all text-xs font-medium shadow-sm"
        >
          <RefreshCw size={14} className={cargando ? 'animate-spin text-emerald-400' : 'text-slate-400'} /> Actualizar
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <KpiCard
          titulo="Total Invertido (Costo)"
          valor={`Bs. ${totalInvertido.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={DollarSign}
          colorVariant="emerald"
        />

        <KpiCard
          titulo="Empresas en Cartera"
          valor={
            <>
              {inventario.length} <span className="text-xs text-slate-400 font-sans font-normal">Títulos</span>
            </>
          }
          icon={PieChart}
          colorVariant="blue"
        />

        <KpiCard
          titulo="Total Acciones Poseídas"
          valor={
            <>
              {totalAcciones.toLocaleString()} <span className="text-xs text-slate-400 font-sans font-normal">Unidades</span>
            </>
          }
          icon={TrendingUp}
          colorVariant="purple"
        />
      </div>


    </div>
  );
};
