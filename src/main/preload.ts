import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  acciones: {
    obtenerTodas: () => ipcRenderer.invoke('acciones:obtenerTodas'),
    obtenerPorId: (id: number) => ipcRenderer.invoke('acciones:obtenerPorId', id),
    obtenerHistorialPrecios: (data: { accionId: number; dias?: number }) => ipcRenderer.invoke('acciones:obtenerHistorialPrecios', data),
    obtenerCotizaciones: () => ipcRenderer.invoke('acciones:obtenerCotizaciones'),
    obtenerHistorialGlobal: (dias?: number) => ipcRenderer.invoke('acciones:obtenerHistorialGlobal', dias),
    crear: (data: any) => ipcRenderer.invoke('acciones:crear', data),
    actualizarPrecio: (data: any) => ipcRenderer.invoke('acciones:actualizarPrecio', data)
  },
  usuarios: {
    obtenerTodos: () => ipcRenderer.invoke('usuarios:obtenerTodos'),
    crear: (nombre: string) => ipcRenderer.invoke('usuarios:crear', nombre)
  },
  inventario: {
    obtenerPorUsuario: (usuarioId: number, params?: any) => ipcRenderer.invoke('inventario:obtenerPorUsuario', usuarioId, params),
    obtenerTotalesInvertidos: (usuarioId: number) => ipcRenderer.invoke('inventario:obtenerTotalesInvertidos', usuarioId),
    obtenerEmpresasEnCartera: (usuarioId: number) => ipcRenderer.invoke('inventario:obtenerEmpresasEnCartera', usuarioId),
    obtenerTotalAcciones: (usuarioId: number) => ipcRenderer.invoke('inventario:obtenerTotalAcciones', usuarioId),
    obtenerPatrimonioActual: (usuarioId: number) => ipcRenderer.invoke('inventario:obtenerPatrimonioActual', usuarioId),
    obtenerTenenciaGlobal: (accionId: number) => ipcRenderer.invoke('inventario:obtenerTenenciaGlobal', accionId),
    eliminarLote: (loteId: number, usuarioId: number) => ipcRenderer.invoke('inventario:eliminarLote', { loteId, usuarioId })
  },
  transacciones: {
    obtenerPorUsuario: (usuarioId: number, params?: any) => ipcRenderer.invoke('transacciones:obtenerPorUsuario', usuarioId, params),
    registrar: (input: any) => ipcRenderer.invoke('transacciones:registrar', input),
    registrarCompras: (input: any) => ipcRenderer.invoke('transacciones:registrarCompras', input),
    registrarVenta: (input: any) => ipcRenderer.invoke('transacciones:registrarVenta', input),
    registrarVentas: (input: any) => ipcRenderer.invoke('transacciones:registrarVentas', input),
    emitirDividendo: (input: any) => ipcRenderer.invoke('transacciones:emitirDividendo', input)
  },
  monedas: {
    obtenerTodas: () => ipcRenderer.invoke('monedas:obtenerTodas'),
    obtenerTasas: () => ipcRenderer.invoke('monedas:obtenerTasas'),
    registrarTasa: (data: any) => ipcRenderer.invoke('monedas:registrarTasa', data)
  },
  tarifas: {
    obtenerPerfilesPorUsuario: (usuarioId: number) => ipcRenderer.invoke('tarifas:obtenerPerfilesPorUsuario', usuarioId),
    crearPerfil: (data: any) => ipcRenderer.invoke('tarifas:crearPerfil', data),
    agregarRegla: (data: any) => ipcRenderer.invoke('tarifas:agregarRegla', data),
    eliminarRegla: (id: number) => ipcRenderer.invoke('tarifas:eliminarRegla', id)
  },
  // Scripts de actualización (BCV/BVC): consulta de estado, relanzado y
  // suscripción al evento de progreso. onProgreso devuelve la función que
  // cancela la suscripción.
  scripts: {
    obtenerEstado: () => ipcRenderer.invoke('scripts:estado'),
    ejecutar: () => ipcRenderer.invoke('scripts:ejecutar'),
    onProgreso: (callback: (estado: any) => void) => {
      const listener = (_event: any, estado: any) => callback(estado);
      ipcRenderer.on('scripts:progreso', listener);
      return () => ipcRenderer.removeListener('scripts:progreso', listener);
    }
  }
});
