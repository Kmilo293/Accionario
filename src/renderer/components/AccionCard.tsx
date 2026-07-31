import React from 'react';
import { Plus, LineChart, Info } from 'lucide-react';

interface Accion {
  id: number;
  simbolo: string;
  nombre: string;
  sector: string;
  descripcion: string;
  moneda?: {
    moneda: string;
  };
}

interface AccionCardProps {
  accion: Accion;
  onRegistrarPrecio: (accion: Accion) => void;
  onVerGrafico: (accion: Accion) => void;
  onVerInfo: (accion: Accion) => void;
}

export const AccionCard: React.FC<AccionCardProps> = ({ accion, onVerGrafico, onVerInfo }) => {
  return (
    <div
      onClick={() => onVerGrafico(accion)}
      className="glass-card rounded-2xl p-5 flex flex-col justify-between border border-slate-800 hover:border-emerald-500/40 cursor-pointer transition-all duration-200 group"
    >
      <div>
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm font-bold font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20 group-hover:border-emerald-500/40 transition-colors">
            {accion.simbolo}
          </span>
          <span className="text-[11px] text-slate-400 bg-slate-800/80 border border-slate-700/50 px-2.5 py-0.5 rounded-full font-medium">
            {accion.sector}
          </span>
        </div>
        <h3 className="font-semibold text-white text-sm mb-1.5 line-clamp-1 group-hover:text-emerald-300 transition-colors">
          {accion.nombre}
        </h3>
        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">{accion.descripcion}</p>
      </div>

      <div className="pt-3 border-t border-slate-800/80 flex justify-between items-center text-xs text-slate-400">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onVerInfo(accion);
          }}
          className="flex items-center gap-1.5 text-slate-400 hover:text-slate-200 font-semibold transition active:scale-95 text-xs"
        >
          <Info size={14} /> Info
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onVerGrafico(accion);
          }}
          className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-semibold transition active:scale-95 text-xs"
        >
          <LineChart size={14} /> Ver Gráfico
        </button>
      </div>
    </div>
  );
};
