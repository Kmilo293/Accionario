import { prisma } from '../client';

export const usuariosService = {
  async obtenerTodos() {
    return await prisma.usuario.findMany({
      orderBy: { id: 'asc' }
    });
  },

  async crear(nombre: string) {
    return await prisma.usuario.create({
      data: { nombre }
    });
  }
};
