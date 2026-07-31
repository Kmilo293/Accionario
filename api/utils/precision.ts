export const PRECISION = 10000;

export function toStored(value: number): number {
  return Math.round(value * PRECISION);
}

export function fromStored(value: number): number {
  return value / PRECISION;
}
