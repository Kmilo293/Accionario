import { prisma } from '../client';
import { fromStored, toStored } from '../utils/precision';

export interface CrearPerfilTarifaInput {
  usuarioId: number;
  nombre: string;
}

export interface CrearConfiguracionTarifaInput {
  perfilId: number;
  tarifaBaseId?: number | null;
  nombre: string;
  tipoCalculo: 'PORCENTAJE' | 'FIJO';
  valor: number;
  aplicaA: 'COMPRA' | 'VENTA' | 'AMBOS';
}

export const tarifasService = {
  async obtenerPerfilesPorUsuario(usuarioId: number) {
    const items = await prisma.perfilTarifa.findMany({
      where: { usuarioId },
      include: {
        configuraciones: {
          include: {
            tarifaBase: true
          }
        }
      }
    });

    return items.map((perfil) => ({
      ...perfil,
      configuraciones: perfil.configuraciones.map((cfg) => ({
        ...cfg,
        valor: fromStored(cfg.valor)
      }))
    }));
  },

  async crearPerfil(data: CrearPerfilTarifaInput) {
    return await prisma.perfilTarifa.create({
      data
    });
  },

  async agregarRegla(data: CrearConfiguracionTarifaInput) {
    return await prisma.configuracionTarifa.create({
      data: {
        ...data,
        valor: toStored(data.valor)
      }
    });
  },

  async eliminarRegla(id: number) {
    await prisma.configuracionTarifa.updateMany({
      where: { tarifaBaseId: id },
      data: { tarifaBaseId: null }
    });
    await prisma.adicional.deleteMany({
      where: { tarifaId: id }
    });
    return await prisma.configuracionTarifa.delete({
      where: { id }
    });
  },

  calcularAdicionales(montoBruto: number, tipoTransaccion: 'COMPRA' | 'VENTA', tarifas: any[]) {
    const adicionalesCalculados: { tarifaId: number; montoCalculado: number }[] = [];

    for (const tarifa of tarifas) {
      if (tarifa.aplicaA !== 'AMBOS' && tarifa.aplicaA !== tipoTransaccion) {
        continue;
      }

      let base = montoBruto;
      if (tarifa.tarifaBaseId) {
        const tarifaBase = adicionalesCalculados.find((a) => a.tarifaId === tarifa.tarifaBaseId);
        if (tarifaBase) {
          base = tarifaBase.montoCalculado;
        }
      }

      const valorReal = fromStored(tarifa.valor);
      let montoCalculado = 0;
      if (tarifa.tipoCalculo === 'PORCENTAJE') {
        montoCalculado = base * (valorReal / 100);
      } else {
        montoCalculado = valorReal;
      }

      adicionalesCalculados.push({
        tarifaId: tarifa.id,
        montoCalculado
      });
    }

    return adicionalesCalculados;
  }
};
