export const PRECISION = 10000;

//Para guardar numeros en la base de datos(en la base de datos solo se puede guardar en enteros para mantener
//la consistencia de los datos)
export function toStored(value: number): number {
  return Math.round(value * PRECISION);
}


export function fromStored(value: number): number {
  return value / PRECISION;
}
