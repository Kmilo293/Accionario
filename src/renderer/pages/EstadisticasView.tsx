import React, { useEffect, useState } from 'react';
import { Briefcase, TrendingUp, DollarSign, RefreshCw, PieChart } from 'lucide-react';
import { KpiCard } from '../components/KpiCard';

interface EstadisticasViewProps {
  usuarioId: number;
}

export const EstadisticasView: React.FC<EstadisticasViewProps> = ({ usuarioId }) => {
  const [totales, setTotales] = useState<any>(null);
  const [patrimonio, setPatrimonio] = useState<any>(null);
  const [empresasCartera, setEmpresasCartera] = useState(0);
  const [totalAcciones, setTotalAcciones] = useState(0);
  const [cargando, setCargando] = useState(true);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      if (window.api) {
        const [tot, pat, empresas, totalAcc] = await Promise.all([
          window.api.inventario.obtenerTotalesInvertidos(usuarioId),
          window.api.inventario.obtenerPatrimonioActual(usuarioId),
          window.api.inventario.obtenerEmpresasEnCartera(usuarioId),
          window.api.inventario.obtenerTotalAcciones(usuarioId)
        ]);
        setTotales(tot);
        setPatrimonio(pat);
        setEmpresasCartera(empresas || 0);
        setTotalAcciones(totalAcc || 0);
      }
    } catch (error) {
      console.error('Error cargando datos:', error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [usuarioId]);

  const totalInvertidoVistaBs = totales?.totalMoneda1 ?? 0;
  const sinTasaVistaBs = totales?.sinTasa1 ?? false;

  const totalInvertidoVistaUsd = totales?.totalMoneda2 ?? 0;
  const sinTasaVistaUsd = totales?.sinTasa2 ?? false;

  const patrimonioBs = patrimonio?.patrimonioBs ?? 0;
  const patrimonioUsd = patrimonio?.patrimonioUsd ?? 0;
  const sinTasaPatrimonioBs = patrimonio?.sinTasaBs ?? false;
  const sinTasaPatrimonioUsd = patrimonio?.sinTasaUsd ?? false;

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 md:space-y-7 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <Briefcase size={22} />
            </div>
            Estadísticas
          </h1>
          <p className="text-slate-400 text-xs mt-1">Resumen de tenencia de activos e inventario en cartera</p>
        </div>
        <button
          onClick={cargarDatos}
          className="flex items-center gap-2 bg-slate-850 hover:bg-slate-800 active:scale-95 text-slate-300 hover:text-white px-4 py-2.5 rounded-xl border border-slate-750/80 transition-all text-xs font-medium shadow-sm"
        >
          <RefreshCw size={14} className={cargando ? 'animate-spin text-emerald-400' : 'text-slate-400'} /> Actualizar
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
        <KpiCard
          className="order-1 lg:order-none"
          titulo="Total Invertido (Bs.)"
          valor={
            sinTasaVistaBs
              ? '—'
              : `Bs. ${totalInvertidoVistaBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
          }
          icon={DollarSign}
          colorVariant="emerald"
        />

        <KpiCard
          className="order-2 lg:order-none"
          titulo="Total Invertido (USD)"
          valor={
            sinTasaVistaUsd
              ? '—'
              : `$ ${totalInvertidoVistaUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
          }
          icon={DollarSign}
          colorVariant="amber"
        />

        <KpiCard
          className="order-5 lg:order-none"
          titulo="Empresas en Cartera"
          valor={
            <>
              {empresasCartera} <span className="text-xs text-slate-400 font-sans font-normal">Empresas</span>
            </>
          }
          icon={PieChart}
          colorVariant="purple"
        />

        <KpiCard
          className="order-3 lg:order-none"
          titulo="Patrimonio Actual (Bs.)"
          valor={
            sinTasaPatrimonioBs
              ? '—'
              : `Bs. ${patrimonioBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
          }
          icon={TrendingUp}
          colorVariant="blue"
        />

        <KpiCard
          className="order-4 lg:order-none"
          titulo="Patrimonio Actual (USD)"
          valor={
            sinTasaPatrimonioUsd
              ? '—'
              : `$ ${patrimonioUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
          }
          icon={TrendingUp}
          colorVariant="blue"
        />


        <KpiCard
          className="order-6 lg:order-none"
          titulo="Total Acciones Poseídas"
          valor={
            <>
              {totalAcciones.toLocaleString()} <span className="text-xs text-slate-400 font-sans font-normal">Unidades</span>
            </>
          }
          icon={TrendingUp}
          colorVariant="blue"
        />
      </div>


    </div>
  );
};
