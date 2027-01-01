export function logRequestFailure(module, error) {
  if (import.meta.env?.DEV) console.warn(`[${module}] solicitud fallida`, error?.name);
}
