import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Circle, Loader2, RefreshCw, X, XCircle } from 'lucide-react';
import type { EstadoActualizacion } from '../../global';

const accionarioLogo = '/Accionario_logo.png';

/**
 * Modal de carga de la actualización de datos al abrir la app.
 *
 * Flujo:
 *   1. Al montar consulta el estado actual (scripts:estado) por si los scripts
 *      ya terminaron antes de que el renderer estuviera listo.
 *   2. Se suscribe al evento scripts:progreso que emite scripts.ts del proceso
 *      principal en cada cambio de estado de un script.
 *   3. Muestra un paso por script (pendiente -> ejecutando -> completado/error).
 *   4. Al terminar sin errores se auto-cierra a los 2.5s; si hubo error queda
 *      abierto con botón "Reintentar" que relanza scripts:ejecutar.
 *
 * Se monta por portal (document.body) para superponerse a cualquier vista,
 * incluida la pantalla de inicio de sesión.
 */
export const ScriptsUpdateModal: React.FC = () => {
  const [estado, setEstado] = useState<EstadoActualizacion | null>(null);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<number | null>(null);

  const agendarCierre = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setVisible(false), 2500);
  };

  useEffect(() => {
    let activo = true;

    // Estado inicial por si el renderer monta después de que los scripts corrieron
    window.api?.scripts?.obtenerEstado?.().then((e) => {
      if (!activo || !e) return;
      setEstado(e);
      setVisible(true);
      if (!e.ejecutando && !e.scripts.some((s) => s.estado === 'error')) {
        agendarCierre();
      }
    });

    // Progreso en vivo desde el proceso principal
    const unsubscribe = window.api?.scripts?.onProgreso?.((e) => {
      if (!activo) return;
      setEstado(e);
      setVisible(true);
      if (!e.ejecutando && !e.scripts.some((s) => s.estado === 'error')) {
        agendarCierre();
      }
    });

    return () => {
      activo = false;
      if (timerRef.current) window.clearTimeout(timerRef.current);
      unsubscribe?.();
    };
  }, []);

  // "Reintentar": restablece el estado visual a pendiente y relanza la secuencia
  const reiniciar = async () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setVisible(true);
    setEstado((prev) =>
      prev
        ? { ...prev, ejecutando: true, scripts: prev.scripts.map((s) => ({ ...s, estado: 'pendiente', detalle: undefined })) }
        : prev
    );
    await window.api?.scripts?.ejecutar?.();
  };

  if (!visible || !estado || !window.api?.scripts) return null;

  const enEjecucion = estado.ejecutando;
  const huboError = estado.scripts.some((s) => s.estado === 'error');
  const todosOk = estado.scripts.every((s) => s.estado === 'completado');

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md glass-panel rounded-2xl p-5 sm:p-6 shadow-2xl shadow-black/60 border border-white/10">
        <div className="flex items-center gap-3 mb-4">
          <img src={accionarioLogo} alt="Accionario" className="w-10 h-10 object-contain" />
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white tracking-tight">Actualización de datos</h2>
            <p className="text-[11px] text-slate-400">
              {enEjecucion ? 'Descargando información del mercado...' : todosOk ? 'Actualización completada' : 'Listo'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {estado.scripts.map((s) => (
            <div
              key={s.nombre}
              className={`flex items-start gap-3 p-3 rounded-xl border transition-colors ${
                s.estado === 'ejecutando'
                  ? 'bg-emerald-500/5 border-emerald-500/30'
                  : s.estado === 'error'
                    ? 'bg-rose-500/5 border-rose-500/30'
                    : s.estado === 'completado'
                      ? 'bg-slate-900/40 border-slate-800'
                      : 'bg-slate-900/20 border-slate-800/60'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {s.estado === 'pendiente' && <Circle size={15} className="text-slate-600" />}
                {s.estado === 'ejecutando' && <Loader2 size={15} className="text-emerald-400 animate-spin" />}
                {s.estado === 'completado' && <CheckCircle2 size={15} className="text-emerald-500" />}
                {s.estado === 'error' && <XCircle size={15} className="text-rose-500" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className={`text-xs font-semibold ${s.estado === 'error' ? 'text-rose-300' : 'text-white'}`}>
                  {s.nombre}
                </div>
                {s.estado === 'ejecutando' && (
                  <div className="text-[10px] text-emerald-400/80 mt-0.5 animate-pulse">Descargando...</div>
                )}
                {s.estado === 'completado' && s.detalle && (
                  <div className="text-[10px] text-slate-400 mt-0.5 truncate">{s.detalle}</div>
                )}
                {s.estado === 'error' && s.detalle && (
                  <div className="text-[10px] text-rose-400/80 mt-0.5 break-words">{s.detalle}</div>
                )}
              </div>
            </div>
          ))}
        </div>

        {!enEjecucion && (
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="text-[11px] font-medium text-slate-400">
              {todosOk ? 'Datos del mercado actualizados' : huboError ? 'Ocurrió un error al actualizar' : 'Listo'}
            </div>
            <div className="flex gap-2">
              {huboError && (
                <button
                  onClick={reiniciar}
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium px-3 py-1.5 rounded-lg border border-slate-700/60 transition-colors"
                >
                  <RefreshCw size={12} /> Reintentar
                </button>
              )}
              <button
                onClick={() => setVisible(false)}
                className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-colors"
              >
                <X size={12} /> Cerrar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
