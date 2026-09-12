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
  //Obtener los conjuntos de tarifas que ha creado un usuario junto con todas sus tarifas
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

  //Crear conjunto donde van a ir las tarifas
  async crearPerfil(data: CrearPerfilTarifaInput) {
    return await prisma.perfilTarifa.create({
      data
    });
  },

  //Agregar Tarifa
  async agregarRegla(data: CrearConfiguracionTarifaInput) {
    return await prisma.configuracionTarifa.create({
      data: {
        ...data,
        valor: toStored(data.valor)
      }
    });
  },

  //Eliminar tarifa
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
  }
};
