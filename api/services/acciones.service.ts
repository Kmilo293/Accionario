import { prisma } from '../client';
import { fromStored, toStored } from '../utils/precision';

export interface CrearAccionInput {
  simbolo: string;
  nombre: string;
  sector: string;
  descripcion: string;
  monedaId: number;
}

export const accionesService = {
  async obtenerTodas() {
    const items = await prisma.accion.findMany({
      include: {
        moneda: true,
        historialPrecios: {
          orderBy: { fecha: 'desc' },
          take: 1
        }
      },
      orderBy: {
        simbolo: 'asc'
      }
    });

    return items.map((item) => ({
      ...item,
      historialPrecios: item.historialPrecios.map((hp) => ({
        ...hp,
        precioCierre: fromStored(hp.precioCierre)
      }))
    }));
  },

  async obtenerPorId(id: number) {

    const accion= await prisma.accion.findUnique({
      where: { id },
      include: {
        moneda: true
      }
    });
    
    if(!accion){
      throw Error("La accion no existe")
    }

    return accion;
  },

  async obtenerHistorialGlobal(dias: number = 365) {
    const fechaLimite = new Date();
    fechaLimite.setDate(fechaLimite.getDate() - dias);
    const isoLimite = fechaLimite.toISOString().split('T')[0];

    const items = await prisma.historialPrecio.findMany({
      where: {
        fecha: {
          gte: isoLimite
        }
      },
      select: {
        accionId: true,
        fecha: true,
        precioCierre: true
      },
      orderBy: {
        fecha: 'asc'
      }
    });

    const agrupado = new Map<number, { accionId: number; historial: { fecha: string; precioCierre: number }[] }>();
    for (const item of items) {
      let grupo = agrupado.get(item.accionId);
      if (!grupo) {
        grupo = { accionId: item.accionId, historial: [] };
        agrupado.set(item.accionId, grupo);
      }
      grupo.historial.push({ fecha: item.fecha, precioCierre: fromStored(item.precioCierre) });
    }

    return Array.from(agrupado.values());
  },

  async obtenerHistorialPrecios(accionId: number, dias: number = 365) {
    const fechaLimite = new Date();
    fechaLimite.setDate(fechaLimite.getDate() - dias);
    const isoLimite = fechaLimite.toISOString().split('T')[0];

    const items = await prisma.historialPrecio.findMany({
      where: {
        accionId,
        fecha: {
          gte: isoLimite
        }
      },
      select: {
        fecha: true,
        precioCierre: true
      },
      orderBy: {
        fecha: 'asc'
      }
    });

    return items.map((item) => ({
      ...item,
      precioCierre: fromStored(item.precioCierre)
    }));
  },

  async crear(data: CrearAccionInput) {
    return await prisma.accion.create({
      data,
      include: {
        moneda: true
      }
    });
  },

  async actualizarPrecioCierre(accionId: number, precioCierre: number, fecha: string, monedaId: number) {
    return await prisma.historialPrecio.create({
      data: {
        accionId,
        precioCierre: toStored(precioCierre),
        fecha,
        monedaId
      }
    });
  }
};
