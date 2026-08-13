import { prisma } from '../client';
import { fromStored, toStored } from '../utils/precision';

export interface RegistrarTransaccionInput {
  accionId: number;
  fecha: string;
  cantidad: number;
  precioUnitario: number;
  monedaId: number;
  usuarioId: number;
  perfilTarifaId?: number;
}

export interface RegistrarCompraItemInput {
  accionId: number;
  cantidad: number;
  precioUnitario: number;
  monedaId: number;
}

export interface RegistrarComprasInput {
  usuarioId: number;
  fecha: string;
  perfilTarifaId?: number;
  items: RegistrarCompraItemInput[];
}

export interface EmitirDividendoInput {
  accionId: number;
  fecha: string;
  costoNuevaAccion: number;
  forma: 'cantidad' | 'proporcion' | 'porcentaje';
  cantidad?: number;
  denominador?: number;
  porcentaje?: number;
}

interface LoteReparto {
  loteId: number;
  cantidad: number;
}

function repartirProRata(lotes: LoteReparto[], totalNuevas: number): Map<number, number> {
  const totalPoseidas = lotes.reduce((acc, l) => acc + l.cantidad, 0);
  if (totalPoseidas <= 0) return new Map();

  const resultado = new Map<number, number>();
  const conResiduo: { loteId: number; residuo: number }[] = [];
  let asignadas = 0;

  for (const lote of lotes) {
    const exacto = (lote.cantidad * totalNuevas) / totalPoseidas;
    const base = Math.floor(exacto);
    resultado.set(lote.loteId, base);
    asignadas += base;
    if (exacto - base > 0) conResiduo.push({ loteId: lote.loteId, residuo: exacto - base });
  }

  let sobrante = totalNuevas - asignadas;
  conResiduo.sort((a, b) => b.residuo - a.residuo);

  for (const l of conResiduo) {
    if (sobrante <= 0) break;
    resultado.set(l.loteId, (resultado.get(l.loteId) || 0) + 1);
    sobrante--;
  }

  return resultado;
}

function mapTransaccion(tx: any) {
  if (!tx) return tx;
  return {
    ...tx,
    precioUnitario: fromStored(tx.precioUnitario),
    adicionales: tx.adicionales?.map((ad: any) => ({
      ...ad,
      montoCalculado: fromStored(ad.montoCalculado),
      valor: fromStored(ad.valor)
    }))
  };
}

function redondear2(stored: number): number {
  return Math.round(stored / 100) * 100;
}

function calcularMonto(tipoCalculo: string, baseStored: number, valorStored: number): number {
  if (tipoCalculo === 'PORCENTAJE') {
    return redondear2(Math.round((baseStored * valorStored) / 1000000));
  }
  return redondear2(valorStored);
}

async function crearAdicional(tx: any, transaccionId: number, regla: any, montoStored: number) {
  return await tx.adicional.create({
    data: {
      transaccionId,
      tarifaId: regla.id,
      nombre: regla.nombre,
      valor: regla.valor,
      tipo_calculo: regla.tipoCalculo,
      montoCalculado: montoStored
    }
  });
}

async function aplicarTarifasEncadenadas(tx: any, transaccionId: number, tarifaBaseId: number, montoBaseStored: number, visitados = new Set<number>()): Promise<number> {
  if (visitados.has(tarifaBaseId)) return 0;
  visitados.add(tarifaBaseId);

  let totalStored = 0;
  const hijas = await tx.configuracionTarifa.findMany({
    where: { tarifaBaseId }
  });

  for (const regla of hijas) {
    const montoStored = calcularMonto(regla.tipoCalculo, montoBaseStored, regla.valor);
    await crearAdicional(tx, transaccionId, regla, montoStored);
    totalStored += montoStored;
    totalStored += await aplicarTarifasEncadenadas(tx, transaccionId, regla.id, montoStored, visitados);
  }

  return totalStored;
}

async function registrarCompraEnTx(tx: any, input: RegistrarTransaccionInput) {
  if (input.cantidad <= 0) {
    throw new Error('La cantidad debe ser mayor a 0');
  }

  const precioUnitarioStored = toStored(input.precioUnitario);

  const transaccion = await tx.transaccion.create({
    data: {
      accionId: input.accionId,
      tipo: "COMPRA",
      fecha: input.fecha,
      cantidad: input.cantidad,
      precioUnitario: precioUnitarioStored,
      monedaId: input.monedaId,
      usuarioId: input.usuarioId,
      perfil_utilizado_id: input.perfilTarifaId ?? null
    }
  });

  let totalAdicionalesStored = 0;

  if (input.perfilTarifaId != null) {
    const reglasBase = await tx.configuracionTarifa.findMany({
      where: {
        perfilId: input.perfilTarifaId,
        tarifaBaseId: null,
        aplicaA: { in: ['COMPRA', 'AMBOS'] }
      }
    });

    const baseStored = input.cantidad * precioUnitarioStored;

    for (const regla of reglasBase) {
      const montoStored = calcularMonto(regla.tipoCalculo, baseStored, regla.valor);
      await crearAdicional(tx, transaccion.id, regla, montoStored);
      totalAdicionalesStored += montoStored;
      totalAdicionalesStored += await aplicarTarifasEncadenadas(tx, transaccion.id, regla.id, montoStored);
    }
  }

  const montoTotalStored = redondear2(input.cantidad * precioUnitarioStored + totalAdicionalesStored);
  const precioCompraStored = Math.round(montoTotalStored / input.cantidad);

  await tx.inventario.create({
    data: {
      transaccion_origen_id: transaccion.id,
      accionId: input.accionId,
      usuarioId: input.usuarioId,
      cantidad_disponible: input.cantidad,
      precio_compra: precioCompraStored,
      monedaId: input.monedaId,
      fecha_adquisicion: input.fecha
    }
  });

  return transaccion;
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

  async registrarCompra(input: RegistrarTransaccionInput) {
    if (input.cantidad <= 0) {
      throw new Error('La cantidad debe ser mayor a 0');
    }

    return await prisma.$transaction((tx) => registrarCompraEnTx(tx, input));
  },

  async registrarCompras(input: RegistrarComprasInput) {
    if (input.items.length === 0) {
      throw new Error('No hay ítems para registrar');
    }

    return await prisma.$transaction(async (tx) => {
      const registradas = [];
      for (const item of input.items) {
        registradas.push(
          await registrarCompraEnTx(tx, {
            ...item,
            fecha: input.fecha,
            usuarioId: input.usuarioId,
            perfilTarifaId: input.perfilTarifaId
          })
        );
      }
      return registradas;
    });
  },

  async emitirDividendo(input: EmitirDividendoInput) {
    if (input.costoNuevaAccion < 0) {
      throw new Error('El costo por acción nueva debe ser mayor a 0');
    }

    const lotes = await prisma.inventario.findMany({
      where: {
        accionId: input.accionId,
        cantidad_disponible: { gt: 0 },
        fecha_adquisicion: { lte: input.fecha }
      },
      include: { accion: true }
    });

    if (lotes.length === 0) {
      throw new Error('No hay acciones de esta empresa en la cuenta antes de la fecha del dividendo');
    }

    const totalPoseidas = lotes.reduce((acc, l) => acc + l.cantidad_disponible, 0);

    let nuevasAcciones: number;
    let factorEmision = 0;
    let fraccionPerdida = 0;
    if (input.forma === 'cantidad') {
      nuevasAcciones = input.cantidad ?? 0;
      factorEmision = nuevasAcciones / totalPoseidas;
    } else {
      let pct = 0;
      if (input.forma === 'proporcion') {
        const d = input.denominador ?? 0;
        if (d <= 0) throw new Error('Proporción inválida');
        pct = 100 / d;
        factorEmision = 1 / d;
      } else {
        pct = input.porcentaje ?? 0;
        factorEmision = pct / 100;
      }
      const exactas = (totalPoseidas * pct) / 100;
      nuevasAcciones = Math.floor(exactas);
      fraccionPerdida = exactas - nuevasAcciones;
    }

    if (!Number.isInteger(nuevasAcciones) || nuevasAcciones <= 0) {
      throw new Error('El dividendo no genera acciones nuevas (revisa la proporción o el porcentaje)');
    }

    const costoNuevaStored = toStored(input.costoNuevaAccion);

    return await prisma.$transaction(async (tx) => {
      let diferencialTotalStored = 0;
      for (const lote of lotes) {
        const precioDiluidoStored = Math.round(lote.precio_compra / (1 + factorEmision));
        diferencialTotalStored += lote.cantidad_disponible * (lote.precio_compra - precioDiluidoStored);
      }
      const precioNuevoBaseStored = Math.round(diferencialTotalStored / nuevasAcciones);
      const valorFraccionStored = Math.round(fraccionPerdida * precioNuevoBaseStored);
      const descuentoPorAccionStored = Math.round(valorFraccionStored / nuevasAcciones);
      const precioNuevoStored = precioNuevoBaseStored + costoNuevaStored - descuentoPorAccionStored;

      if (precioNuevoStored <= 0) {
        throw new Error('El diferencial de precios no genera valor para las acciones nuevas');
      }

      const reparto = repartirProRata(
        lotes.map((l) => ({ loteId: l.id, cantidad: l.cantidad_disponible })),
        nuevasAcciones
      );

      const porLote: { loteOrigenId: number; cantidad: number; fecha: string }[] = [];
      const asignadasPorUsuario = new Map<number, number>();

      for (const lote of lotes) {
        const asignadas = reparto.get(lote.id) || 0;
        if (asignadas <= 0) continue;
        porLote.push({ loteOrigenId: lote.id, cantidad: asignadas, fecha: lote.fecha_adquisicion });
        asignadasPorUsuario.set(
          lote.usuarioId,
          (asignadasPorUsuario.get(lote.usuarioId) || 0) + asignadas
        );
      }

      const transaccionesPorUsuario = new Map<number, number>();
      for (const [usuarioId, cantidad] of asignadasPorUsuario) {
        const transaccion = await tx.transaccion.create({
          data: {
            accionId: input.accionId,
            tipo: 'DIVIDENDO_ACCION',
            fecha: input.fecha,
            cantidad,
            precioUnitario: precioNuevoStored,
            monedaId: lotes[0].accion.monedaId,
            usuarioId
          }
        });
        transaccionesPorUsuario.set(usuarioId, transaccion.id);
      }

      for (const lote of lotes) {
        const asignadas = reparto.get(lote.id) || 0;
        if (asignadas <= 0) continue;

        const transaccionId = transaccionesPorUsuario.get(lote.usuarioId);
        if (transaccionId == null) continue;

        await tx.inventario.create({
          data: {
            transaccion_origen_id: transaccionId,
            accionId: input.accionId,
            usuarioId: lote.usuarioId,
            cantidad_disponible: asignadas,
            precio_compra: precioNuevoStored,
            monedaId: lote.monedaId,
            fecha_adquisicion: lote.fecha_adquisicion
          }
        });
      }

      for (const lote of lotes) {
        const nuevoPrecioStored = Math.round(lote.precio_compra / (1 + factorEmision));

        await tx.inventario.update({
          where: { id: lote.id },
          data: {
            precio_compra: nuevoPrecioStored
          }
        });
      }

      return {
        cantidadTotal: nuevasAcciones,
        porUsuario: Array.from(asignadasPorUsuario, ([usuarioId, cantidad]) => ({
          usuarioId,
          cantidad
        })),
        porLote
      };
    });
  }
};
