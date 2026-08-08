import React, { useMemo } from 'react';

export interface MiniGraficoPunto {
  fecha: string;
  precioCierre: number;
}

interface MiniGraficoAccionProps {
  simbolo: string;
  nombre: string;
  sector: string;
  monedaSimbolo: string;
  datos: MiniGraficoPunto[];
  onClick?: () => void;
}

const W = 1000;
const H = 260;
const PAD = 8;

const MiniGraficoAccion: React.FC<MiniGraficoAccionProps> = ({ simbolo, nombre, sector, monedaSimbolo, datos, onClick }) => {
  const { line, area, color, precioFinal, pct } = useMemo(() => {
    if (datos.length < 2) {
      return { line: '', area: '', color: '#64748b', precioFinal: null, pct: null };
    }

    const valores = datos.map((d) => d.precioCierre);
    const min = Math.min(...valores);
    const max = Math.max(...valores);
    const span = max - min || 1;

    const pts = datos.map((d, i) => {
      const x = PAD + (i / (datos.length - 1)) * (W - PAD * 2);
      const y = H - PAD - ((d.precioCierre - min) / span) * (H - PAD * 2);
      return [x, y];
    });

    const lineStr = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
    const areaStr = `${lineStr}L${pts[pts.length - 1][0].toFixed(1)},${H}L${pts[0][0].toFixed(1)},${H}Z`;

    const ini = datos[0].precioCierre;
    const fin = datos[datos.length - 1].precioCierre;
    const p = ini > 0 ? ((fin - ini) / ini) * 100 : null;

    return {
      line: lineStr,
      area: areaStr,
      color: p != null && p >= 0 ? '#34d399' : '#fb7185',
      precioFinal: fin,
      pct: p
    };
  }, [datos]);

  const sinDatos = datos.length < 2;

  return (
    <button
      onClick={onClick}
      className="w-full text-left glass-card rounded-2xl p-4 sm:p-5 border border-slate-800 hover:border-emerald-500/40 transition-all duration-200 group flex flex-col gap-3 cursor-pointer active:scale-[0.99]"
    >
      <div className="flex flex-wrap sm:flex-nowrap sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-bold font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20 group-hover:border-emerald-500/40 transition-colors">
            {simbolo}
          </span>
          <span className="text-xs text-slate-400 truncate">{sector}</span>
        </div>

        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-semibold text-slate-200 truncate max-w-full hidden sm:block">{nombre}</span>
          {!sinDatos ? (
            <span className="font-mono text-lg font-bold text-white tabular-nums">
              {monedaSimbolo} {precioFinal!.toFixed(2)}
            </span>
          ) : (
            <span className="text-xs text-slate-500">Sin registros</span>
          )}
          {pct != null && (
            <span
              className={`text-xs font-mono font-bold px-2 py-1 rounded-md ${
                pct >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
              }`}
            >
              {pct >= 0 ? '+' : ''}
              {pct.toFixed(2)}%
            </span>
          )}
        </div>
      </div>

      <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2">
        {!sinDatos && (
          <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block">
            {area && <path d={area} fill={color} opacity={0.12} />}
            <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
    </button>
  );
};

export default MiniGraficoAccion;
