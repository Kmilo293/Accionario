import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, TrendingUp, BarChart2, Info } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';

export type Timeframe = '1M' | '3M' | '6M' | '1Y';

interface HistorialPrecioItem {
  fecha: string;
  precioCierre: number;
}

interface AccionDetalle {
  id: number;
  simbolo: string;
  nombre: string;
  sector: string;
  descripcion: string;
  moneda?: {
    moneda: string;
  };
}

interface GraficoHistoricoModalProps {
  accion: AccionDetalle;
  onClose: () => void;
}

interface ChartSVGProps {
  data: { fecha: string; fechaCorta: string; precio: number }[];
  w: number;
  h: number;
  activeIdx: number | null;
}

const dotDefault = { r: 2, fill: '#34d399', stroke: 'none' };

const ChartSVG = React.memo<ChartSVGProps>(({ data, w, h, activeIdx }) => (
  <AreaChart width={w} height={h} data={data} margin={{ top: 16, right: 16, left: 0, bottom: 8 }}>
    <defs>
      <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
      </linearGradient>
    </defs>
    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.4} />
    <XAxis
      dataKey="fechaCorta"
      stroke="#64748b"
      fontSize={11}
      tickLine={false}
      axisLine={false}
      interval="preserveStartEnd"
      minTickGap={40}
    />
    <YAxis
      stroke="#64748b"
      fontSize={11}
      tickLine={false}
      axisLine={false}
      domain={['auto', 'auto']}
      tickFormatter={(v) => `Bs.${v}`}
      width={60}
      minTickGap={30}
    />
    <Area
      type="linear"
      dataKey="precio"
      stroke="#10b981"
      strokeWidth={2}
      fill="url(#areaGradient)"
      fillOpacity={1}
      isAnimationActive={false}
      dot={(props: any) => {
        const { index, cx, cy, key } = props;
        if (index === activeIdx) {
          return <circle key={key || index} cx={cx} cy={cy} r={4.5} fill="#f1f5f9" stroke="#10b981" strokeWidth={2} />;
        }
        const { r, fill, stroke } = dotDefault;
        return <circle key={key || index} cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} />;
      }}
    />
  </AreaChart>
));

ChartSVG.displayName = 'ChartSVG';

interface ChartAreaProps {
  datosGrafico: { fecha: string; fechaCorta: string; precio: number }[];
  monedaSimbolo: string;
}

const ChartArea = React.memo<ChartAreaProps>(({ datosGrafico, monedaSimbolo }) => {
  const contRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = contRef.current;
    if (!el) return;
    let rafId: number;

    const update = (w: number, h: number) => {
      setSize((prev) => {
        if (Math.abs(prev.w - w) < 1 && Math.abs(prev.h - h) < 1) return prev;
        return { w: Math.round(w), h: Math.round(h) };
      });
    };

    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const { width, height } = e.contentRect;
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => update(width, height));
      }
    });

    ro.observe(el);
    const cr = el.getBoundingClientRect();
    update(cr.width, cr.height);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, []);

  const [tooltip, setTooltip] = useState<{ x: number; item: typeof datosGrafico[number] } | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const lastMoveRef = useRef(0);

  const handleMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const now = performance.now();
    if (now - lastMoveRef.current < 33) return;
    lastMoveRef.current = now;

    const rect = e.currentTarget.getBoundingClientRect();
    const plotLeft = 60;
    const plotWidth = rect.width - plotLeft - 16;
    const x = e.clientX - rect.left;
    const ratio = plotWidth > 0 ? (x - plotLeft) / plotWidth : 0;
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    const i = Math.round(clampedRatio * (datosGrafico.length - 1));
    const clamped = Math.max(0, Math.min(datosGrafico.length - 1, i));

    setActiveIdx(clamped);

    const dataX = datosGrafico.length > 1
      ? plotLeft + (clamped / (datosGrafico.length - 1)) * plotWidth
      : plotLeft;

    setTooltip({ x: dataX, item: datosGrafico[clamped] });
  }, [datosGrafico]);

  const handleLeave = useCallback(() => { setTooltip(null); setActiveIdx(null); }, []);

  if (!size.w || !size.h) {
    return <div ref={contRef} className="w-full h-full" />;
  }

  return (
    <div ref={contRef} className="w-full h-full">
      <div style={{ position: 'relative', width: size.w, height: size.h }}>
        <ChartSVG data={datosGrafico} w={size.w} h={size.h} activeIdx={activeIdx} />

        <div
          style={{ position: 'absolute', inset: 0, cursor: 'crosshair' }}
          onMouseMove={handleMove}
          onMouseLeave={handleLeave}
        />

        {tooltip && (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <div
              style={{
                position: 'absolute', left: tooltip.x, top: 0, bottom: 0,
                width: 1, background: '#10b981', opacity: 0.3
              }}
            />
            <div
              className="bg-slate-900 border border-slate-700 px-2.5 py-2 rounded-xl shadow-xl font-mono text-xs space-y-0.5"
              style={{
                position: 'absolute',
                left: tooltip.x,
                top: 8,
                transform: tooltip.x > size.w - 150 ? 'translateX(-100%)' : undefined
              }}
            >
              <div className="text-slate-400">{tooltip.item.fecha}</div>
              <div className="text-emerald-400 font-bold">{monedaSimbolo} {tooltip.item.precio.toFixed(2)}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

ChartArea.displayName = 'ChartArea';

interface HistorialListProps {
  historialRaw: HistorialPrecioItem[];
  monedaSimbolo: string;
}

const HistorialList = React.memo<HistorialListProps>(({ historialRaw, monedaSimbolo }) => {
  return (
    <div className="space-y-2 pt-1">
      <div className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
        <BarChart2 size={14} className="text-emerald-400" /> Cierres Filtrados ({historialRaw.length})
      </div>
      <div className="max-h-28 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/60 p-2 space-y-1">
        {historialRaw.slice().reverse().map((item, idx) => (
          <div key={idx} className="flex justify-between items-center text-xs px-3 py-1.5 rounded-lg hover:bg-slate-800/50">
            <span className="font-mono text-slate-400">{item.fecha}</span>
            <span className="font-mono text-emerald-400 font-semibold">{monedaSimbolo} {item.precioCierre.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
});

HistorialList.displayName = 'HistorialList';



export const GraficoHistoricoModal: React.FC<GraficoHistoricoModalProps> = ({ accion, onClose }) => {
  const [timeframe, setTimeframe] = useState<Timeframe>('1Y');
  const [historialRaw, setHistorialRaw] = useState<HistorialPrecioItem[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const overlayRef = useRef<HTMLDivElement>(null);
  const chartBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      if (chartBoxRef.current) chartBoxRef.current.style.pointerEvents = 'none';
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (chartBoxRef.current) chartBoxRef.current.style.pointerEvents = 'auto';
      }, 200);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      clearTimeout(timer);
      if (chartBoxRef.current) chartBoxRef.current.style.pointerEvents = 'auto';
    };
  }, []);

  useEffect(() => {
    let cancelado = false;
    const cargarHistorial = async () => {
      setCargandoHistorial(true);
      let dias = 365;
      if (timeframe === '1M') dias = 30;
      else if (timeframe === '3M') dias = 90;
      else if (timeframe === '6M') dias = 180;
      else if (timeframe === '1Y') dias = 365;

      try {
        if (window.api?.acciones?.obtenerHistorialPrecios) {
          const res = await window.api.acciones.obtenerHistorialPrecios({
            accionId: accion.id,
            dias
          });
          if (!cancelado) {
            setHistorialRaw(res || []);
          }
        }
      } catch (err) {
        console.error('Error al obtener historial optimizado:', err);
      } finally {
        if (!cancelado) setCargandoHistorial(false);
      }
    };

    cargarHistorial();
    return () => { cancelado = true; };
  }, [accion.id, timeframe]);

  const datosGrafico = useMemo(() => {
    const data = historialRaw.map((item) => {
      const parts = item.fecha.split('-');
      let fechaCorta = item.fecha;
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        fechaCorta = d.toLocaleDateString('es-VE', {
          day: 'numeric',
          month: 'short',
          year: timeframe === '1Y' ? '2-digit' : undefined
        });
      }

      return {
        fecha: item.fecha,
        fechaCorta,
        precio: item.precioCierre
      };
    });

    return data;
  }, [historialRaw, timeframe]);

  const precioInicial = datosGrafico[0]?.precio || 0;
  const precioFinal = datosGrafico[datosGrafico.length - 1]?.precio || 0;
  const variacion = precioFinal - precioInicial;
  const porcentaje = precioInicial > 0 ? (variacion / precioInicial) * 100 : 0;
  const esPositivo = variacion >= 0;

  const monedaSimbolo = accion.moneda?.moneda || 'Bs.';

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      style={{ background: 'rgba(11, 17, 32, 0.85)', willChange: 'scroll-position' }}
    >
      <div
        className="rounded-2xl p-5 sm:p-7 w-full max-w-3xl space-y-5 border border-slate-700/80 shadow-2xl my-auto"
        style={{ background: 'rgba(15, 23, 42, 0.95)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
              {accion.simbolo}
            </span>
            <div>
              <h2 className="text-lg font-bold text-white leading-tight">{accion.nombre}</h2>
              <p className="text-xs text-slate-400">{accion.sector} • {accion.descripcion}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="self-end sm:self-auto text-slate-400 hover:text-white p-1.5 rounded-xl bg-slate-900 border border-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Último Precio Registrado</div>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold font-mono text-white tracking-tight">
                {monedaSimbolo} {precioFinal.toFixed(2)}
              </span>
              {datosGrafico.length > 1 && (
                <span
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md flex items-center gap-1 border ${
                    esPositivo
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  }`}
                >
                  <TrendingUp size={12} className={esPositivo ? '' : 'rotate-180'} />
                  {esPositivo ? '+' : ''}
                  {variacion.toFixed(2)} ({porcentaje.toFixed(2)}%)
                </span>
              )}
            </div>
          </div>

          <div className="flex bg-slate-900/90 border border-slate-800 p-1 rounded-xl gap-1">
            {(['1M', '3M', '6M', '1Y'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  timeframe === tf
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {tf === '1M' ? 'Mensual' : tf === '3M' ? 'Trimestral' : tf === '6M' ? 'Semestral' : 'Anual'}
              </button>
            ))}
          </div>
        </div>

        <div
          ref={chartBoxRef}
          className="bg-slate-950/60 border border-slate-800/80 rounded-2xl h-64 sm:h-72"
          style={{ contain: 'content', willChange: 'transform', transform: 'translateZ(0)' }}
        >
          {cargandoHistorial ? (
            <div className="flex items-center justify-center h-full text-center text-slate-500 text-xs animate-pulse">Cargando rango histórico desde SQLite...</div>
          ) : datosGrafico.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-2 py-8">
              <Info size={28} className="text-slate-500 mx-auto" />
              <div className="text-slate-300 font-semibold text-sm">Sin registros para este rango ({timeframe})</div>
              <p className="text-slate-500 text-xs max-w-xs mx-auto">
                Utiliza la opción <span className="text-blue-400 font-medium">+ Precio Cierre</span> en la tarjeta para registrar nuevos cierres.
              </p>
            </div>
          ) : (
            <ChartArea datosGrafico={datosGrafico} monedaSimbolo={monedaSimbolo} />
          )}
        </div>

        {historialRaw.length > 0 && (
          <HistorialList historialRaw={historialRaw} monedaSimbolo={monedaSimbolo} />
        )}
      </div>
    </div>,
    document.body
  );
};
