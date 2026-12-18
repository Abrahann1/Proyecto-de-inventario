import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AlertTriangle, CalendarClock, Layers, TrendingUp, Wallet } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { formatNumber, formatPEN } from '@/utils/formatters';
import { cn } from '@/utils/cn';

interface KpiCardsProps {
  totalInvestedPEN: number;
  projectedProfitPEN: number;
  realizedProfitPEN: number;
  marginPercent: number;
  totalSkus: number;
  totalUnits: number;
  criticalCount: number;
  expiringCount: number;
  onFilterLowStock: () => void;
  onFilterExpiring: () => void;
}

function useAnimatedValue(target: number, duration = 0.85) {
  const [display, setDisplay] = useState(0);
  const tracker = useRef({ val: 0 });

  useEffect(() => {
    const obj = tracker.current;
    const tween = gsap.to(obj, {
      val: target,
      duration,
      ease: 'power3.out',
      onUpdate: () => {
        setDisplay(obj.val);
      },
    });
    return () => {
      tween.kill();
    };
  }, [target, duration]);

  return display;
}

export function KpiCards({
  totalInvestedPEN,
  projectedProfitPEN,
  realizedProfitPEN,
  marginPercent,
  totalSkus,
  totalUnits,
  criticalCount,
  expiringCount,
  onFilterLowStock,
  onFilterExpiring,
}: KpiCardsProps) {
  const animInvested = useAnimatedValue(totalInvestedPEN);
  const animProjectedProfit = useAnimatedValue(projectedProfitPEN);
  const animSkus = useAnimatedValue(totalSkus, 0.7);
  const animCritical = useAnimatedValue(criticalCount, 0.65);
  const animExpiring = useAnimatedValue(expiringCount, 0.65);

  const cards = [
    {
      id: 'invested',
      label: 'Cantidad Invertida',
      value: formatPEN(animInvested),
      subtext: `${formatNumber(totalUnits)} unidades base al costo`,
      icon: Wallet,
      accent: 'text-indigo-600 dark:text-indigo-400',
      iconBg: 'bg-indigo-500/12 border-indigo-500/20',
      badge: 'Capital en S/',
      badgeColor: 'text-indigo-700 bg-indigo-500/10 dark:text-indigo-300',
      onClick: undefined,
    },
    {
      id: 'profit',
      label: 'Ganancias',
      value: formatPEN(animProjectedProfit),
      subtext: `Real ventas: ${formatPEN(realizedProfitPEN)}`,
      icon: TrendingUp,
      accent: 'text-emerald-600 dark:text-emerald-400',
      iconBg: 'bg-emerald-500/12 border-emerald-500/20',
      badge: `Margen ${marginPercent.toFixed(1)}%`,
      badgeColor: 'text-emerald-700 bg-emerald-500/10 dark:text-emerald-300',
      onClick: undefined,
    },
    {
      id: 'skus',
      label: 'Total de Productos / SKUs',
      value: formatNumber(Math.round(animSkus)),
      subtext: '5 categorías · Stock en SQLite',
      icon: Layers,
      accent: 'text-sky-600 dark:text-sky-400',
      iconBg: 'bg-sky-500/12 border-sky-500/20',
      badge: 'Catálogo activo',
      badgeColor: 'text-sky-700 bg-sky-500/10 dark:text-sky-300',
      onClick: undefined,
    },
    {
      id: 'critical',
      label: 'Alertas de Stock Crítico',
      value: formatNumber(Math.round(animCritical)),
      subtext: 'Bajo stock mínimo o agotados',
      icon: AlertTriangle,
      accent: 'text-amber-600 dark:text-amber-400',
      iconBg: 'bg-amber-500/12 border-amber-500/20',
      badge: 'Reposición',
      badgeColor: 'text-amber-700 bg-amber-500/10 dark:text-amber-300',
      onClick: onFilterLowStock,
    },
    {
      id: 'expiring',
      label: 'Próximos a Vencer',
      value: formatNumber(Math.round(animExpiring)),
      subtext: 'Perecibles (<= 45 días)',
      icon: CalendarClock,
      accent: 'text-rose-600 dark:text-rose-400',
      iconBg: 'bg-rose-500/12 border-rose-500/20',
      badge: 'Control lotes',
      badgeColor: 'text-rose-700 bg-rose-500/10 dark:text-rose-300',
      onClick: onFilterExpiring,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <GlassCard
            key={card.id}
            onClick={card.onClick}
            className={cn(
              'gsap-stagger group relative overflow-hidden transition-transform duration-200 hover:-translate-y-0.5',
              card.onClick && 'cursor-pointer'
            )}
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </p>
                <p className="font-mono-num mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                  {card.value}
                </p>
              </div>
              <div
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                  card.iconBg,
                  card.accent
                )}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={1.75} />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 dark:border-white/8">
              <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {card.subtext}
              </span>
              <span
                className={cn(
                  'font-mono-num shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium',
                  card.badgeColor
                )}
              >
                {card.badge}
              </span>
            </div>
          </GlassCard>
        );
      })}
    </div>
  );
}
