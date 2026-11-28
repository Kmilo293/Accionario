declare module '*.png' {
  const value: string;
  export default value;
}

declare module '*.svg' {
  const value: string;
  export default value;
}

export interface IAccionarioAPI {
  acciones: {
    obtenerTodas: () => Promise<any[]>;
    obtenerPorId: (id: number) => Promise<any>;
    obtenerHistorialPrecios: (data: { accionId: number; dias?: number }) => Promise<any[]>;
    obtenerCotizaciones: () => Promise<any[]>;
    obtenerHistorialGlobal: (dias?: number) => Promise<any[]>;
    crear: (data: any) => Promise<any>;
    actualizarPrecio: (data: any) => Promise<any>;
  };
  usuarios: {
    obtenerTodos: () => Promise<any[]>;
    crear: (nombre: string) => Promise<any>;
  };
  inventario: {
    obtenerPorUsuario: (usuarioId: number, params?: any) => Promise<{ items: any[]; hasMore: boolean; total: number }>;
    obtenerTotalesInvertidos: (usuarioId: number) => Promise<any>;
    obtenerEmpresasEnCartera: (usuarioId: number) => Promise<number>;
    obtenerTotalAcciones: (usuarioId: number) => Promise<number>;
    obtenerPatrimonioActual: (usuarioId: number) => Promise<any>;
    obtenerTenenciaGlobal: (accionId: number) => Promise<number>;
    eliminarLote: (loteId: number, usuarioId: number) => Promise<any>;
  };
  transacciones: {
    obtenerPorUsuario: (usuarioId: number, params?: any) => Promise<{ items: any[]; hasMore: boolean; total: number }>;
    registrar: (input: any) => Promise<any>;
    registrarCompras: (input: any) => Promise<any[]>;
    registrarVenta: (input: any) => Promise<any>;
    registrarVentas: (input: any) => Promise<any[]>;
    emitirDividendo: (input: any) => Promise<any>;
  };
  monedas: {
    obtenerTodas: () => Promise<any[]>;
    obtenerTasas: () => Promise<any[]>;
    registrarTasa: (data: any) => Promise<any>;
  };
  tarifas: {
    obtenerPerfilesPorUsuario: (usuarioId: number) => Promise<any[]>;
    crearPerfil: (data: any) => Promise<any>;
    agregarRegla: (data: any) => Promise<any>;
    eliminarRegla: (id: number) => Promise<any>;
  };
  scripts: {
    obtenerEstado: () => Promise<EstadoActualizacion>;
    ejecutar: () => Promise<void>;
    onProgreso: (callback: (estado: EstadoActualizacion) => void) => () => void;
  };
}

export type EstadoScript = 'pendiente' | 'ejecutando' | 'completado' | 'error';

export interface ScriptProgreso {
  nombre: string;
  estado: EstadoScript;
  detalle?: string;
}

export interface EstadoActualizacion {
  scripts: ScriptProgreso[];
  ejecutando: boolean;
}

declare global {
  interface Window {
    api: IAccionarioAPI;
  }
}
