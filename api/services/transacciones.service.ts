import { prisma } from '../client';
import { tarifasService } from './tarifas.service';
import { fromStored, toStored } from '../utils/precision';

export interface RegistrarTransaccionInput {
  accionId: number;
  tipo: 'COMPRA' | 'VENTA';
  fecha: string;
  cantidad: number;
  precioUnitario: number;
  monedaId: number;
  usuarioId: number;
  perfilTarifaId?: number;
}

function mapTransaccion(tx: any) {
  if (!tx) return tx;
  return {
    ...tx,
    precioUnitario: fromStored(tx.precioUnitario),
    adicionales: tx.adicionales?.map((ad: any) => ({
      ...ad,
      montoCalculado: fromStored(ad.montoCalculado)
    }))
  };
}

export const transaccionesService = {
  async obtenerPorUsuario(usuarioId: number) {
    const items = await prisma.transaccion.findMany({
      where: { usuarioId },
      include: {
        accion: true,
        moneda: true,
        adicionales: {
          include: {
            tarifa: true
          }
        }
      },
      orderBy: { fecha: 'desc' }
    });

    return items.map(mapTransaccion);
  },

  async registrar(input: RegistrarTransaccionInput) {
    const { accionId, tipo, fecha, cantidad, precioUnitario, monedaId, usuarioId, perfilTarifaId } = input;
    const montoBruto = cantidad * precioUnitario;

    return await prisma.$transaction(async (tx) => {
      const transaccion = await tx.transaccion.create({
        data: {
          accionId,
          tipo,
          fecha,
          cantidad,
          precioUnitario: toStored(precioUnitario),
          monedaId,
          usuarioId
        }
      });

      if (perfilTarifaId) {
        const reglas = await tx.configuracionTarifa.findMany({
          where: { perfilId: perfilTarifaId }
        });

        const adicionalesCalculados = tarifasService.calcularAdicionales(montoBruto, tipo, reglas);

        for (const ad of adicionalesCalculados) {
          await tx.adicional.create({
            data: {
              transaccionId: transaccion.id,
              tarifaId: ad.tarifaId,
              montoCalculado: toStored(ad.montoCalculado)
            }
          });
        }
      }

      const inventarioExistente = await tx.inventario.findFirst({
        where: { usuarioId, accionId }
      });

      if (tipo === 'COMPRA') {
        if (!inventarioExistente) {
          await tx.inventario.create({
            data: {
              usuarioId,
              accionId,
              cantidad,
              precioCompraPromedio: toStored(precioUnitario),
              monedaId
            }
          });
        } else {
          const cantidadTotal = inventarioExistente.cantidad + cantidad;
          const costoTotalActual = inventarioExistente.cantidad * fromStored(inventarioExistente.precioCompraPromedio);
          const nuevoCostoTotal = costoTotalActual + montoBruto;
          const nuevoPrecioPromedio = nuevoCostoTotal / cantidadTotal;

          await tx.inventario.update({
            where: { id: inventarioExistente.id },
            data: {
              cantidad: cantidadTotal,
              precioCompraPromedio: toStored(nuevoPrecioPromedio)
            }
          });
        }
      } else if (tipo === 'VENTA') {
        if (!inventarioExistente || inventarioExistente.cantidad < cantidad) {
          throw new Error(`Inventario insuficiente. Disponible: ${inventarioExistente?.cantidad || 0}`);
        }

        const nuevaCantidad = inventarioExistente.cantidad - cantidad;

        await tx.inventario.update({
          where: { id: inventarioExistente.id },
          data: { cantidad: nuevaCantidad }
        });
      }

      return transaccion;
    });
  }
};
