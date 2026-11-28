import { prisma } from '../client';
import { fromStored, toStored } from '../utils/precision';


//Inputs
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

export interface RegistrarVentaInput {
  loteId: number;
  usuarioId: number;
  fecha: string;
  cantidad: number;
  precioUnitario: number;
  monedaId: number;
  perfilTarifaId?: number;
}

export interface RegistrarVentaItemInput {
  accionId: number;
  cantidad: number;
  precioUnitario: number;
  monedaId: number;
}

export interface RegistrarVentasInput {
  usuarioId: number;
  fecha: string;
  perfilTarifaId?: number;
  items: RegistrarVentaItemInput[];
}

export interface EmitirDividendoInput {
  accionId: number;
  fecha: string;
  costoNuevaAccion: number;
  forma: 'cantidad' | 'proporcion' | 'porcentaje';
  cantidad?: number;
  denominador?: number;
  porcentaje?: number;
  perdidas?: number;
}

//Auxiliares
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

//Funcion para pasar los datos de las transacciones a la interfaz
function mapTransaccion(tx: any) {
  if (!tx) return tx;
  const precio = fromStored(tx.precioUnitario);
  const totalBruto = tx.cantidad * precio;
  const comisiones = (tx.adicionales || []).reduce((acc: number, ad: any) => acc + fromStored(ad.montoCalculado), 0);
  const totalNeto = tx.tipo === 'VENTA'
    ? totalBruto - comisiones
    : tx.tipo === 'PERDIDA'
      ? -totalBruto
      : totalBruto + comisiones;

  return {
    ...tx,
    precioUnitario: precio,
    totalBruto,
    totalNeto,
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

async function aplicarTarifasOperacion(tx: any, transaccionId: number, perfilTarifaId: number, aplicaA: string[], baseStored: number): Promise<number> {
  let totalStored = 0;
  const reglasBase = await tx.configuracionTarifa.findMany({
    where: {
      perfilId: perfilTarifaId,
      tarifaBaseId: null,
      aplicaA: { in: aplicaA }
    }
  });

  for (const regla of reglasBase) {
    const montoStored = calcularMonto(regla.tipoCalculo, baseStored, regla.valor);
    await crearAdicional(tx, transaccionId, regla, montoStored);
    totalStored += montoStored;
    totalStored += await aplicarTarifasEncadenadas(tx, transaccionId, regla.id, montoStored);
  }

  return totalStored;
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
    totalAdicionalesStored = await aplicarTarifasOperacion(
      tx,
      transaccion.id,
      input.perfilTarifaId,
      ['COMPRA', 'AMBOS'],
      input.cantidad * precioUnitarioStored
    );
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

async function registrarVentaEnTx(tx: any, input: RegistrarVentaInput) {
  if (input.cantidad <= 0) {
    throw new Error('La cantidad debe ser mayor a 0');
  }

  const lote = await tx.inventario.findUnique({
    where: { id: input.loteId }
  });

  if (!lote) {
    throw new Error('Lote no encontrado');
  }
  if (lote.usuarioId !== input.usuarioId) {
    throw new Error('El lote no pertenece al usuario');
  }
  if (input.fecha < lote.fecha_adquisicion) {
    throw new Error('La fecha de venta no puede ser anterior a la fecha de adquisición del lote');
  }
  if (lote.cantidad_disponible < input.cantidad) {
    throw new Error(`Cantidad insuficiente en el lote (disponible: ${lote.cantidad_disponible})`);
  }

  const precioUnitarioStored = toStored(input.precioUnitario);

  const transaccion = await tx.transaccion.create({
    data: {
      accionId: lote.accionId,
      tipo: 'VENTA',
      fecha: input.fecha,
      cantidad: input.cantidad,
      precioUnitario: precioUnitarioStored,
      monedaId: input.monedaId,
      usuarioId: input.usuarioId,
      perfil_utilizado_id: input.perfilTarifaId ?? null,
      lote_afectado_id: lote.id
    }
  });

  if (input.perfilTarifaId != null) {
    await aplicarTarifasOperacion(
      tx,
      transaccion.id,
      input.perfilTarifaId,
      ['VENTA', 'AMBOS'],
      input.cantidad * precioUnitarioStored
    );
  }

  const nuevaCantidad = lote.cantidad_disponible - input.cantidad;

  await tx.inventario.update({
    where: { id: lote.id },
    data: {
      cantidad_disponible: nuevaCantidad,
      is_deletable: false
    }
  });

  return transaccion;
}

//Servicios
export const transaccionesService = {

  async obtenerPorId(id: number){
    const transaccion= await prisma.transaccion.findUnique({
      where:{id: id},
      include:{
        accion:true,
        moneda:true,
        adicionales:{
          include:{
            tarifa:true
          }
        }
      }
    })

    if(!transaccion){
      throw new Error('Transaccion no encontrada');
    }

    return mapTransaccion(transaccion);
  },


  //Obtener transacciones por usuario con paginación offset/limit
  async obtenerPorUsuario(usuarioId: number, params?: { offset?: number; limit?: number }) {
    //Normalizar parámetros de paginación (evita valores inválidos o abusivos)
    const limit = Math.min(Math.max(Number(params?.limit ?? 50) || 50, 1), 200);
    const offset = params?.offset != null && Number(params.offset) >= 0 ? Math.floor(Number(params.offset)) : 0;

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
      orderBy: { fecha: 'desc' },
      take: limit,
      skip: offset
    });

    const total = await prisma.transaccion.count({ where: { usuarioId } });

    return {
      items: items.map(mapTransaccion),
      hasMore: offset + items.length < total,
      total
    };
  },

  //Registrar compra
  async registrarCompra(input: RegistrarTransaccionInput) {
    if (input.cantidad <= 0) {
      throw new Error('La cantidad debe ser mayor a 0');
    }

    return await prisma.$transaction((tx) => registrarCompraEnTx(tx, input));
  },

  //Registrar varias compras (puede funcionar con una o varias)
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

  //Registrar venta
  async registrarVenta(input: RegistrarVentaInput) {
    if (input.cantidad <= 0) {
      throw new Error('La cantidad debe ser mayor a 0');
    }

    return await prisma.$transaction((tx) => registrarVentaEnTx(tx, input));
  },

  //Registrar varias ventas (puede funcionar con una o varias)
  async registrarVentas(input: RegistrarVentasInput) {
    if (input.items.length === 0) {
      throw new Error('No hay ítems para vender');
    }

    return await prisma.$transaction(async (tx) => {
      const registradas = [];
      const planes = [];

      for (const item of input.items) {
        if (item.cantidad <= 0) {
          throw new Error('La cantidad debe ser mayor a 0');
        }

        const lotes = await tx.inventario.findMany({
          where: {
            accionId: item.accionId,
            usuarioId: input.usuarioId,
            cantidad_disponible: { gt: 0 },
            fecha_adquisicion: { lte: input.fecha }
          },
          orderBy: [{ precio_compra: 'asc' }, { id: 'asc' }]
        });

        const disponible = lotes.reduce((acc, l) => acc + l.cantidad_disponible, 0);
        if (disponible < item.cantidad) {
          const accion = await tx.accion.findUnique({
            where: { id: item.accionId },
            select: { simbolo: true }
          });
          throw new Error(
            `Sin acciones suficientes para vender ${item.cantidad} de ${accion?.simbolo ?? `acción #${item.accionId}`} ` +
            `(disponible: ${disponible})`
          );
        }

        planes.push({ item, lotes });
      }

      for (const { item, lotes } of planes) {
        let restante = item.cantidad;
        for (const lote of lotes) {
          if (restante <= 0) break;

          const aVender = Math.min(restante, lote.cantidad_disponible);
          restante -= aVender;

          registradas.push(
            await registrarVentaEnTx(tx, {
              loteId: lote.id,
              usuarioId: input.usuarioId,
              fecha: input.fecha,
              cantidad: aVender,
              precioUnitario: item.precioUnitario,
              monedaId: item.monedaId,
              perfilTarifaId: input.perfilTarifaId
            })
          );
        }
      }

      return registradas;
    });
  },

  //Emitir y registrar dividendo en acciones
  /**
   *  Mediante este proceso se busca emitir dividendos en acciones, este proceso hace con un valor de dilucion, se obtiene la
   * cantidad de las nuevas acciones, el valor de los lotes de acciones se diluyan y generando nuevas acciones de forma proporcional,
   * esto se obteniendo el valor de todas las acciones de la empresa, diluir ese valor, obtener la diferencia (seria el valor total
   * de las nuevas acciones) entre el valor diluido y el valor original, obtener las perdidas debido a que en muchas ocasiones las
   * acciones adicionales no son numeros enteros y en muchas ocasiones se desecha la parte decimal, entonces mediante el factor de
   * dilucion se obtiene el valor de la perdida, se resta al valor de las acciones nuevas, se hace un promedio del valor de las
   * nuevas acciones y se generan en nuevos lotes
  */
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

    const perdidas = input.perdidas ?? 0;
    if (!Number.isInteger(perdidas) || perdidas < 0) {
      throw new Error('Las acciones no entregadas deben ser un número entero mayor o igual a 0');
    }
    if (perdidas >= nuevasAcciones) {
      throw new Error(`Las acciones no entregadas (${perdidas}) deben ser menores que las nuevas acciones (${nuevasAcciones})`);
    }
    const efectivas = nuevasAcciones - perdidas;

    const costoNuevaStored = toStored(input.costoNuevaAccion);

    return await prisma.$transaction(async (tx) => {
      let diferencialTotalStored = 0;
      for (const lote of lotes) {
        const precioDiluidoStored = Math.round(lote.precio_compra / (1 + factorEmision));
        diferencialTotalStored += lote.cantidad_disponible * (lote.precio_compra - precioDiluidoStored);
      }
      const precioNuevoBaseStored = Math.round(diferencialTotalStored / efectivas);
      const valorFraccionStored = Math.round(fraccionPerdida * precioNuevoBaseStored);
      const descuentoPorAccionStored = Math.round(valorFraccionStored / efectivas);
      const precioNuevoStored = precioNuevoBaseStored + costoNuevaStored - descuentoPorAccionStored;

      if (precioNuevoStored <= 0) {
        throw new Error('El diferencial de precios no genera valor para las acciones nuevas');
      }

      const lotesBase = lotes.map((l) => ({ loteId: l.id, cantidad: l.cantidad_disponible }));
      const repartoTotal = repartirProRata(lotesBase, nuevasAcciones);

      let reparto = repartoTotal;
      let repartoPerdida = new Map<number, number>();
      if (perdidas > 0) {
        const asignadasPorUsuarioTotal = new Map<number, number>();
        for (const lote of lotes) {
          const a = repartoTotal.get(lote.id) || 0;
          if (a <= 0) continue;
          asignadasPorUsuarioTotal.set(lote.usuarioId, (asignadasPorUsuarioTotal.get(lote.usuarioId) || 0) + a);
        }

        const usuariosActivos = [...asignadasPorUsuarioTotal.keys()].sort((a, b) => a - b);

        const perdidaPorUsuario = new Map<number, number>();
        const base = Math.floor(perdidas / usuariosActivos.length);
        const resto = perdidas % usuariosActivos.length;
        usuariosActivos.forEach((usuarioId, i) => {
          perdidaPorUsuario.set(usuarioId, base + (i < resto ? 1 : 0));
        });

        let sobranteGlobal = 0;
        for (const usuarioId of usuariosActivos) {
          const perdidaUser = perdidaPorUsuario.get(usuarioId) || 0;
          const tope = asignadasPorUsuarioTotal.get(usuarioId) || 0;
          const real = Math.min(perdidaUser, tope);
          perdidaPorUsuario.set(usuarioId, real);
          sobranteGlobal += perdidaUser - real;
        }
        if (sobranteGlobal > 0) {
          const conMargen = usuariosActivos
            .filter((u) => (perdidaPorUsuario.get(u) || 0) < (asignadasPorUsuarioTotal.get(u) || 0))
            .map((u) => ({ u, margen: (asignadasPorUsuarioTotal.get(u) || 0) - (perdidaPorUsuario.get(u) || 0) }))
            .sort((a, b) => b.margen - a.margen);
          for (const m of conMargen) {
            if (sobranteGlobal <= 0) break;
            const extra = Math.min(sobranteGlobal, m.margen);
            perdidaPorUsuario.set(m.u, (perdidaPorUsuario.get(m.u) || 0) + extra);
            sobranteGlobal -= extra;
          }
        }

        reparto = new Map<number, number>();
        repartoPerdida = new Map<number, number>();
        for (const usuarioId of usuariosActivos) {
          const perdidaUser = perdidaPorUsuario.get(usuarioId) || 0;
          const lotesUser = lotes
            .filter((l) => l.usuarioId === usuarioId && (repartoTotal.get(l.id) || 0) > 0)
            .map((l) => ({ loteId: l.id, cantidad: repartoTotal.get(l.id) as number }));

          if (perdidaUser <= 0) {
            for (const lu of lotesUser) reparto.set(lu.loteId, lu.cantidad);
            continue;
          }

          const perdidasLote = repartirProRata(lotesUser, perdidaUser);
          for (const lu of lotesUser) {
            const quitar = Math.min(perdidasLote.get(lu.loteId) || 0, lu.cantidad);
            const efectivo = lu.cantidad - quitar;
            if (quitar > 0) repartoPerdida.set(lu.loteId, quitar);
            if (efectivo > 0) reparto.set(lu.loteId, efectivo);
          }
        }
      }

      const porLote: { loteOrigenId: number; cantidad: number; fecha: string }[] = [];
      const asignadasPorUsuario = new Map<number, number>();
      const perdidasPorUsuario = new Map<number, number>();

      for (const lote of lotes) {
        const asignadas = reparto.get(lote.id) || 0;
        const perdida = perdidas > 0 ? repartoPerdida.get(lote.id) || 0 : 0;
        if (perdida > 0) {
          perdidasPorUsuario.set(
            lote.usuarioId,
            (perdidasPorUsuario.get(lote.usuarioId) || 0) + perdida
          );
        }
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
            cantidad: (cantidad - perdidas),
            precioUnitario: input.costoNuevaAccion,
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
            fecha_adquisicion: lote.fecha_adquisicion,
            is_deletable: false
          }
        });
      }

      for (const lote of lotes) {
        const nuevoPrecioStored = Math.round(lote.precio_compra / (1 + factorEmision));

        await tx.inventario.update({
          where: { id: lote.id },
          data: {
            precio_compra: nuevoPrecioStored,
            is_deletable: false
          }
        });
      }

      return {
        cantidadTotal: efectivas,
        perdidasTotal: perdidas,
        porUsuario: Array.from(asignadasPorUsuario, ([usuarioId, cantidad]) => ({
          usuarioId,
          cantidad
        })),
        perdidasPorUsuario: Array.from(perdidasPorUsuario, ([usuarioId, cantidad]) => ({
          usuarioId,
          cantidad
        })),
        porLote
      };
    });
  }
};
