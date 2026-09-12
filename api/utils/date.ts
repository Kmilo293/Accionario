export function isDateString(value: string): boolean {
  if (typeof value !== "string") return false;

  const date = new Date(value);

  return !isNaN(date.getTime());
}
