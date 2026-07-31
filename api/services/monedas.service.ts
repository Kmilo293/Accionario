import { prisma } from '../client';
import { fromStored, toStored } from '../utils/precision';

export const monedasService = {
  async obtenerTodas() {
    return await prisma.moneda.findMany();
  },

  async obtenerTasasCambio() {
    const items = await prisma.tasaCambio.findMany({
      include: {
        monedaOrigen: true,
        monedaDestino: true
      },
      orderBy: { fecha: 'desc' }
    });

    return items.map((item) => ({
      ...item,
      tasa: fromStored(item.tasa)
    }));
  },

  async registrarTasaCambio(monedaOrigenId: number, monedaDestinoId: number, tasa: number, fecha: string) {
    return await prisma.tasaCambio.create({
      data: {
        monedaOrigenId,
        monedaDestinoId,
        tasa: toStored(tasa),
        fecha
      }
    });
  }
};
