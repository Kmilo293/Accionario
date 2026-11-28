import { prisma } from '../client';
import { fromStored, toStored } from '../utils/precision';
import { monedasService } from './monedas.service';
import { accionesService } from './acciones.service';
import { usuariosService } from './usuarios.service';
import { transaccionesService } from './transacciones.service';
import { isDateString } from '../utils/date';
import { Accion, Transaccion } from '@prisma/client';

//Input
export interface CrearInventarioInput {
  accionId: number;
  usuarioId: number;
  cantidad: number;
  precioCompra: number;
  fechaAdquisicion: string;
  transaccionOrigenId: number;
}

//Servicios
export const inventarioService = {

  //Obtener el lote por el id
  async obtenerLotePorID(loteId: number){
    const lote= await prisma.inventario.findUnique({
      where: {id: loteId },
      include: {
        accion: {
          include: {
            moneda: true
          }
        },
        moneda: true
      }
    })

    if(!lote){
      throw new Error('Lote no encontrado');
    }

    return lote;
  },


  //Crear un nuevo lote en inventario
  async crearLote(input: CrearInventarioInput) {

    //Validar campos requeridos
    ///////////Validar accion//////////////
    if (!input.accionId || input.accionId <= 0) {
      throw new Error('El ID de la accion es invalido');
    }

    //Validar existencia de la accion
    const accion: Accion= await accionesService.obtenerPorId(input.accionId);

    //////////////Validar usuario//////////////  
    if (!input.usuarioId || input.usuarioId <= 0) {
      throw new Error('El ID del usuario es invalido');
    }

    //Verificar existencia del usuario
    await usuariosService.obtenerUsuarioPorId(input.usuarioId);

    //////////////Validar cantidad/////////////////
    if (!input.cantidad || input.cantidad <= 0) {
      throw new Error('La cantidad debe ser mayor a 0');
    }

    //Validar que la cantidad sea un entero
    if(!Number.isInteger(input.cantidad)){
      throw Error("La cantidad debe ser un número entero");
    }

    //////////////Validar precio//////////////
    if (input.precioCompra || input.precioCompra < 0) {
      throw new Error('El precio de compra no puede ser negativo');
    }

    //////////////Validar transaccion de origen//////////////
    if (!input.transaccionOrigenId || input.transaccionOrigenId <= 0) {
      throw new Error('El ID de la transaccion de origen es invalido');
    }

    //Verificar que la transaccion existe
    const transaccion: Transaccion= await transaccionesService.obtenerPorId(input.transaccionOrigenId);

    //Verificar que la transaccion sea de compra
    if(!(transaccion.tipo == 'COMPRA' || transaccion.tipo == "DIVIDENDO_ACCION")){
      throw new Error('La transaccion de origen debe ser de compra o dividendo en acciones');
    }

    //Verificar que la transaccion pertenece al usuario
    if(transaccion.usuarioId !== input.usuarioId){
      throw new Error('La transaccion de origen no pertenece al usuario');
    }

    //Verificar que la transaccion es de la misma accion
    if(transaccion.accionId !== input.accionId){
      throw new Error('La transaccion de origen debe ser de la misma accion');
    }

    //Verificar que la cantidad no sea mayor a la cantidad de la transaccion
    if(input.cantidad > transaccion.cantidad){
      throw new Error('La cantidad no puede ser mayor a la cantidad de la transaccion');
    }

    //Validar que la moneda de la accion y de la transaccion sean la misma
    if(accion.monedaId !== transaccion.monedaId){
      throw new Error('La moneda de la accion y la transaccion deben ser la misma');
    }

    //////////////Validar fecha//////////////
    if(!input.fechaAdquisicion){
      throw new Error('La fecha no puede estar vacia');
    }

    if (!isDateString(input.fechaAdquisicion)) {
      throw new Error('La fecha de adquisicion no es valida');
    }


    const precioCompraStored = toStored(input.precioCompra);

    return await prisma.inventario.create({
      data: {
        transaccion_origen_id: input.transaccionOrigenId,
        accionId: input.accionId,
        usuarioId: input.usuarioId,
        cantidad_disponible: input.cantidad,
        precio_compra: precioCompraStored,
        monedaId: accion.monedaId,
        fecha_adquisicion: input.fechaAdquisicion
      },
      include: {
        accion: {
          include: { moneda: true }
        },
        moneda: true
      }
    });
  },

  //Actualizar el lote
  async updateLote(loteId: number, data: Partial<{
    cantidad_disponible: number,
    precio_compra: number,
    monedaId: number,
    fecha_adquisicion: string,
    is_deletable: boolean
  }>){

    //Verificar que el lote existe
    await this.obtenerLotePorID(loteId);

    //Validaciones
    if(data.cantidad_disponible){
      if(data.cantidad_disponible < 0){
        throw Error("La cantidad adquirida no puede ser negativa");
      }
    }

    if(data.precio_compra){
      if(data.precio_compra < 0){
        throw Error("El precio no puede ser negativo");
      }
    }

    if(data.monedaId){
      if(data.monedaId <= 0){
        throw Error("El precio no puede ser negativo");
      }

      const moneda= await monedasService.obtenerMonedaPorId(data.monedaId);

      if(!moneda){
        throw Error("Moneda no encontrada");
      }
    }

    if(data.fecha_adquisicion){

      if(!isDateString(data.fecha_adquisicion)){
        throw Error("La fecha de adición no es valida")
      }
    }

    //Actualizar lote
    return await prisma.inventario.update({
      where: {id: loteId },
      data: data
    })
    
  },


  //Obtener inventario del usuario con paginación offset/limit y filtros server-side
  async obtenerPorUsuario(
    usuarioId: number,
    params?: {
      offset?: number;
      limit?: number;
      filtros?: {
        simbolo?: string;
        fechaDesde?: string;
        fechaHasta?: string;
        rendimientoMin?: number;
      };
    }
  ) {
    //Normalizar parámetros de paginación (evita valores inválidos o abusivos)
    const limit = Math.min(Math.max(Number(params?.limit ?? 50) || 50, 1), 200);
    const offset = params?.offset != null && Number(params.offset) >= 0 ? Math.floor(Number(params.offset)) : 0;
    const f = params?.filtros || {};
    const simbolo = f.simbolo?.trim() || undefined;
    const fechaDesde = f.fechaDesde || undefined;
    const fechaHasta = f.fechaHasta || undefined;
    const rendimientoMin = f.rendimientoMin != null && !Number.isNaN(Number(f.rendimientoMin))
      ? Number(f.rendimientoMin)
      : undefined;

    //WHERE base (usuario y filtros); ni offset ni limit entran aquí para que el COUNT sea global
    const conds = ['v.usuario_id = ?'];
    const args: any[] = [usuarioId];
    if (simbolo) {
      conds.push('v.simbolo LIKE ?');
      args.push(`%${simbolo.toUpperCase()}%`);
    }
    if (fechaDesde) {
      conds.push('v.fecha_adquisicion >= ?');
      args.push(fechaDesde);
    }
    if (fechaHasta) {
      conds.push('v.fecha_adquisicion <= ?');
      args.push(fechaHasta);
    }

    //Base SQL reutilizada por la consulta paginada y por el COUNT (mismo WHERE)
    const base = `FROM vw_inventario_totales v
      LEFT JOIN (
        SELECT h1.accion_id, h1.precio_cierre
        FROM historial_precios h1
        WHERE h1.id = (SELECT MAX(h2.id) FROM historial_precios h2 WHERE h2.accion_id = h1.accion_id)
      ) hp ON hp.accion_id = v.accion_id
      LEFT JOIN (
        SELECT
          CASE
            WHEN moneda_origen_id = 2 AND moneda_destino_id = 1 THEN tasa
            WHEN moneda_origen_id = 1 AND moneda_destino_id = 2 THEN CAST(ROUND(100000000.0 / tasa) AS INTEGER)
            ELSE NULL
          END AS tasa_bs_usd
        FROM tasas_cambio
        WHERE (moneda_origen_id = 2 AND moneda_destino_id = 1)
           OR (moneda_origen_id = 1 AND moneda_destino_id = 2)
        ORDER BY fecha DESC
        LIMIT 1
      ) t ON 1 = 1
      WHERE ${conds.join(' AND ')}`;

    //Subconsulta con columnas calculadas (valor y rendimiento en escalas nativas de la BD);
    //incluye fecha_adquisicion para poder ordenar en la capa exterior
    const inner = `SELECT
         v.lote_id,
         v.precio_compra,
         v.fecha_adquisicion,
         v.total_moneda_1 AS costo_moneda_1,
         v.total_moneda_2 AS costo_moneda_2,
         COALESCE(hp.precio_cierre, v.precio_compra) AS precio_cierre,
         t.tasa_bs_usd,
         CASE
           WHEN v.moneda_id = 2 AND t.tasa_bs_usd IS NOT NULL
             THEN v.cantidad_disponible * COALESCE(hp.precio_cierre, v.precio_compra) * t.tasa_bs_usd / 10000.0
           ELSE v.cantidad_disponible * COALESCE(hp.precio_cierre, v.precio_compra)
         END AS valor_moneda_1,
         CASE
           WHEN v.moneda_id = 1 AND t.tasa_bs_usd IS NOT NULL
             THEN v.cantidad_disponible * COALESCE(hp.precio_cierre, v.precio_compra) * 10000.0 / t.tasa_bs_usd
           ELSE v.cantidad_disponible * COALESCE(hp.precio_cierre, v.precio_compra)
         END AS valor_moneda_2,
         CASE
           WHEN v.total_moneda_1 IS NULL OR v.total_moneda_1 <= 0 THEN NULL
           WHEN v.moneda_id = 2 AND t.tasa_bs_usd IS NOT NULL
             THEN (v.cantidad_disponible * COALESCE(hp.precio_cierre, v.precio_compra) * t.tasa_bs_usd / 10000.0 - v.total_moneda_1) * 100.0 / v.total_moneda_1
           ELSE (v.cantidad_disponible * COALESCE(hp.precio_cierre, v.precio_compra) - v.total_moneda_1) * 100.0 / v.total_moneda_1
         END AS rendimiento_bs
       ${base}`;

    //El filtro de rendimiento se aplica en una capa exterior (SQLite no permite alias en WHERE);
    //LIMIT y OFFSET van al final de la query paginada; el COUNT se hace sin ellos (total global)
    let pageSql: string;
    let totalSql: string;
    const pageArgs = [...args];
    const totalArgs = [...args];
    if (rendimientoMin != null) {
      pageArgs.push(rendimientoMin);
      totalArgs.push(rendimientoMin);
      pageSql = `SELECT * FROM (${inner}) WHERE rendimiento_bs >= ? ORDER BY fecha_adquisicion DESC LIMIT ${limit} OFFSET ${offset}`;
      totalSql = `SELECT COUNT(*) AS total FROM (${inner}) WHERE rendimiento_bs >= ?`;
    } else {
      pageSql = `${inner} ORDER BY v.fecha_adquisicion DESC LIMIT ${limit} OFFSET ${offset}`;
      totalSql = `SELECT COUNT(*) AS total ${base}`;
    }

    const rows: any[] = await prisma.$queryRawUnsafe(pageSql, ...pageArgs);
    const totalRows: any[] = await prisma.$queryRawUnsafe(totalSql, ...totalArgs);
    const total = Number(totalRows[0]?.total || 0);

    const page = rows;
    if (page.length === 0) {
      return { items: [], hasMore: false, total };
    }
    const loteIds = page.map((r) => Number(r.lote_id));

    //Enriquecer con relaciones (accion, moneda) y adicionales solo de los lotes de la página
    const lotes = await prisma.inventario.findMany({
      where: { id: { in: loteIds } },
      include: {
        accion: {
          include: { moneda: true }
        },
        moneda: true
      }
    });
    const lotePorId = new Map(lotes.map((l) => [l.id, l]));

    const origenIds = lotes.map((l) => l.transaccion_origen_id).filter((id): id is number => id != null);
    const transacciones = await prisma.transaccion.findMany({
      where: { id: { in: origenIds }, tipo: 'COMPRA' },
      include: { adicionales: true }
    });
    const adicionalesPorOrigen = new Map<number, number>();
    for (const tx of transacciones) {
      const suma = tx.adicionales.reduce((acc, ad) => acc + fromStored(ad.montoCalculado), 0);
      adicionalesPorOrigen.set(tx.id, suma);
    }

    const items = page.map((r): any | null => {
      const lote = lotePorId.get(Number(r.lote_id));
      if (!lote) return null;

      const precioCierreStored = r.precio_cierre != null ? Number(r.precio_cierre) : null;
      const costoBs = r.costo_moneda_1 != null ? fromStored(Number(r.costo_moneda_1)) : null;
      const costoUsd = r.costo_moneda_2 != null ? fromStored(Number(r.costo_moneda_2)) : null;
      const valorBs = r.valor_moneda_1 != null ? fromStored(Number(r.valor_moneda_1)) : null;
      const valorUsd = r.valor_moneda_2 != null ? fromStored(Number(r.valor_moneda_2)) : null;

      return {
        id: lote.id,
        accionId: lote.accionId,
        usuarioId: lote.usuarioId,
        monedaId: lote.monedaId,
        accion: lote.accion,
        moneda: lote.moneda,
        cantidad: lote.cantidad_disponible,
        isDeletable: lote.is_deletable,
        precioCompraPromedio: fromStored(lote.precio_compra),
        totalAdicionales: adicionalesPorOrigen.get(lote.transaccion_origen_id) || 0,
        ultimaFecha: lote.fecha_adquisicion,
        precioCierre: precioCierreStored != null ? fromStored(precioCierreStored) : null,
        costoBs,
        costoUsd,
        valorBs,
        valorUsd,
        rendimientoBs: costoBs != null && costoBs > 0 && valorBs != null ? ((valorBs - costoBs) / costoBs) * 100 : null,
        rendimientoUsd: costoUsd != null && costoUsd > 0 && valorUsd != null ? ((valorUsd - costoUsd) / costoUsd) * 100 : null
      };
    }).filter((x): x is any => x != null);

    return {
      items,
      hasMore: offset + items.length < total,
      total
    };
  },

  async obtenerTotalesInvertidos(usuarioId: number) {
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT
         COUNT(*) AS total_lotes,
         SUM(total_moneda_1)    AS total_moneda_1,
         SUM(total_moneda_2)    AS total_moneda_2
       FROM vw_inventario_totales
       WHERE usuario_id = ?`,
      usuarioId
    );

    const r = rows[0] || {};
    const totalLotes = Number(r.total_lotes || 0);
    return {
      totalLotes,
      totalMoneda1: r.total_moneda_1 != null ? fromStored(Number(r.total_moneda_1)) : 0,
      totalMoneda2: r.total_moneda_2 != null ? fromStored(Number(r.total_moneda_2)) : 0,
    };
  },

  async obtenerEmpresasEnCartera(usuarioId: number) {
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT COUNT(DISTINCT accion_id) AS empresas
       FROM vw_inventario_totales
       WHERE usuario_id = ?`,
      usuarioId
    );

    return Number(rows[0]?.empresas || 0);
  },

  async obtenerTotalAcciones(usuarioId: number) {
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT SUM(cantidad_disponible) AS total
       FROM vw_inventario_totales
       WHERE usuario_id = ?`,
      usuarioId
    );

    return Number(rows[0]?.total || 0);
  },

  //Eliminar un lote junto con su transacción de origen (solo si is_deletable)
  async eliminarLote(loteId: number, usuarioId: number) {
    const lote = await prisma.inventario.findUnique({
      where: { id: loteId },
      select: { id: true, usuarioId: true, is_deletable: true, transaccion_origen_id: true }
    });

    if (!lote) {
      throw new Error('Lote no encontrado');
    }
    if (lote.usuarioId !== usuarioId) {
      throw new Error('El lote no pertenece al usuario');
    }
    if (!lote.is_deletable) {
      throw new Error('El lote no se puede eliminar porque fue afectado por ventas o dividendos');
    }

    return await prisma.$transaction(async (tx) => {
      await tx.transaccion.deleteMany({
        where: { id: lote.transaccion_origen_id }
      });

      await tx.inventario.delete({
        where: { id: lote.id }
      });

      return { eliminado: true, loteId: lote.id };
    });
  },

  async obtenerTenenciaGlobal(accionId: number) {
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT COALESCE(SUM(cantidad_disponible), 0) AS total
       FROM inventario
       WHERE accion_id = ? AND cantidad_disponible > 0`,
      accionId
    );

    return Number(rows[0]?.total || 0);
  },

  async obtenerPatrimonioActual(usuarioId: number) {
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT
         COUNT(*) AS total_lotes,
         SUM(CASE
           WHEN v.moneda_id = 2 THEN v.cantidad_disponible * COALESCE(hp.precio_cierre, v.precio_compra) * t.tasa_bs_usd / 10000.0
           ELSE v.cantidad_disponible * COALESCE(hp.precio_cierre, v.precio_compra)
         END) AS patrimonio_moneda_1,
         SUM(CASE
           WHEN v.moneda_id = 1 THEN v.cantidad_disponible * COALESCE(hp.precio_cierre, v.precio_compra) * 10000.0 / t.tasa_bs_usd
           ELSE v.cantidad_disponible * COALESCE(hp.precio_cierre, v.precio_compra)
         END) AS patrimonio_moneda_2
       FROM vw_inventario_totales v
       LEFT JOIN (
         SELECT h1.accion_id, h1.precio_cierre
         FROM historial_precios h1
         WHERE h1.id = (SELECT MAX(h2.id) FROM historial_precios h2 WHERE h2.accion_id = h1.accion_id)
       ) hp ON hp.accion_id = v.accion_id
       LEFT JOIN (
         SELECT
           CASE
             WHEN moneda_origen_id = 2 AND moneda_destino_id = 1 THEN tasa
             WHEN moneda_origen_id = 1 AND moneda_destino_id = 2 THEN CAST(ROUND(100000000.0 / tasa) AS INTEGER)
             ELSE NULL
           END AS tasa_bs_usd
         FROM tasas_cambio
         WHERE (moneda_origen_id = 2 AND moneda_destino_id = 1)
            OR (moneda_origen_id = 1 AND moneda_destino_id = 2)
         ORDER BY fecha DESC
         LIMIT 1
       ) t
       WHERE v.usuario_id = ?`,
      usuarioId
    );

    const r = rows[0] || {};
    const totalLotes = Number(r.total_lotes || 0);

    return {
      totalLotes,
      patrimonioBs: r.patrimonio_moneda_1 != null ? fromStored(Number(r.patrimonio_moneda_1)) : 0,
      patrimonioUsd: r.patrimonio_moneda_2 != null ? fromStored(Number(r.patrimonio_moneda_2)) : 0,
      sinTasaBs: totalLotes > 0 && r.patrimonio_moneda_1 == null,
      sinTasaUsd: totalLotes > 0 && r.patrimonio_moneda_2 == null
    };
  },
};
