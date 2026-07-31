import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Briefcase, Building2, ArrowLeftRight, Settings, User, LogOut, Layers, Menu, X, ChevronRight, Shield, Database, Palette, Info } from 'lucide-react';
import { PortafolioView } from './pages/PortafolioView';
import { AccionesView } from './pages/AccionesView';
import { InventarioView } from './pages/InventarioView';
import { TransaccionesView } from './pages/TransaccionesView';
import { ConfiguracionView } from './pages/ConfiguracionView';
import { InicioUsuariosView } from './pages/InicioUsuariosView';

const accionarioLogo = '/Accionario_logo.png';

export const App: React.FC = () => {
  const [usuarioActivo, setUsuarioActivo] = useState<{ id: number; nombre: string } | null>(null);
  const [tabActual, setTabActual] = useState<'estadisticas' | 'acciones' | 'inventario' | 'transacciones' | 'configuracion'>('estadisticas');
  const [sidebarAbierto, setSidebarAbierto] = useState(false);
  const [settingsAbierta, setSettingsAbierta] = useState(false);
  const [seccionSettings, setSeccionSettings] = useState<'general' | 'apariencia' | 'tarifas' | 'acerca'>('general');
  const [tema, setTema] = useState<'oscuro' | 'claro'>(() => {
    const saved = localStorage.getItem('accionario-tema');
    return saved === 'claro' ? 'claro' : 'oscuro';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-tema', tema);
    localStorage.setItem('accionario-tema', tema);
  }, [tema]);

  const themeStyle = tema === 'claro' ? `
    [data-tema="claro"] {
      --bg-app: #f1f5f9;
      --bg-sidebar: #e2e8f0;
      --bg-card: #ffffff;
      --text-primary: #0f172a;
      --text-secondary: #475569;
      --border: #cbd5e1;
    }
    [data-tema="claro"] body { background: var(--bg-app); color: var(--text-primary); }
    [data-tema="claro"] [class*="bg-["] { background-color: var(--bg-app) !important; }
    [data-tema="claro"] [class^="bg-slate-900"], [data-tema="claro"] [class*=" bg-slate-900"] { background: var(--bg-card) !important; }
    [data-tema="claro"] [class^="bg-slate-950"], [data-tema="claro"] [class*=" bg-slate-950"] { background: var(--bg-app) !important; }
    [data-tema="claro"] [class^="bg-slate-800"], [data-tema="claro"] [class*=" bg-slate-800"] { background: var(--bg-sidebar) !important; }
    [data-tema="claro"] [class^="bg-slate-850"], [data-tema="claro"] [class*=" bg-slate-850"] { background: var(--bg-app) !important; }
    [data-tema="claro"] .text-white:not([class*="bg-emerald"]):not([class*="bg-rose"]):not([class*="bg-blue"]):not([class*="bg-amber"]):not([class*="bg-purple"]):not([class*="bg-indigo"]) { color: var(--text-primary) !important; }
    [data-tema="claro"] .text-slate-100, [data-tema="claro"] .text-slate-200 { color: var(--text-primary) !important; }
    [data-tema="claro"] .text-slate-300, [data-tema="claro"] .text-slate-400, [data-tema="claro"] .text-slate-500 { color: var(--text-secondary) !important; }
    [data-tema="claro"] [class^="border-slate-800"], [data-tema="claro"] [class*=" border-slate-800"],
    [data-tema="claro"] [class^="border-slate-700"], [data-tema="claro"] [class*=" border-slate-700"] { border-color: var(--border) !important; }
    [data-tema="claro"] [class*="hover:bg-slate-800"]:hover { background: var(--bg-sidebar) !important; }
    [data-tema="claro"] [class*="hover:bg-slate-900"]:hover { background: var(--bg-card) !important; }
    [data-tema="claro"] [class*="divide-slate-800"]:not([class*="hover:"]) > * { border-color: var(--border) !important; }
    [data-tema="claro"] .glass-panel { background: rgba(255,255,255,0.75) !important; border-color: var(--border) !important; }
    [data-tema="claro"] .glass-card { background: rgba(255,255,255,0.6) !important; border-color: var(--border) !important; }
    [data-tema="claro"] div[style*="rgba(11, 17, 32, 0.85)"] { background: rgba(241, 245, 249, 0.85) !important; }
    [data-tema="claro"] div[style*="rgba(15, 23, 42, 0.95)"] { background: rgba(255, 255, 255, 0.95) !important; }
    [data-tema="claro"] ::-webkit-scrollbar-track { background: var(--bg-sidebar); }
    [data-tema="claro"] ::-webkit-scrollbar-thumb { background: var(--border); }
    [data-tema="claro"] ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
    [data-tema="claro"] .bg-emerald-500 { color: #fff !important; }
    [data-tema="claro"] select option:checked { color: #fff !important; }
  ` : '';

  if (!usuarioActivo) {
    return <InicioUsuariosView onSeleccionarUsuario={(usr) => setUsuarioActivo(usr)} />;
  }

  const navItems = [
    { id: 'estadisticas', label: 'Estadísticas', icon: Briefcase, color: 'text-emerald-400', activeBg: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' },
    { id: 'acciones', label: 'Catalogo de Acciones', icon: Building2, color: 'text-blue-400', activeBg: 'bg-blue-500/10 text-blue-300 border-blue-500/30' },
    { id: 'inventario', label: 'Inventario', icon: Layers, color: 'text-blue-400', activeBg: 'bg-blue-500/10 text-blue-300 border-blue-500/30' },
    { id: 'transacciones', label: 'Transacciones', icon: ArrowLeftRight, color: 'text-purple-400', activeBg: 'bg-purple-500/10 text-purple-300 border-purple-500/30' },
    { id: 'configuracion', label: 'Configuración Tarifas', icon: Settings, color: 'text-amber-400', activeBg: 'bg-amber-500/10 text-amber-300 border-amber-500/30' }
  ];

  return (
    <div className="flex flex-col md:flex-row h-screen bg-[#090d16] text-slate-100 font-sans overflow-hidden">
      {tema === 'claro' && <style>{themeStyle}</style>}
      {/* Mobile Header Bar */}
      <div className="md:hidden flex items-center justify-between p-4 bg-[#060911] border-b border-slate-800/80 z-30 shrink-0">
        <div className="flex items-center gap-3">
          <img src={accionarioLogo} alt="Accionario Logo" className="w-10 h-10 object-contain rounded-lg" />
          <span className="font-bold text-white text-base tracking-tight">ACCIONARIO</span>
        </div>
        <button
          onClick={() => setSidebarAbierto(!sidebarAbierto)}
          className="p-2 text-slate-300 hover:text-white rounded-xl bg-slate-900 border border-slate-800"
          aria-label="Toggle menu"
        >
          {sidebarAbierto ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Backdrop for Mobile */}
      {sidebarAbierto && (
        <div
          onClick={() => setSidebarAbierto(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-30 md:hidden"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:relative inset-y-0 left-0 w-64 bg-[#060911] border-r border-slate-800/80 flex flex-col justify-between z-40 shrink-0 transition-transform duration-300 ease-in-out ${
          sidebarAbierto ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Header Branding */}
          <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src={accionarioLogo} alt="Accionario Logo" className="w-12 h-12 object-contain drop-shadow-md" />
              <div>
                <h1 className="font-bold text-white text-base tracking-tight leading-none">ACCIONARIO</h1>
                <p className="text-[11px] text-emerald-400 font-medium tracking-wide mt-1">Gestión de Acciones</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarAbierto(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
            >
              <X size={18} />
            </button>
          </div>

          {/* User profile widget */}
          <div className="m-3.5 p-3 bg-slate-900/80 border border-slate-800/80 rounded-2xl flex items-center justify-between shadow-inner">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold shrink-0">
                <User size={15} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">{usuarioActivo.nombre}</div>
                <div className="text-[10px] text-slate-400 font-mono">ID: #{usuarioActivo.id}</div>
              </div>
            </div>
            <button
              onClick={() => setUsuarioActivo(null)}
              title="Cambiar Usuario"
              className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800/80 active:scale-95 transition-all shrink-0"
            >
              <LogOut size={15} />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = tabActual === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTabActual(item.id as any);
                    setSidebarAbierto(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-xs tracking-wide transition-all duration-200 border ${
                    isActive
                      ? `${item.activeBg} font-semibold shadow-sm`
                      : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <Icon size={17} className={isActive ? item.color : 'text-slate-500'} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom settings gear */}
        <div className="border-t border-slate-800/80 p-3">
          <button
            onClick={() => { setSettingsAbierta(true); setSeccionSettings('general'); }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-xs tracking-wide transition-all duration-200 border border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
          >
            <Settings size={17} className="text-slate-500" />
            Configuración
            <ChevronRight size={14} className="ml-auto text-slate-600" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-[#090d16] relative">
        {/* Subtle background gradient glow for main workspace */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-[140px] pointer-events-none" />
        
        {tabActual === 'estadisticas' && <PortafolioView usuarioId={usuarioActivo.id} />}
        {tabActual === 'acciones' && <AccionesView />}
        {tabActual === 'inventario' && <InventarioView usuarioId={usuarioActivo.id} />}
        {tabActual === 'transacciones' && <TransaccionesView usuarioId={usuarioActivo.id} />}
        {tabActual === 'configuracion' && <ConfiguracionView usuarioId={usuarioActivo.id} />}
      </main>

      {settingsAbierta && createPortal(
        <div className="fixed inset-0 z-[9999] flex bg-[#090d16]">
          {/* Settings sidebar */}
          <div className="w-56 bg-[#060911] border-r border-slate-800/80 flex flex-col shrink-0">
            <div className="p-4 border-b border-slate-800/80">
              <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                <Settings size={16} className="text-slate-400" />
                Configuración
              </h2>
            </div>
            <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
              {[
                { id: 'general', label: 'General', icon: Shield },
                { id: 'apariencia', label: 'Apariencia', icon: Palette },
                { id: 'tarifas', label: 'Tarifas', icon: Database },
                { id: 'acerca', label: 'Acerca de', icon: Info },
              ].map((s) => {
                const Icon = s.icon;
                const activa = seccionSettings === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => setSeccionSettings(s.id as any)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      activa
                        ? 'bg-slate-800/80 text-white'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                    }`}
                  >
                    <Icon size={15} className={activa ? 'text-emerald-400' : 'text-slate-500'} />
                    {s.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-800/80">
              <button
                onClick={() => setSettingsAbierta(false)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all"
              >
                <X size={14} /> Cerrar
              </button>
            </div>
          </div>

          {/* Settings content */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8">
            <div className="max-w-3xl mx-auto space-y-6">
              {seccionSettings === 'general' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-white">General</h3>
                  <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-white">Usuario Activo</div>
                        <div className="text-xs text-slate-400 mt-0.5">{usuarioActivo.nombre} (ID: {usuarioActivo.id})</div>
                      </div>
                      <button
                        onClick={() => { setUsuarioActivo(null); setSettingsAbierta(false); }}
                        className="text-xs text-rose-400 hover:text-rose-300 bg-slate-800/80 hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700/50 transition-all"
                      >
                        Cambiar Usuario
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {seccionSettings === 'apariencia' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-white">Apariencia</h3>
                  <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-white">Tema</div>
                        <div className="text-xs text-slate-400 mt-0.5">Alternar entre modo claro y oscuro</div>
                      </div>
                      <button
                        onClick={() => setTema(tema === 'oscuro' ? 'claro' : 'oscuro')}
                        className={`relative w-14 h-7 rounded-full transition-colors duration-200 ${
                          tema === 'claro' ? 'bg-emerald-500' : 'bg-slate-700'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md transition-transform duration-200 flex items-center justify-center ${
                            tema === 'claro' ? 'translate-x-7' : 'translate-x-0'
                          }`}
                        >
                          {tema === 'claro' ? (
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
                          ) : (
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
                          )}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {seccionSettings === 'tarifas' && (
                <ConfiguracionView usuarioId={usuarioActivo.id} />
              )}

              {seccionSettings === 'acerca' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-white">Acerca de Accionario</h3>
                  <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <img src={accionarioLogo} alt="Logo" className="w-12 h-12 object-contain" />
                      <div>
                        <div className="text-base font-bold text-white">Accionario</div>
                        <div className="text-xs text-slate-400">Gestor de Portafolio de Acciones</div>
                      </div>
                    </div>
                    <div className="text-xs text-slate-400 leading-relaxed">
                      Aplicación de escritorio para gestión de portafolio de acciones, inventario y transacciones.
                      Construida con Electron, React, TypeScript y SQLite.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default App;
