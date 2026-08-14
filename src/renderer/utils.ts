export const errorMessage = (err: any): string => {
  if (!err) return 'Error desconocido';
  const msg = typeof err === 'string' ? err : err.message;
  if (!msg) return 'Error desconocido';
  return msg.replace(/^Error invoking remote method '[^']*': Error: /, '');
};
