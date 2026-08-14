const path = require('path');
const sqlite3 = require('sqlite3');

// 1. Configuración de Base de Datos y Parámetros
const DB_PATH = process.argv[2] || path.join(__dirname, '..', '..', 'db', 'AccionarioDB');
const db = new sqlite3.Database(DB_PATH);

// Rango de fechas por defecto: desde el año 2026 hasta el día de hoy (hora local)
const now = new Date();
const year = now.getFullYear();
const month = String(now.getMonth() + 1).padStart(2, '0');
const day = String(now.getDate()).padStart(2, '0');
const FECHA_MAX = `${year}-${month}-${day}`;
const FECHA_MIN = '2026-01-01';

/**
 * Suma días a una fecha ISO 'YYYY-MM-DD'
 */
function sumarDias(fechaISO, dias) {
    const [y, m, d] = fechaISO.split('-').map(Number);
    const dt = new Date(y, m - 1, d + dias);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/**
 * Convierte fechas del formato 'DD/MM/YYYY' o 'YYYY-MM-DD' a formato Estándar ISO 'YYYY-MM-DD'
 */
function parseFecha(fecStr) {
    if (!fecStr) return null;
    if (fecStr.includes('/')) {
        const parts = fecStr.split('/');
        if (parts.length === 3) {
            const day = parts[0].padStart(2, '0');
            const month = parts[1].padStart(2, '0');
            const year = parts[2];
            return `${year}-${month}-${day}`;
        }
    }
    return fecStr;
}

/**
 * Formatea cadenas numéricas venezolanas (ej: "1.500,50" o "0,04") a números flotantes JS
 */
function parsePrecio(precioStr) {
    if (precioStr === null || precioStr === undefined) return null;
    const raw = typeof precioStr === 'number' ? precioStr : parseFloat(precioStr.toString().trim().replace(/\./g, '').replace(',', '.'));
    return isNaN(raw) ? null : Math.round(raw * 10000);
}

/**
 * Realiza la petición POST directa al endpoint de AJAX de la Bolsa de Valores de Caracas
 */
async function fetchPage(simbolo, minDate, maxDate, page = 0) {
    const body = new URLSearchParams({
        simbolo,
        min: minDate,
        max: maxDate,
        page: page.toString()
    });

    const res = await fetch('https://www.bolsadecaracas.com/wp-admin/admin-ajax.php?action=getOperacionesHistorico', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'X-Requested-With': 'XMLHttpRequest'
        },
        body: body.toString()
    });

    if (!res.ok) throw new Error(`Error en la respuesta HTTP: status ${res.status}`);
    return await res.json();
}

(async () => {
    console.log('===============================================================');
    console.log(' SCRAPER DE PRECIOS HISTORICOS - BOLSA DE VALORES DE CARACAS');
    console.log('===============================================================');
    console.log(` Periodo de busqueda: ${FECHA_MIN} -> ${FECHA_MAX}`);


    // Extraer empresas registradas en la tabla 'acciones'
    const acciones = await new Promise((resolve, reject) => {
        db.all("SELECT id, simbolo, moneda_id, fecha_ultimo_precio FROM acciones", (err, rows) => {
            if (err) reject(err); else resolve(rows);
        });
    });

    console.log(` Se encontraron ${acciones.length} acciones en la base de datos.\n`);

    let totalGlobalInsertados = 0;

    for (const accion of acciones) {

        if(accion.fecha_ultimo_precio === FECHA_MAX){
            continue;
        }

        process.stdout.write(` Procesando [${accion.simbolo.padEnd(7)}] ... `);
        try {
            // Consulta incremental: desde el día posterior a la última fecha registrada.
            // Si no hay fecha previa, se consulta desde FECHA_MIN para garantizar integridad.


            const fechaMinAccion = accion.fecha_ultimo_precio
                ? sumarDias(accion.fecha_ultimo_precio, 1)
                : FECHA_MIN;

            // Consulta inicial para obtener número total de páginas y registros
            const dataPage0 = await fetchPage(accion.simbolo, fechaMinAccion, FECHA_MAX, 0);
            const hayDatos = dataPage0 && Array.isArray(dataPage0.historico) && dataPage0.historico.length > 0;

            if (!hayDatos) {
                console.log(`WARN: Sin operaciones en el período.`);
                continue;
            }

            // En la API de la BVC, pagination.total indica el número total de registros (10 por página).
            // pagination.pages devuelve el índice máximo de página (ej: 18 para 185 registros).
            // Por ende, la cantidad total de páginas es Math.ceil(total / 10) o pages + 1.
            const totalRecords = dataPage0?.pagination?.total || dataPage0.historico.length;
            const totalPages = totalRecords > 0
                ? Math.ceil(totalRecords / 10)
                : (dataPage0?.pagination?.pages !== undefined ? dataPage0.pagination.pages + 1 : 1);

            // Descarga concurrente por lotes de 10 páginas para maximizar velocidad
            const BATCH_SIZE = 10;
            const allItems = [];

            // Añadir los items de la página 0 ya obtenidos
            allItems.push(...dataPage0.historico);

            // Descargar las páginas restantes a partir de la página 1
            for (let p = 1; p < totalPages; p += BATCH_SIZE) {
                const batch = [];
                for (let i = p; i < Math.min(p + BATCH_SIZE, totalPages); i++) {
                    batch.push(fetchPage(accion.simbolo, fechaMinAccion, FECHA_MAX, i));
                }
                const batchResults = await Promise.all(batch);
                batchResults.forEach(res => {
                    if (res && Array.isArray(res.historico)) {
                        allItems.push(...res.historico);
                    }
                });
            }

            // Filtrar y deduplicar por fecha (dando prioridad al Mercado Regular 'R')
            const registrosPorFecha = new Map();

            for (const item of allItems) {
                const fechaSQL = parseFecha(item.FEC);
                const precio = parsePrecio(item.PRECIO_CIE);

                if (!fechaSQL || precio === null) continue;

                if (!registrosPorFecha.has(fechaSQL) || item.TIPO_OP === 'R') {
                    registrosPorFecha.set(fechaSQL, {
                        fecha: fechaSQL,
                        precio: precio
                    });
                }
            }

            // Guardar en la base de datos dentro de una transacción acelerada
            const registrosFinales = Array.from(registrosPorFecha.values());

            await new Promise((resolve, reject) => {
                db.serialize(() => {
                    db.run("BEGIN TRANSACTION");
                    const stmt = db.prepare(`
                        INSERT INTO historial_precios (accion_id, fecha, precio_cierre, moneda_id)
                        VALUES (?, ?, ?, ?)
                        ON CONFLICT(accion_id, fecha) DO UPDATE SET
                            precio_cierre = excluded.precio_cierre,
                            moneda_id = excluded.moneda_id
                    `);

                    for (const reg of registrosFinales) {
                        stmt.run(accion.id, reg.fecha, reg.precio, accion.moneda_id);
                    }

                    stmt.finalize();
                    db.run("COMMIT", (err) => {
                        if (err) reject(err);
                        else resolve();
                    });
                });
            });

            console.log(`OK: ${registrosFinales.length} dias historicos procesados.`);
            totalGlobalInsertados += registrosFinales.length;

            // Actualizar fecha_ultimo_precio con la fecha más reciente procesada
            const maxFecha = registrosFinales.reduce((acc, r) => (r.fecha > acc ? r.fecha : acc), '');
            if (maxFecha) {
                await new Promise((resolve, reject) => {
                    db.run(
                        "UPDATE acciones SET fecha_ultimo_precio = ? WHERE id = ?",
                        [maxFecha, accion.id],
                        (err) => {
                            if (err) reject(err);
                            else resolve();
                        }
                    );
                });
            }

        } catch (err) {
            console.log(`ERROR extrayendo datos: ${err.message}`);
        }
    }


    console.log('Precios descargados correctamente');
    db.close();
})();
