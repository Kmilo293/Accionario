import { ipcMain } from 'electron';
import { accionesService } from '../services/acciones.service';
import { transaccionesService } from '../services/transacciones.service';
import { inventarioService } from '../services/inventario.service';
import { monedasService } from '../services/monedas.service';
import { tarifasService } from '../services/tarifas.service';
import { usuariosService } from '../services/usuarios.service';

export function registrarIpcHandlers() {
  // --- Acciones ---
  ipcMain.handle('acciones:obtenerTodas', async () => {
    return await accionesService.obtenerTodas();
  });

  ipcMain.handle('acciones:obtenerPorId', async (_, id: number) => {
    return await accionesService.obtenerPorId(id);
  });

  ipcMain.handle('acciones:obtenerHistorialPrecios', async (_, { accionId, dias }: { accionId: number; dias?: number }) => {
    return await accionesService.obtenerHistorialPrecios(accionId, dias);
  });

  ipcMain.handle('acciones:obtenerHistorialGlobal', async (_, dias?: number) => {
    return await accionesService.obtenerHistorialGlobal(dias);
  });


  ipcMain.handle('acciones:crear', async (_, data) => {
    return await accionesService.crear(data);
  });

  ipcMain.handle('acciones:actualizarPrecio', async (_, { accionId, precioCierre, fecha, monedaId }) => {
    return await accionesService.actualizarPrecioCierre(accionId, precioCierre, fecha, monedaId);
  });

  // --- Usuarios ---
  ipcMain.handle('usuarios:obtenerTodos', async () => {
    return await usuariosService.obtenerTodos();
  });

  ipcMain.handle('usuarios:crear', async (_, nombre: string) => {
    return await usuariosService.crear(nombre);
  });

  // --- Inventario / Portafolio ---
  ipcMain.handle('inventario:obtenerPorUsuario', async (_, usuarioId: number, params?: any) => {
    return await inventarioService.obtenerPorUsuario(usuarioId, params);
  });

  ipcMain.handle('inventario:obtenerTotalesInvertidos', async (_, usuarioId: number) => {
    return await inventarioService.obtenerTotalesInvertidos(usuarioId);
  });

  ipcMain.handle('inventario:obtenerEmpresasEnCartera', async (_, usuarioId: number) => {
    return await inventarioService.obtenerEmpresasEnCartera(usuarioId);
  });

  ipcMain.handle('inventario:obtenerTotalAcciones', async (_, usuarioId: number) => {
    return await inventarioService.obtenerTotalAcciones(usuarioId);
  });

  ipcMain.handle('inventario:obtenerPatrimonioActual', async (_, usuarioId: number) => {
    return await inventarioService.obtenerPatrimonioActual(usuarioId);
  });

  ipcMain.handle('inventario:obtenerTenenciaGlobal', async (_, accionId: number) => {
    return await inventarioService.obtenerTenenciaGlobal(accionId);
  });

  ipcMain.handle('inventario:eliminarLote', async (_, { loteId, usuarioId }: { loteId: number; usuarioId: number }) => {
    return await inventarioService.eliminarLote(loteId, usuarioId);
  });

  // --- Transacciones ---
  ipcMain.handle('transacciones:obtenerPorUsuario', async (_, usuarioId: number, params?: any) => {
    return await transaccionesService.obtenerPorUsuario(usuarioId, params);
  });

  ipcMain.handle('transacciones:registrar', async (_, input) => {
    return await transaccionesService.registrarCompra(input);
  });

  ipcMain.handle('transacciones:registrarCompras', async (_, input) => {
    return await transaccionesService.registrarCompras(input);
  });

  ipcMain.handle('transacciones:registrarVenta', async (_, input) => {
    return await transaccionesService.registrarVenta(input);
  });

  ipcMain.handle('transacciones:registrarVentas', async (_, input) => {
    return await transaccionesService.registrarVentas(input);
  });

  ipcMain.handle('transacciones:emitirDividendo', async (_, input) => {
    return await transaccionesService.emitirDividendo(input);
  });

  // --- Monedas & Tasas ---
  ipcMain.handle('monedas:obtenerTodas', async () => {
    return await monedasService.obtenerTodas();
  });

  ipcMain.handle('monedas:obtenerTasas', async () => {
    return await monedasService.obtenerTasasCambio();
  });

  ipcMain.handle('monedas:registrarTasa', async (_, { monedaOrigenId, monedaDestinoId, tasa, fecha }) => {
    return await monedasService.registrarTasaCambio(monedaOrigenId, monedaDestinoId, tasa, fecha);
  });

  // --- Tarifas ---
  ipcMain.handle('tarifas:obtenerPerfilesPorUsuario', async (_, usuarioId: number) => {
    return await tarifasService.obtenerPerfilesPorUsuario(usuarioId);
  });

  ipcMain.handle('tarifas:crearPerfil', async (_, data) => {
    return await tarifasService.crearPerfil(data);
  });

  ipcMain.handle('tarifas:agregarRegla', async (_, data) => {
    return await tarifasService.agregarRegla(data);
  });

  ipcMain.handle('tarifas:eliminarRegla', async (_, id: number) => {
    return await tarifasService.eliminarRegla(id);
  });
}
