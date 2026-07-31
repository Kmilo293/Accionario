import { prisma } from '../client';
import { fromStored } from '../utils/precision';

export const inventarioService = {
  async obtenerPorUsuario(usuarioId: number) {
    const items = await prisma.inventario.findMany({
      where: { usuarioId },
      include: {
        accion: {
          include: {
            moneda: true
          }
        },
        moneda: true
      }
    });

    const itemsConFecha = await Promise.all(
      items.map(async (item) => {
        const ultimaTx = await prisma.transaccion.findFirst({
          where: { usuarioId, accionId: item.accionId },
          orderBy: { fecha: 'desc' },
          select: { fecha: true }
        });
        return {
          ...item,
          precioCompraPromedio: fromStored(item.precioCompraPromedio),
          ultimaFecha: ultimaTx?.fecha || null
        };
      })
    );

    return itemsConFecha;
  },

  async obtenerPosicion(usuarioId: number, accionId: number) {
    const pos = await prisma.inventario.findFirst({
      where: {
        usuarioId,
        accionId
      }
    });

    if (!pos) return null;

    return {
      ...pos,
      precioCompraPromedio: fromStored(pos.precioCompraPromedio)
    };
  }
};
