import { app, BrowserWindow, Menu } from 'electron';
import path from 'path';
import { registrarIpcHandlers } from '../../api/handlers/ipc';
// Runner de scripts de actualización (BCV/BVC) que publica progreso al renderer
import { ejecutarScriptsAlInicio, registrarScriptsIpc, setMainWindow } from './scripts';

let mainWindow: BrowserWindow | null = null;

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

  setMainWindow(mainWindow);

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    // Suelta la referencia para que scripts.ts no intente emitir a una ventana cerrada
    setMainWindow(null);
  });
}

app.whenReady().then(() => {
  registrarIpcHandlers();
  registrarScriptsIpc();
  createWindow();
  // Dispara la actualización de datos en paralelo al arranque; el progreso
  // llega al renderer como evento 'scripts:progreso' (ver ScriptsUpdateModal)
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
