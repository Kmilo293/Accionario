import React from 'react';
import { createPortal } from 'react-dom';
import { X, Building2, Info } from 'lucide-react';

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

interface AccionInfoModalProps {
  accion: AccionDetalle;
  onClose: () => void;
}

export const AccionInfoModal: React.FC<AccionInfoModalProps> = ({ accion, onClose }) => {
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      style={{ background: 'rgba(11, 17, 32, 0.85)', willChange: 'scroll-position' }}
      onClick={onClose}
    >
      <div
        className="rounded-2xl p-5 sm:p-7 w-full max-w-lg space-y-5 border border-slate-700/80 shadow-2xl my-auto"
        style={{ background: 'rgba(15, 23, 42, 0.95)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <Building2 size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white leading-tight">Detalle de Acción</h2>
              <p className="text-xs text-slate-400">Información completa del título</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-xl bg-slate-900 border border-slate-800 transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
              {accion.simbolo}
            </span>
            <span className="text-[11px] text-slate-400 bg-slate-800/80 border border-slate-700/50 px-2.5 py-0.5 rounded-full font-medium">
              {accion.sector}
            </span>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Nombre</div>
            <div className="text-sm font-semibold text-white">{accion.nombre}</div>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Moneda</div>
            <div className="text-sm font-mono text-white">{accion.moneda?.moneda || 'Bs.'}</div>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Descripción</div>
            <p className="text-sm text-slate-300 leading-relaxed">{accion.descripcion}</p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
