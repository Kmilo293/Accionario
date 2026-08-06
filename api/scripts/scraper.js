const path = require('path');
const sqlite3 = require(path.join(__dirname, '..', '..', 'db', 'SQLite', 'node_modules', 'sqlite3')).verbose();

// 1. Configuración de Base de Datos y Parámetros
const DB_PATH = process.argv[2] || path.join(__dirname, '..', '..', 'db', 'AccionarioDB');
const db = new sqlite3.Database(DB_PATH);

// Rango de fechas por defecto: desde el año 2026 hasta el día de hoy
const FECHA_MIN = '2026-01-01'; 
const FECHA_MAX = new Date().toISOString().split('T')[0];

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

/**
 * Prepara la tabla e índices requeridos en SQLite según Schema.sql
 */
async function inicializarBaseDatos() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run(`
                CREATE TABLE IF NOT EXISTS historial_precios (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    accion_id INTEGER NOT NULL,
                    fecha TEXT NOT NULL,
                    precio_cierre INTEGER NOT NULL,
                    moneda_id INTEGER NOT NULL,
                    FOREIGN KEY (accion_id) REFERENCES acciones (id),
                    FOREIGN KEY (moneda_id) REFERENCES monedas (id)
                )
            `);

            db.run(`
                CREATE UNIQUE INDEX IF NOT EXISTS idx_historial_precios_accion_fecha 
                ON historial_precios(accion_id, fecha)
            `, (err) => {
                if (err) reject(err);
                else resolve();
            });
        });
    });
}

(async () => {
    console.log('===============================================================');
    console.log(' SCRAPER DE PRECIOS HISTORICOS - BOLSA DE VALORES DE CARACAS');
    console.log('===============================================================');
    console.log(` Periodo de busqueda: ${FECHA_MIN} -> ${FECHA_MAX}`);

    await inicializarBaseDatos();

    // Extraer empresas registradas en la tabla 'acciones'
    const acciones = await new Promise((resolve, reject) => {
        db.all("SELECT id, simbolo, moneda_id FROM acciones", (err, rows) => {
            if (err) reject(err); else resolve(rows);
        });
    });

    console.log(` Se encontraron ${acciones.length} acciones en la base de datos.\n`);

    let totalGlobalInsertados = 0;

    for (const accion of acciones) {
        process.stdout.write(` Procesando [${accion.simbolo.padEnd(7)}] ... `);
        try {
            // No re-descargar períodos ya guardados: usar como fecha mínima la última fecha existente en BD
            const maxRow = await new Promise((resolve, reject) => {
                db.get("SELECT MAX(fecha) AS max_fecha FROM historial_precios WHERE accion_id = ?", [accion.id], (err, row) => {
                    if (err) reject(err); else resolve(row);
                });
            });
            const fechaMinAccion = maxRow?.max_fecha || FECHA_MIN;

            // Consulta inicial para obtener número total de páginas
            const dataPage0 = await fetchPage(accion.simbolo, fechaMinAccion, FECHA_MAX, 0);
            const hayDatos = dataPage0 && Array.isArray(dataPage0.historico) && dataPage0.historico.length > 0;

            if (!hayDatos) {
                console.log(`WARN: Sin operaciones nuevas desde ${fechaMinAccion}.`);
                continue;
            }

            // La BVC a veces devuelve pages=0 cuando los datos caben en una sola página;
            // el indicador real de datos es historico.length
            const totalPages = (dataPage0?.pagination?.pages || 1);

            // Descarga concurrente por lotes de 10 páginas para maximizar velocidad
            const BATCH_SIZE = 10;
            const allItems = [];

            for (let p = 0; p < totalPages; p += BATCH_SIZE) {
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
                        INSERT OR IGNORE INTO historial_precios (accion_id, fecha, precio_cierre, moneda_id)
                        VALUES (?, ?, ?, ?)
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

            console.log(`OK: ${registrosFinales.length} dias historicos guardados.`);
            totalGlobalInsertados += registrosFinales.length;

        } catch (err) {
            console.log(`ERROR extrayendo datos: ${err.message}`);
        }
    }

    console.log('===============================================================');
    console.log(' Proceso completado exitosamente!');
    console.log(` Total de registros nuevos insertados en DB: ${totalGlobalInsertados}`);
    console.log('===============================================================');
    db.close();
})();
