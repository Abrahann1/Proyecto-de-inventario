import { cn } from '@/utils/cn';
import type { StockHealth } from '@/utils/formatters';

interface StatusBadgeProps {
  status: StockHealth;
  label?: string;
}

const STATUS_STYLES: Record<StockHealth, { bg: string; dot: string; defaultLabel: string }> = {
  optimal: {
    bg: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-500',
    defaultLabel: 'Óptimo',
  },
  low: {
    bg: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
    dot: 'bg-amber-500',
    defaultLabel: 'Stock Bajo',
  },
  critical: {
    bg: 'bg-orange-500/14 text-orange-700 dark:text-orange-300 border-orange-500/30',
    dot: 'bg-orange-500',
    defaultLabel: 'Crítico',
  },
  out: {
    bg: 'bg-rose-500/14 text-rose-700 dark:text-rose-300 border-rose-500/30',
    dot: 'bg-rose-500',
    defaultLabel: 'Agotado',
  },
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        style.bg
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} />
      {label ?? style.defaultLabel}
    </span>
  );
}
