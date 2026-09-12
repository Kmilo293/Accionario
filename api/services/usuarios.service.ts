import { prisma } from '../client';

export const usuariosService = {
  async obtenerTodos() {
    return await prisma.usuario.findMany({
      orderBy: { id: 'asc' }
    });
  },

  async obtenerUsuarioPorId(id: number){
    const usuario= await prisma.usuario.findUnique({
      where: {id: id }
    })

    if(!usuario){
      throw new Error('Usuario no encontrado');
    }

    return usuario;
  },

  async crear(nombre: string) {
    return await prisma.usuario.create({
      data: { nombre }
    });
  }
};
