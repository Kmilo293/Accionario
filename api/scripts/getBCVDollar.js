const path = require('path');
const sqlite3 = require(path.join(__dirname, '..', '..', 'db', 'SQLite', 'node_modules', 'sqlite3')).verbose();

const DB_PATH = process.argv[2] || path.join(__dirname, '..', '..', 'db', 'AccionarioDB');
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) console.error('Error conectando a SQLite:', err);
});

function run(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, (err) => (err ? reject(err) : resolve()));
    });
}

function all(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
    });
}

async function descargarHistoricoBCV() {
    console.log("Conectando con la API historica de DolarApi...");

    try {
        // Asegura que el INSERT OR IGNORE no duplique fechas ya existentes
        await run(`
            CREATE UNIQUE INDEX IF NOT EXISTS idx_tasas_cambio_unico
            ON tasas_cambio (fecha, moneda_origen_id, moneda_destino_id)
        `);

        const respuesta = await fetch('https://ve.dolarapi.com/v1/historicos/dolares/oficial');

        if (!respuesta.ok) {
            throw new Error(`Error de conexión HTTP: ${respuesta.status}`);
        }

        const datos = await respuesta.json();

        // No re-procesar fechas que ya están en la base de datos
        const rows = await all('SELECT MAX(fecha) AS max_fecha FROM tasas_cambio');
        const fechaInicio = rows[0]?.max_fecha || '2026-01-01';

        const historicoFiltrado = datos.filter(item => {
            if (!item.fecha) return false;
            const fechaNormalizada = item.fecha.replace(/\//g, '-');
            const fechaSQL = fechaNormalizada.split('T')[0];
            return fechaSQL >= fechaInicio;
        });

        console.log(`Se insertaran ${historicoFiltrado.length} tasas nuevas (desde ${fechaInicio}). Guardando en SQLite...`);

        const idMonedaUSD = 2;
        const idMonedaBS = 1;

        await run('BEGIN TRANSACTION');
        try {
            for (const dato of historicoFiltrado) {
                const fechaNormalizada = dato.fecha.replace(/\//g, '-');
                const fechaSQL = fechaNormalizada.split('T')[0];
                const tasa = Math.round(dato.promedio * 10000);

                await run(
                    `INSERT OR IGNORE INTO tasas_cambio (fecha, moneda_origen_id, moneda_destino_id, tasa)
                     VALUES (?, ?, ?, ?)`,
                    [fechaSQL, idMonedaUSD, idMonedaBS, tasa]
                );
            }
            await run('COMMIT');
            console.log('Historico de tasas del BCV insertado correctamente.');
        } catch (e) {
            await run('ROLLBACK');
            throw e;
        }

    } catch (error) {
        console.error('Ocurrio un error al extraer los datos:', error.message);
    } finally {
        db.close();
    }
}

descargarHistoricoBCV();
