import { prisma } from '../client';
import { fromStored } from '../utils/precision';

export const inventarioService = {
  async obtenerPorUsuario(usuarioId: number) {
    const lotes = await prisma.inventario.findMany({
      where: { usuarioId },
      include: {
        accion: {
          include: {
            moneda: true
          }
        },
        moneda: true
      },
      orderBy: { fecha_adquisicion: 'desc' }
    });

    const transacciones = await prisma.transaccion.findMany({
      where: { usuarioId, tipo: 'COMPRA' },
      include: {
        adicionales: true
      }
    });

    const adicionalesPorOrigen = new Map<number, number>();
    for (const tx of transacciones) {
      const suma = tx.adicionales.reduce((acc, ad) => acc + fromStored(ad.montoCalculado), 0);
      adicionalesPorOrigen.set(tx.id, suma);
    }

    return lotes.map((lote) => ({
      id: lote.id,
      accionId: lote.accionId,
      usuarioId: lote.usuarioId,
      monedaId: lote.monedaId,
      accion: lote.accion,
      moneda: lote.moneda,
      cantidad: lote.cantidad_disponible,
      precioCompraPromedio: fromStored(lote.precio_compra),
      totalAdicionales: adicionalesPorOrigen.get(lote.transaccion_origen_id) || 0,
      ultimaFecha: lote.fecha_adquisicion
    }));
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
