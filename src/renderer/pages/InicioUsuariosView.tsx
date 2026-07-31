import React, { useEffect, useState } from 'react';
import { User, UserPlus, ArrowRight, ShieldCheck } from 'lucide-react';

const accionarioLogo = '/Accionario_logo.png';

interface InicioUsuariosViewProps {
  onSeleccionarUsuario: (usuario: { id: number; nombre: string }) => void;
}

export const InicioUsuariosView: React.FC<InicioUsuariosViewProps> = ({ onSeleccionarUsuario }) => {
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [creando, setCreando] = useState(false);

  const cargarUsuarios = async () => {
    setCargando(true);
    try {
      if (window.api?.usuarios) {
        const data = await window.api.usuarios.obtenerTodos();
        setUsuarios(data || []);
      }
    } catch (err) {
      console.error('Error al cargar usuarios:', err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const handleCrearUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoNombre.trim()) return;

    try {
      setCreando(true);
      const nuevoUsuario = await window.api.usuarios.crear(nuevoNombre.trim());
      setNuevoNombre('');
      cargarUsuarios();
      if (nuevoUsuario) {
        onSeleccionarUsuario(nuevoUsuario);
      }
    } catch (err) {
      console.error('Error creando usuario:', err);
    } finally {
      setCreando(false);
    }
  };

  return (
    <div className="relative h-screen w-screen bg-[#070a12] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Background Glow Mesh */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] sm:w-[400px] h-[280px] sm:h-[400px] bg-emerald-500/10 rounded-full blur-[90px] pointer-events-none" />

      <div className="relative w-full max-w-sm sm:max-w-md glass-panel rounded-2xl p-4 sm:p-6 shadow-2xl shadow-black/80 space-y-3.5 sm:space-y-4 border border-white/10 my-auto">
        <div className="text-center space-y-1.5">
          <img
            src={accionarioLogo}
            alt="Accionario Logo"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain mx-auto drop-shadow-xl"
          />
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight pt-1">ACCIONARIO</h1>
          <p className="text-gray-400 text-[10px] sm:text-xs tracking-wide uppercase font-medium">Gestión Local de Acciones</p>
        </div>

        {/* Formulario Crear Usuario */}
        <form onSubmit={handleCrearUsuario} className="space-y-2">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
            <UserPlus size={13} /> Registrar Inversionista
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              required
              placeholder="Nombre o entidad..."
              value={nuevoNombre}
              onChange={(e) => setNuevoNombre(e.target.value)}
              className="flex-1 bg-slate-900/90 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition placeholder:text-slate-500 min-w-0"
            />
            <button
              type="submit"
              disabled={creando}
              className="bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-semibold px-3.5 py-2 rounded-xl text-xs transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1 shrink-0"
            >
              Crear
            </button>
          </div>
        </form>

        <div className="relative flex py-0.5 items-center">
          <div className="flex-grow border-t border-slate-800"></div>
          <span className="flex-shrink mx-2 text-slate-500 text-[10px] font-medium tracking-wider uppercase">O elige tu perfil</span>
          <div className="flex-grow border-t border-slate-800"></div>
        </div>

        {/* Lista de Usuarios */}
        <div className="space-y-1.5 max-h-36 sm:max-h-44 overflow-y-auto pr-1">
          {cargando ? (
            <div className="text-center text-slate-500 py-4 text-xs animate-pulse">Cargando perfiles...</div>
          ) : usuarios.length === 0 ? (
            <div className="text-center text-slate-400 py-4 text-xs bg-slate-900/50 rounded-xl border border-slate-800 p-2">
              No hay perfiles. Registra tu nombre arriba.
            </div>
          ) : (
            usuarios.map((usr) => (
              <button
                key={usr.id}
                onClick={() => onSeleccionarUsuario(usr)}
                className="w-full bg-slate-900/60 hover:bg-slate-800/80 active:scale-[0.99] border border-slate-800 hover:border-emerald-500/40 rounded-xl p-2.5 flex items-center justify-between group transition-all duration-200"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 bg-slate-800 group-hover:bg-emerald-500/10 rounded-lg flex items-center justify-center text-slate-300 group-hover:text-emerald-400 transition-colors border border-slate-700/50 shrink-0">
                    <User size={15} />
                  </div>
                  <div className="text-left min-w-0">
                    <div className="font-semibold text-white text-xs group-hover:text-emerald-300 transition-colors truncate">{usr.nombre}</div>
                    <div className="text-[10px] text-slate-400 font-mono">ID: #{usr.id}</div>
                  </div>
                </div>
                <div className="w-6 h-6 rounded-lg bg-slate-800 group-hover:bg-emerald-500 group-hover:text-slate-950 text-slate-400 flex items-center justify-center transition-all duration-200 shrink-0">
                  <ArrowRight size={13} />
                </div>
              </button>
            ))
          )}
        </div>

        <div className="pt-1.5 border-t border-slate-800/80 text-center flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
          <ShieldCheck size={13} className="text-emerald-500 shrink-0" />
          <span className="truncate">SQLite local & Prisma ORM</span>
        </div>
      </div>
    </div>
  );
};
