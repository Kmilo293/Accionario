import React, { useEffect, useState } from 'react';
import { Settings, Percent, Plus, ShieldCheck, Tag, Trash2 } from 'lucide-react';

interface ConfiguracionViewProps {
  usuarioId: number;
}

export const ConfiguracionView: React.FC<ConfiguracionViewProps> = ({ usuarioId }) => {
  const [perfiles, setPerfiles] = useState<any[]>([]);
  const [tasas, setTasas] = useState<any[]>([]);
  const [nuevoPerfilNombre, setNuevoPerfilNombre] = useState('');

  // Regla de tarifa
  const [perfilSeleccionado, setPerfilSeleccionado] = useState<number | ''>('');
  const [nombreRegla, setNombreRegla] = useState('');
  const [tipoCalculo, setTipoCalculo] = useState<'PORCENTAJE' | 'FIJO'>('PORCENTAJE');
  const [valorRegla, setValorRegla] = useState('');
  const [aplicaA, setAplicaA] = useState<'COMPRA' | 'VENTA' | 'AMBOS'>('AMBOS');
  const [aplicaSobreOtra, setAplicaSobreOtra] = useState(false);
  const [tarifaBaseId, setTarifaBaseId] = useState<number | ''>('');

  const reglasDisponibles = perfilSeleccionado
    ? perfiles.find(p => p.id === Number(perfilSeleccionado))?.configuraciones || []
    : [];

  const cargarConfiguracion = async () => {
    try {
      if (window.api) {
        const [perfs, tss] = await Promise.all([
          window.api.tarifas.obtenerPerfilesPorUsuario(usuarioId),
          window.api.monedas.obtenerTasas()
        ]);
        setPerfiles(perfs || []);
        setTasas(tss || []);
      }
    } catch (err) {
      console.error('Error en configuracion:', err);
    }
  };

  useEffect(() => {
    cargarConfiguracion();
  }, [usuarioId]);

  const crearPerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoPerfilNombre) return;

    await window.api.tarifas.crearPerfil({
      usuarioId,
      nombre: nuevoPerfilNombre
    });
    setNuevoPerfilNombre('');
    cargarConfiguracion();
  };

  const agregarRegla = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!perfilSeleccionado || !nombreRegla || !valorRegla) return;

    await window.api.tarifas.agregarRegla({
      perfilId: Number(perfilSeleccionado),
      tarifaBaseId: aplicaSobreOtra && tarifaBaseId ? Number(tarifaBaseId) : undefined,
      nombre: nombreRegla,
      tipoCalculo,
      valor: parseFloat(valorRegla),
      aplicaA
    });

    setNombreRegla('');
    setValorRegla('');
    setAplicaSobreOtra(false);
    setTarifaBaseId('');
    cargarConfiguracion();
  };

  const eliminarRegla = async (id: number) => {
    try {
      await window.api.tarifas.eliminarRegla(id);
      cargarConfiguracion();
    } catch (err: any) {
      console.error('Error eliminando regla:', err);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 md:space-y-7 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="pb-2 border-b border-slate-800/60">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
            <Settings size={22} />
          </div>
          Configuración de Tarifas y Reglas
        </h1>
        <p className="text-slate-400 text-xs mt-1">Configura perfiles de comisiones y motor de cálculo de impuestos/aranceles</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Crear y Lista de Perfiles */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 space-y-5 shadow-xl">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Percent size={18} className="text-amber-400" /> Perfiles de Comisiones
          </h2>

          <form onSubmit={crearPerfil} className="flex gap-2">
            <input
              type="text"
              required
              placeholder="Ej. Corredora Principal (1% + IVA)..."
              value={nuevoPerfilNombre}
              onChange={(e) => setNuevoPerfilNombre(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-amber-500/20"
            >
              Crear Perfil
            </button>
          </form>

          {/* Lista de Perfiles */}
          <div className="space-y-3 pt-2">
            {perfiles.length === 0 ? (
              <div className="text-center text-slate-500 text-xs py-6 bg-slate-900/40 rounded-xl border border-slate-800">
                No hay perfiles aún. Crea uno para agregar reglas de comisión.
              </div>
            ) : (
              perfiles.map((p) => (
                <div key={p.id} className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-4 space-y-2">
                  <div className="font-bold text-white text-xs flex items-center gap-2">
                    <Tag size={14} className="text-amber-400" />
                    {p.nombre}
                  </div>
                  {p.configuraciones?.length === 0 ? (
                    <p className="text-[11px] text-slate-500 italic pl-5">Sin reglas de cálculo asociadas.</p>
                  ) : (
                    <ul className="space-y-1.5 pl-5">
                      {p.configuraciones?.map((c: any) => (
                        <li key={c.id} className="text-xs text-slate-300 flex justify-between items-center border-b border-slate-800/60 pb-1 group">
                          <span>{c.nombre} <span className="text-[10px] text-slate-500 uppercase">({c.aplicaA})</span></span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-amber-400 font-semibold">
                              {c.valor} {c.tipoCalculo === 'PORCENTAJE' ? '%' : 'Monto Fijo'}
                            </span>
                            <button
                              onClick={() => eliminarRegla(c.id)}
                              className="text-slate-600 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all p-0.5"
                              title="Eliminar regla"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Formulario Regla de Tarifa */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 space-y-5 h-fit shadow-xl">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Plus size={18} className="text-blue-400" /> Agregar Regla a Perfil
          </h2>

          <form onSubmit={agregarRegla} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Perfil Destino</label>
              <select
                required
                value={perfilSeleccionado}
                onChange={(e) => setPerfilSeleccionado(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-3 text-white text-xs focus:outline-none focus:border-amber-500"
              >
                <option value="">Selecciona un perfil existente...</option>
                {perfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Nombre de la Regla / Arancel</label>
              <input
                type="text"
                required
                placeholder="ej. Comisión de Corretaje, Arancel Bolsa, IVA"
                value={nombreRegla}
                onChange={(e) => setNombreRegla(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-3 text-white text-xs focus:outline-none focus:border-amber-500 placeholder:text-slate-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Tipo de Cálculo</label>
                <select
                  value={tipoCalculo}
                  onChange={(e) => setTipoCalculo(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-3 text-white text-xs focus:outline-none focus:border-amber-500"
                >
                  <option value="PORCENTAJE">Porcentaje (%)</option>
                  <option value="FIJO">Monto Fijo</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Valor</label>
                <input
                  type="number"
                  step="0.001"
                  required
                  placeholder="ej. 1.0"
                  value={valorRegla}
                  onChange={(e) => setValorRegla(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-3 text-white text-xs font-mono focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Aplica A</label>
              <select
                value={aplicaA}
                onChange={(e) => setAplicaA(e.target.value as any)}
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-3 text-white text-xs focus:outline-none focus:border-amber-500"
              >
                <option value="AMBOS">Compra y Venta</option>
                <option value="COMPRA">Solo Compra</option>
                <option value="VENTA">Solo Venta</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={aplicaSobreOtra}
                onChange={(e) => {
                  setAplicaSobreOtra(e.target.checked);
                  if (!e.target.checked) setTarifaBaseId('');
                }}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500/20 focus:ring-offset-0 cursor-pointer"
              />
              <span className="text-xs text-slate-300 group-hover:text-white transition-colors">
                Aplica sobre otra tarifa existente
              </span>
            </label>

            {aplicaSobreOtra && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Tarifa Base</label>
                <select
                  value={tarifaBaseId}
                  onChange={(e) => setTarifaBaseId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-3 text-white text-xs focus:outline-none focus:border-amber-500"
                >
                  <option value="">Selecciona una tarifa base...</option>
                  {reglasDisponibles.map((r: any) => (
                    <option key={r.id} value={r.id}>
                      {r.nombre} ({r.valor} {r.tipoCalculo === 'PORCENTAJE' ? '%' : 'Bs.'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-bold py-3 rounded-xl transition shadow-lg shadow-blue-500/20 text-xs tracking-wider uppercase"
            >
              Guardar Regla
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
