import { app, BrowserWindow, ipcMain } from 'electron';
import { execFile } from 'child_process';
import path from 'path';

/**
 * Ejecutor de scripts de actualización de datos (tasa BCV y precios BVC).
 *
 * Encapsula la lógica que antes vivía en main.ts (fire-and-forget con execFile):
 * ahora los scripts corren en secuencia y cada cambio de estado se publica al
 * renderer vía el evento IPC 'scripts:progreso'. El modal de carga
 * (ScriptsUpdateModal) se suscribe a ese evento y también consulta el estado
 * actual con 'scripts:estado' para cubrir el caso de montar después de terminar.
 */

// Máquina de estados de cada script
type EstadoScript = 'pendiente' | 'ejecutando' | 'completado' | 'error';

export interface ScriptProgreso {
  nombre: string;
  archivo: string;
  estado: EstadoScript;
  detalle?: string;
}

export interface EstadoActualizacion {
  scripts: ScriptProgreso[];
  ejecutando: boolean;
}

const SCRIPTS: Omit<ScriptProgreso, 'estado' | 'detalle'>[] = [
  { nombre: 'Tasa de cambio BCV', archivo: 'getBCVDollar.js' },
  { nombre: 'Precios de cierre BVC', archivo: 'scraper.js' }
];

let mainWindow: BrowserWindow | null = null;
let corriendo = false;

// Estado global compartido: el renderer lo consulta con 'scripts:estado'
// o recibe copias vía 'scripts:progreso'.
let estado: EstadoActualizacion = {
  scripts: SCRIPTS.map((s) => ({ ...s, estado: 'pendiente' })),
  ejecutando: false
};

// Referencia a la ventana para poder emitir eventos; la fija main.ts
export function setMainWindow(win: BrowserWindow | null) {
  mainWindow = win;
}

function getDatabasePath(): string {
  if (!app.isPackaged) {
    return path.join(process.cwd(), 'db', 'AccionarioDB');
  }
  return path.join(app.getPath('userData'), 'AccionarioDB');
}

function emitirEstado() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('scripts:progreso', estado);
  }
}

// Ejecuta un script con execFile y reporta su resultado. Devuelve una Promise
// para poder encadenarlos en secuencia. El "detalle" de éxito es la última
// línea de stdout (p.ej. "Total de registros nuevos insertados en DB: 110").
function ejecutarUnScript(script: ScriptProgreso, dbPath: string): Promise<void> {
  return new Promise((resolve) => {
    script.estado = 'ejecutando';
    script.detalle = undefined;
    emitirEstado();

    const ruta = path.join(process.cwd(), 'api', 'scripts', script.archivo);

    execFile('node', [ruta, dbPath], { timeout: 300000 }, (err, stdout, stderr) => {
      if (err) {
        script.estado = 'error';
        script.detalle = stderr?.trim() || err.message;
      } else {
        const lineas = stdout.split('\n').map((l) => l.trim()).filter(Boolean);
        script.estado = 'completado';
        script.detalle = lineas[lineas.length - 1];
      }
      emitirEstado();
      resolve();
    });
  });
}

// Secuencia completa de actualización al abrir la app. El guard 'corriendo'
// evita una segunda ejecución si el usuario pulsa "Reintentar" en plena carrera.
export async function ejecutarScriptsAlInicio() {
  if (corriendo) return;
  corriendo = true;

  estado = {
    scripts: SCRIPTS.map((s) => ({ ...s, estado: 'pendiente' })),
    ejecutando: true
  };
  emitirEstado();

  const dbPath = getDatabasePath();

  for (const script of estado.scripts) {
    await ejecutarUnScript(script, dbPath);
  }

  estado.ejecutando = false;
  emitirEstado();
  corriendo = false;
}

// Handlers IPC consumidos por window.api.scripts (preload):
//   scripts:estado    -> consulta puntual del estado actual
//   scripts:ejecutar   -> relanza la secuencia (botón Reintentar del modal)
export function registrarScriptsIpc() {
  ipcMain.handle('scripts:estado', () => estado);
  ipcMain.handle('scripts:ejecutar', () => ejecutarScriptsAlInicio());
}
