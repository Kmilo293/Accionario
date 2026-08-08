import React, { useEffect, useState } from 'react';
import { Search, Building2, DollarSign, X, LayoutGrid, LineChart } from 'lucide-react';
import { AccionCard } from '../components/AccionCard';
import { GraficoHistoricoModal } from '../components/GraficoHistoricoModal';
import { AccionInfoModal } from '../components/AccionInfoModal';
import MiniGraficoAccion from '../components/MiniGraficoAccion';

type VistaMercado = 'tarjetas' | 'graficos';
type Timeframe = '1M' | '3M' | '6M' | '1Y';

const DIAS_TIMEFRAME: Record<Timeframe, number> = {
  '1M': 30,
  '3M': 90,
  '6M': 180,
  '1Y': 365
};

const NOMBRE_TIMEFRAME: Record<Timeframe, string> = {
  '1M': 'Mensual',
  '3M': 'Trimestral',
  '6M': 'Semestral',
  '1Y': 'Anual'
};

export const AccionesView: React.FC = () => {
  const [acciones, setAcciones] = useState<any[]>([]);
  const [historialGlobal, setHistorialGlobal] = useState<Map<number, { fecha: string; precioCierre: number }[]>>(new Map());
  const [vista, setVista] = useState<VistaMercado>('tarjetas');
  const [timeframe, setTimeframe] = useState<Timeframe>('1M');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [cargandoGraficos, setCargandoGraficos] = useState(false);
  const [modalPrecio, setModalPrecio] = useState<any | null>(null);
  const [accionSeleccionadaGrafico, setAccionSeleccionadaGrafico] = useState<any | null>(null);
  const [cargandoGrafico, setCargandoGrafico] = useState(false);
  const [accionSeleccionadaInfo, setAccionSeleccionadaInfo] = useState<any | null>(null);

  const cargarAcciones = async () => {
    setCargando(true);
    try {
      if (window.api?.acciones) {
        const data = await window.api.acciones.obtenerTodas();
        setAcciones(data || []);
      }
    } catch (error) {
      console.error('Error al cargar acciones:', error);
    } finally {
      setCargando(false);
    }
  };

  const cargarHistorialGlobal = async (tf: Timeframe) => {
    setCargandoGraficos(true);
    try {
      if (window.api?.acciones?.obtenerHistorialGlobal) {
        const data = await window.api.acciones.obtenerHistorialGlobal(DIAS_TIMEFRAME[tf]);
        const mapa = new Map<number, { fecha: string; precioCierre: number }[]>();
        (data || []).forEach((grupo: any) => mapa.set(grupo.accionId, grupo.historial || []));
        setHistorialGlobal(mapa);
      }
    } catch (error) {
      console.error('Error al cargar historial global:', error);
    } finally {
      setCargandoGraficos(false);
    }
  };

  useEffect(() => {
    cargarAcciones();
  }, []);

  useEffect(() => {
    if (vista === 'graficos') {
      cargarHistorialGlobal(timeframe);
    }
  }, [vista, timeframe]);

  const abrirGraficoHistorico = async (accion: any) => {
    setCargandoGrafico(true);
    try {
      if (window.api?.acciones) {
        const accionDetalle = await window.api.acciones.obtenerPorId(accion.id);
        setAccionSeleccionadaGrafico(accionDetalle || accion);
      } else {
        setAccionSeleccionadaGrafico(accion);
      }
    } catch (err) {
      console.error('Error obteniendo historial de la acción:', err);
      setAccionSeleccionadaGrafico(accion);
    } finally {
      setCargandoGrafico(false);
    }
  };

  const abrirInfoAccion = async (accion: any) => {
    try {
      if (window.api?.acciones) {
        const accionDetalle = await window.api.acciones.obtenerPorId(accion.id);
        setAccionSeleccionadaInfo(accionDetalle || accion);
      } else {
        setAccionSeleccionadaInfo(accion);
      }
    } catch (err) {
      console.error('Error obteniendo detalle de la acción:', err);
      setAccionSeleccionadaInfo(accion);
    }
  };

  const matchBusqueda = (a: any) =>
    a.simbolo.toLowerCase().includes(busqueda.toLowerCase()) ||
    a.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    a.sector.toLowerCase().includes(busqueda.toLowerCase());

  const accionesFiltradas = acciones.filter(matchBusqueda);

  const historialDe = (accionId: number) => historialGlobal.get(accionId) || [];

  const vistaBotones: { id: VistaMercado; label: string; icon: React.ElementType }[] = [
    { id: 'tarjetas', label: 'Info.', icon: LayoutGrid },
    { id: 'graficos', label: 'Gráficos', icon: LineChart }
  ];

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 md:space-y-7 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <Building2 size={22} />
            </div>
            Mercado de Acciones
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            {vista === 'tarjetas'
              ? 'Haz clic en una tarjeta para consultar el gráfico histórico de precios'
              : 'Gráficos de todas las acciones según el período seleccionado'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* View Toggle */}
          <div className="flex bg-slate-900/90 border border-slate-800 p-1 rounded-xl gap-1 self-start">
            {vistaBotones.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setVista(id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  vista === id
                    ? 'bg-blue-500 text-slate-950 shadow-md shadow-blue-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-3 text-slate-500" size={16} />
            <input
              type="text"
              placeholder="Buscar empresa, símbolo o sector..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 w-full sm:w-64 transition-all"
            />
            {busqueda && (
              <button
                onClick={() => setBusqueda('')}
                className="absolute right-3 top-3 text-slate-500 hover:text-slate-300"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {vista === 'graficos' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex bg-slate-900/90 border border-slate-800 p-1 rounded-xl gap-1">
            {(Object.keys(NOMBRE_TIMEFRAME) as Timeframe[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  timeframe === tf
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {NOMBRE_TIMEFRAME[tf]}
              </button>
            ))}
          </div>
          {!cargandoGraficos && (
            <span className="text-xs text-slate-500 font-medium">
              {accionesFiltradas.length} acciones
            </span>
          )}
        </div>
      )}

      {cargando ? (
        <div className="p-12 text-center text-slate-500 text-sm animate-pulse">Cargando catálogo de acciones...</div>
      ) : vista === 'tarjetas' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accionesFiltradas.map((accion) => (
            <AccionCard
              key={accion.id}
              accion={accion}
              onRegistrarPrecio={(acc) => setModalPrecio(acc)}
              onVerGrafico={(acc) => abrirGraficoHistorico(acc)}
              onVerInfo={(acc) => abrirInfoAccion(acc)}
            />
          ))}
        </div>
      ) : (
        <div>
          {cargandoGraficos ? (
            <div className="p-12 text-center text-slate-500 text-sm animate-pulse">Cargando gráficos de todas las acciones...</div>
          ) : accionesFiltradas.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">Sin resultados para la búsqueda</div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {accionesFiltradas.map((accion) => (
                <MiniGraficoAccion
                  key={accion.id}
                  simbolo={accion.simbolo}
                  nombre={accion.nombre}
                  sector={accion.sector}
                  monedaSimbolo={accion.moneda?.moneda ?? 'Bs.'}
                  datos={historialDe(accion.id)}
                  onClick={() => abrirGraficoHistorico(accion)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Gráfico Histórico */}
      {accionSeleccionadaGrafico && (
        <GraficoHistoricoModal
          accion={accionSeleccionadaGrafico}
          onClose={() => setAccionSeleccionadaGrafico(null)}
        />
      )}

      {/* Modal Info Acción */}
      {accionSeleccionadaInfo && (
        <AccionInfoModal
          accion={accionSeleccionadaInfo}
          onClose={() => setAccionSeleccionadaInfo(null)}
        />
      )}

      {/* Modal registrar precio cierre */}
      {modalPrecio && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-panel rounded-2xl p-6 w-full max-w-md space-y-5 border border-slate-700/80 shadow-2xl">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
                  <DollarSign size={18} />
                </div>
                Precio Cierre - <span className="font-mono text-emerald-400">{modalPrecio.simbolo}</span>
              </h2>
              <button
                onClick={() => setModalPrecio(null)}
                className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
