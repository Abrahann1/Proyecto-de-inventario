/**
 * Formatea un monto numérico en Soles peruanos (S/).
 * Ejemplo: 1250.5 -> "S/ 1,250.50"
 */
export function formatPEN(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `S/ ${formatted}`;
}

/**
 * Formatea un número entero o decimal con separadores de miles.
 */
export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US').format(safe);
}

/**
 * Formatea una fecha ISO (YYYY-MM-DD o timestamp) en formato peruano legible.
 */
export function formatDatePE(dateInput: string): string {
  if (!dateInput) return '—';
  const date = new Date(dateInput.includes('T') ? dateInput : `${dateInput}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateInput;
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Formatea fecha y hora corta para el Kardex.
 */
export function formatDateTimePE(dateInput: string): string {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return dateInput;
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Calcula días restantes hasta una fecha de vencimiento (YYYY-MM-DD).
 * Positivo = días restantes; Negativo = días vencido.
 */
export function getDaysUntilExpiry(expiryDate?: string): number | null {
  if (!expiryDate) return null;
  const target = new Date(`${expiryDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Determina el estado de stock de un producto.
 */
export type StockHealth = 'optimal' | 'low' | 'critical' | 'out';

export function getStockHealth(totalUnits: number, minStock: number): StockHealth {
  if (totalUnits <= 0) return 'out';
  if (totalUnits <= Math.max(1, Math.floor(minStock * 0.5))) return 'critical';
  if (totalUnits <= minStock) return 'low';
  return 'optimal';
}
