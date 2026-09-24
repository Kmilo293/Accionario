-- Habilitar las claves foráneas y triggers
PRAGMA foreign_keys = ON;
PRAGMA recursive_triggers = ON;

-- 1. TABLAS SIN DEPENDENCIAS

CREATE TABLE "monedas" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "moneda" VARCHAR(10)
);

CREATE TABLE "usuarios" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "nombre" TEXT NOT NULL
);

-- 2. TABLAS CON SOLO UNA DEPENDENCIA

CREATE TABLE "tasas_cambio" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "fecha" TEXT NOT NULL,
  "moneda_origen_id" INTEGER NOT NULL,
  "moneda_destino_id" INTEGER NOT NULL,
  "tasa" INTEGER NOT NULL, -- Almacenado como entero
  FOREIGN KEY ("moneda_origen_id") REFERENCES "monedas" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("moneda_destino_id") REFERENCES "monedas" ("id") ON DELETE CASCADE
);

CREATE TABLE "acciones" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "simbolo" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "sector" VARCHAR(100) NOT NULL,
  "descripcion" TEXT NOT NULL,
  "moneda_id" INTEGER NOT NULL,
  "fecha_ultimo_precio" TEXT,
  FOREIGN KEY ("moneda_id") REFERENCES "monedas" ("id") ON DELETE CASCADE
);

CREATE TABLE "perfiles_tarifas" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "usuario_id" INTEGER NOT NULL,
  "nombre" VARCHAR(50) NOT NULL,
  FOREIGN KEY ("usuario_id") REFERENCES "usuarios" ("id") ON DELETE CASCADE
);

-- 3. TABLAS CON DEPENDENCIAS SECUNDARIAS O RECURSIVAS

CREATE TABLE "configuracion_tarifas" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "perfil_id" INTEGER NOT NULL,
  "tarifa_base_id" INTEGER, 
  "nombre" VARCHAR(50) NOT NULL,
  "tipo_calculo" VARCHAR(30) NOT NULL,
  "valor" INTEGER NOT NULL, 
  "aplica_a" VARCHAR(10) NOT NULL DEFAULT 'AMBOS',
  FOREIGN KEY ("perfil_id") REFERENCES "perfiles_tarifas" ("id") ON DELETE CASCADE,
  -- Si se borra la tarifa padre, se borran las hijas asociadas
  FOREIGN KEY ("tarifa_base_id") REFERENCES "configuracion_tarifas" ("id") ON DELETE CASCADE 
);

CREATE TABLE "inventario" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "transaccion_origen_id" INTEGER NOT NULL, 
  "accion_id" INTEGER NOT NULL,
  "usuario_id" INTEGER NOT NULL,
  "cantidad_disponible" INTEGER NOT NULL CHECK (cantidad_disponible >= 0),
  "precio_compra" INTEGER NOT NULL, 
  "moneda_id" INTEGER NOT NULL,
  "fecha_adquisicion" TEXT NOT NULL,
  "is_deletable" BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY ("usuario_id") REFERENCES "usuarios" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("accion_id") REFERENCES "acciones" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("moneda_id") REFERENCES "monedas" ("id") ON DELETE CASCADE
);

-- 4. TABLAS CON MÚLTIPLES DEPENDENCIAS CRUZADAS

CREATE TABLE "transacciones" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "accion_id" INTEGER NOT NULL,
  "tipo" TEXT NOT NULL CHECK (tipo IN ('COMPRA', 'VENTA', 'DIVIDENDO_ACCION', 'PERDIDA')),
  "fecha" TEXT NOT NULL,
  "cantidad" INTEGER NOT NULL,
  "precio_unitario" INTEGER NOT NULL,
  "moneda_id" INTEGER NOT NULL,
  "usuario_id" INTEGER NOT NULL,
  "perfil_utilizado_id" INTEGER,
  "lote_afectado_id" INTEGER, 
  FOREIGN KEY ("accion_id") REFERENCES "acciones" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("usuario_id") REFERENCES "usuarios" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("moneda_id") REFERENCES "monedas" ("id") ON DELETE CASCADE,
  -- SET NULL: Si borras el perfil, la transacción se mantiene intacta en el historial
  FOREIGN KEY ("perfil_utilizado_id") REFERENCES "perfiles_tarifas" ("id") ON DELETE SET NULL,
  -- SET NULL: Si el lote es forzosamente borrado, no se borra la transacción de venta histórica
  FOREIGN KEY ("lote_afectado_id") REFERENCES "inventario" ("id") ON DELETE SET NULL
);

CREATE TABLE "dividendos" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "accion_id" INTEGER NOT NULL,
  "fecha" TEXT NOT NULL,
  "moneda_id" INTEGER NOT NULL,
  "monto_total" INTEGER NOT NULL, 
  FOREIGN KEY ("accion_id") REFERENCES "acciones" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("moneda_id") REFERENCES "monedas" ("id") ON DELETE CASCADE
);

CREATE TABLE "historial_precios" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "accion_id" INTEGER NOT NULL,
  "fecha" TEXT NOT NULL,
  "precio_cierre" INTEGER NOT NULL, 
  "moneda_id" INTEGER NOT NULL,
  FOREIGN KEY ("accion_id") REFERENCES "acciones" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("moneda_id") REFERENCES "monedas" ("id") ON DELETE CASCADE
);

CREATE TABLE "adicionales" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "transaccion_id" INTEGER NOT NULL,
  "tarifa_id" INTEGER,
  "nombre" VARCHAR(50) NOT NULL,
  "valor" INTEGER NOT NULL,
  "tipo_calculo" VARCHAR(30) NOT NULL,
  "monto_calculado" INTEGER NOT NULL, 
  -- Si se borra la transacción, se borran sus cobros adicionales (Cascada)
  FOREIGN KEY ("transaccion_id") REFERENCES "transacciones" ("id") ON DELETE CASCADE,
  -- Si se borra la configuración de la tarifa, el cobro histórico se queda, solo pierde el vínculo (SET NULL)
  FOREIGN KEY ("tarifa_id") REFERENCES "configuracion_tarifas" ("id") ON DELETE SET NULL
);

-- 5. Índices para optimizar búsquedas
CREATE INDEX idx_historial_precios_accion_id ON historial_precios(accion_id);
CREATE INDEX idx_historial_precios_fecha ON historial_precios(fecha);

CREATE INDEX idx_acciones_simbolo ON acciones(simbolo);

CREATE INDEX idx_transacciones_usuario_id ON transacciones(usuario_id);
CREATE INDEX idx_transacciones_accion_id ON transacciones(accion_id);

-- 6. Vista: inventario + tasa de cambio por fecha y moneda
-- Todos los montos y la tasa quedan en escala ×10000 (enteros), igual que el resto de la BD.
-- total_moneda_1 = total en la moneda con id 1 (Bs.)
-- total_moneda_2 = total en la moneda con id 2 (USD), convertido con la tasa de esa fecha
-- (tasa_bs_usd normalizada a Bs. por USD; maneja ambas direcciones USD→Bs. y Bs.→USD)
DROP VIEW IF EXISTS vw_inventario_totales;
CREATE VIEW vw_inventario_totales AS
SELECT
  i.id                      AS lote_id,
  i.accion_id,
  a.simbolo,
  i.usuario_id,
  i.cantidad_disponible,
  i.moneda_id,
  m.moneda                  AS moneda_nombre,
  i.fecha_adquisicion,
  i.precio_compra,
  (i.cantidad_disponible * i.precio_compra) AS total_moneda_nativa,
  tc.tasa_bs_usd,
  CASE
    WHEN i.moneda_id = 1 THEN (i.cantidad_disponible * i.precio_compra)
    WHEN i.moneda_id = 2 THEN CAST(ROUND((i.cantidad_disponible * i.precio_compra) * tc.tasa_bs_usd / 10000.0) AS INTEGER)
    ELSE NULL
  END AS total_moneda_1,
  CASE
    WHEN i.moneda_id = 2 THEN (i.cantidad_disponible * i.precio_compra)
    WHEN i.moneda_id = 1 THEN CAST(ROUND((i.cantidad_disponible * i.precio_compra) * 10000.0 / tc.tasa_bs_usd) AS INTEGER)
    ELSE NULL
  END AS total_moneda_2
FROM inventario i
JOIN acciones a  ON a.id = i.accion_id
JOIN monedas  m  ON m.id = i.moneda_id
LEFT JOIN (
  SELECT
    fecha,
    CASE
      WHEN moneda_origen_id = 2 AND moneda_destino_id = 1 THEN tasa
      WHEN moneda_origen_id = 1 AND moneda_destino_id = 2 THEN CAST(ROUND(100000000.0 / tasa) AS INTEGER)
      ELSE NULL
    END AS tasa_bs_usd
  FROM tasas_cambio
  WHERE (moneda_origen_id = 2 AND moneda_destino_id = 1)
     OR (moneda_origen_id = 1 AND moneda_destino_id = 2)
  GROUP BY fecha
  HAVING id = MAX(id)
) tc ON tc.fecha = i.fecha_adquisicion
WHERE i.cantidad_disponible > 0;

-- Datos preseteados

INSERT INTO monedas (moneda)
VALUES ('Bs.'), ('USD');

INSERT INTO acciones (simbolo, nombre, sector, descripcion, moneda_id) VALUES 
('ABC.A', 'Banco del Caribe Clase A', 'Financiero', 'Entidad bancaria comercial venezolana de banca universal.', 1),
('ALZ.B', 'Alalza Inversiones Clase B', 'Inversiones', 'Empresa de inversiones y participación de capitales financieros.', 1),
('BNC', 'Banco Nacional de Crédito', 'Financiero', 'Banco Nacional de Crédito, una de las principales instituciones bancarias privadas del país.', 1),
('BPV', 'Banco Provincial', 'Financiero', 'BBVA Provincial, entidad bancaria líder con amplia trayectoria comercial.', 1),
('BVCC', 'Bolsa de Valores de Caracas', 'Financiero', 'Institución privada que provee la infraestructura para el mercado de valores venezolano.', 1),
('BVL', 'Banco de Venezuela', 'Financiero', 'Principal entidad bancaria de carácter público del país.', 1),
('CCP.B', 'Corporación Capital Clase B', 'Inversiones', 'Fondo de inversión con el objetivo de impulsar el sector agrícola y ganadero del país.', 1),
('CGQ', 'Corporación Grupo Químico', 'Industrial', 'Corporación fabricante y comercializadora de productos químicos, resinas y pinturas.', 1),
('CRM.A', 'Corimon Clase A', 'Industrial', 'Empresa holding dedicada a la manufactura de pinturas, químicos y empaques rígidos y flexibles.', 1),
('DOM', 'Domínguez y Compañía', 'Industrial', 'Compañía fabricante de envases de hojalata y aluminio para las industrias de alimentos y bebidas.', 1),
('EFE', 'Productos EFE', 'Alimentos', 'Reconocida empresa productora de helados, filial del conglomerado Empresas Polar.', 1),
('ENV', 'Envases Venezolanos', 'Industrial', 'Manufacturera de envases de vidrio, metal y papel para consumo masivo.', 1),
('FNC', 'Fábrica Nacional de Cementos', 'Construcción', 'Empresa dedicada a la producción, distribución y comercialización de cemento.', 1),
('FNV', 'Fábrica Nacional de Vidrio', 'Industrial', 'Industria orientada a la fabricación de envases y productos derivados del vidrio.', 1),
('GMC.B', 'Grupo Mantra Clase B', 'Inversiones', 'Sociedad de cartera y fondo de inversión con participación en diversas empresas nacionales.', 1),
('GZL', 'Grupo Zuliano', 'Petroquímico', 'Holding de inversiones enfocado fuertemente en la industria petroquímica y de plásticos.', 1),
('ICP.B', 'Inversiones Crecepymes Clase B', 'Inversiones', 'Fondo de capital de riesgo destinado al financiamiento e impulso de pequeñas y medianas empresas.', 1),
('IVC.A', 'INVACA Clase A', 'Inmobiliario', 'Empresa dedicada a la inversión, desarrollo y gestión de activos inmobiliarios.', 1),
('IVC.B', 'INVACA Clase B', 'Inmobiliario', 'Empresa dedicada a la inversión, desarrollo y gestión de activos inmobiliarios (Clase B).', 1),
('MPA', 'MANPA', 'Manufactura', 'Manufacturas de Papel, productora de papel higiénico, servilletas y cuadernos escolares.', 1),
('MTC.B', 'Montesco Clase B', 'Agroindustrial', 'Fondo agroindustrial dedicado a la promoción de las actividades agrícola, pecuaria y agroindustrial.', 1),
('MVZ.A', 'Mercantil Servicios Financieros Clase A', 'Financiero', 'Empresa matriz y holding del Banco Mercantil y sus diversas empresas filiales.', 1),
('MVZ.B', 'Mercantil Servicios Financieros Clase B', 'Financiero', 'Empresa matriz y holding del Banco Mercantil y sus diversas empresas filiales (Clase B).', 1),
('PCP.B', 'Fondo Petrolia Clase B', 'Inversiones', 'Fondo de inversión de capital enfocado históricamente en el sector energético.', 1),
('PGR', 'Proagro', 'Agroindustrial', 'Empresa del sector agroindustrial orientada al procesamiento de alimentos y cría avícola.', 1),
('PTN', 'Protinal', 'Agroindustrial', 'Industria productora de alimentos concentrados para animales, cría y procesamiento de aves.', 1),
('RST', 'Ron Santa Teresa', 'Bebidas', 'Destilería de ron y licores con extensa trayectoria en el mercado nacional e internacional.', 1),
('RST.B', 'Ron Santa Teresa Clase B', 'Bebidas', 'Destilería de ron y licores con extensa trayectoria en el mercado nacional e internacional (Clase B).', 1),
('SVS', 'Siderúrgica Venezolana', 'Siderúrgico', 'Siderúrgica Venezolana, empresa productora de acero, cabillas e insumos para la industria.', 1),
('TDV.D', 'CANTV Clase D', 'Telecomunicaciones', 'Compañía operadora estatal de servicios de telefonía fija, móvil e internet.', 1),
('TPG', 'Telares de Palo Grande', 'Textil', 'Industria manufacturera dedicada a la producción de telas y productos textiles.', 1),
('VNA.B', 'Venealternativa, C.A.','Servicios Financieros','Empresa orientada a soluciones de financiamiento, inversión e intermediación en el mercado alternativo de valores venezolano.', 1);