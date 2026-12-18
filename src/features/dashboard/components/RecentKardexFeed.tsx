import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  PackageOpen,
  Scissors,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import type { KardexMovement, KardexMovementType } from '@/types/inventory';
import { formatDateTimePE, formatPEN } from '@/utils/formatters';
import { cn } from '@/utils/cn';

interface RecentKardexFeedProps {
  movements: KardexMovement[];
  onViewAllKardex: () => void;
}

const TYPE_META: Record<
  KardexMovementType,
  { label: string; icon: typeof ArrowDownLeft; pill: string; sign: string }
> = {
  ENTRADA: {
    label: 'Entrada',
    icon: ArrowDownLeft,
    pill: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    sign: '+',
  },
  SALIDA: {
    label: 'Salida',
    icon: ArrowUpRight,
    pill: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
    sign: '-',
  },
  APERTURA_CAJA: {
    label: 'Apertura Caja',
    icon: PackageOpen,
    pill: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
    sign: '',
  },
  EXTRACCION_PARCIAL: {
    label: 'Extracción Caja',
    icon: Scissors,
    pill: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300',
    sign: '',
  },
  MERMA: {
    label: 'Merma',
    icon: Trash2,
    pill: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
    sign: '-',
  },
  TRASLADO: {
    label: 'Traslado',
    icon: ArrowLeftRight,
    pill: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
    sign: '',
  },
  AJUSTE: {
    label: 'Ajuste',
    icon: SlidersHorizontal,
    pill: 'bg-slate-500/12 text-slate-700 dark:text-slate-300',
    sign: '',
  },
};

export function RecentKardexFeed({ movements, onViewAllKardex }: RecentKardexFeedProps) {
  const recent = movements.slice(0, 5);

  return (
    <GlassCard className="gsap-stagger flex flex-col">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Últimos Movimientos del Kardex
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Auditoría en tiempo real de entradas, salidas y aperturas
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAllKardex}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white/60 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
        >
          Ver Kardex
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>

      <div className="space-y-2.5">
        {recent.map((mov) => {
          const meta = TYPE_META[mov.type] ?? TYPE_META.AJUSTE;
          const Icon = meta.icon;
          return (
            <div
              key={mov.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-white/55 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.03]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                    meta.pill
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {mov.productName}
                    </p>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium',
                        meta.pill
                      )}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {mov.reason} · {formatDateTimePE(mov.timestamp)}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="font-mono-num text-xs font-semibold text-slate-900 dark:text-white">
                  {meta.sign}
                  {mov.quantity} und
                </p>
                <p className="font-mono-num text-[10px] text-slate-500 dark:text-slate-400">
                  Saldo: {mov.resultingStock} · {formatPEN(mov.totalPEN)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
