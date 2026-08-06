import { app, BrowserWindow, Menu } from 'electron';
import path from 'path';
import { execFile } from 'child_process';
import { registrarIpcHandlers } from '../../api/handlers/ipc';

let mainWindow: BrowserWindow | null = null;

function getDatabasePath(): string {
  if (!app.isPackaged) {
    return path.join(process.cwd(), 'db', 'AccionarioDB');
  }
  return path.join(app.getPath('userData'), 'AccionarioDB');
}

function ejecutarScriptsAlInicio() {
  const dbPath = getDatabasePath();
  const scripts = [
    path.join(process.cwd(), 'api', 'scripts', 'getBCVDollar.js'),
    path.join(process.cwd(), 'api', 'scripts', 'scraper.js')
  ];

  for (const script of scripts) {
    execFile('node', [script, dbPath], { timeout: 300000 }, (err, stdout, stderr) => {
      if (err) {
        console.error(`[script] ${path.basename(script)} falló: ${err.message}`);
      }
      if (stdout) console.log(`[script] ${path.basename(script)}: ${stdout}`);
      if (stderr) console.error(`[script] ${path.basename(script)} stderr: ${stderr}`);
    });
  }
}

function createWindow() {
  // Quitar la barra de menú/herramientas predeterminada
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Accionario - Gestor de Portafolio',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  registrarIpcHandlers();
  createWindow();
  ejecutarScriptsAlInicio();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
