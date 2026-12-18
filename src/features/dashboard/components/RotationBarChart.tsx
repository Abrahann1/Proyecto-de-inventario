import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { useTheme } from '@/context/ThemeContext';
import type { Product } from '@/types/inventory';
import { formatNumber, formatPEN } from '@/utils/formatters';

interface RotationBarChartProps {
  products: Product[];
}

export function RotationBarChart({ products }: RotationBarChartProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const topProducts = [...products]
    .sort((a, b) => b.monthlyRotation - a.monthlyRotation)
    .slice(0, 7)
    .map((p) => ({
      shortName: p.name.length > 20 ? `${p.name.slice(0, 18)}…` : p.name,
      fullName: p.name,
      brand: p.brand,
      rotation: p.monthlyRotation,
      revenueEstimate: p.monthlyRotation * p.unitPrice,
    }));

  const gridColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.07)';
  const axisColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <GlassCard className="gsap-stagger flex h-full flex-col">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Productos con Mayor Rotación
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
              <TrendingUp className="h-3 w-3" strokeWidth={1.75} />
              Últimos 30 días
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Top 7 SKUs por unidades base despachadas en mostrador y listas
          </p>
        </div>
      </div>

      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={topProducts}
            margin={{ top: 8, right: 8, left: -12, bottom: 16 }}
            barCategoryGap="24%"
          >
            <defs>
              <linearGradient id="rotationBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isDark ? '#818cf8' : '#4f46e5'} stopOpacity={0.95} />
                <stop offset="100%" stopColor={isDark ? '#4f46e5' : '#6366f1'} stopOpacity={0.65} />
              </linearGradient>
              <linearGradient id="rotationTopGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity={0.98} />
                <stop offset="100%" stopColor="#059669" stopOpacity={0.75} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
            <XAxis
              dataKey="shortName"
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval={0}
              angle={-14}
              textAnchor="end"
              height={52}
            />
            <YAxis
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{
                fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(99,102,241,0.06)',
                radius: 8,
              }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as (typeof topProducts)[number];
                return (
                  <div className="glass-elevated rounded-xl px-3.5 py-2.5 text-xs shadow-xl">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {item.fullName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Marca: {item.brand}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-slate-200/70 pt-1.5 dark:border-white/10">
                      <span className="text-slate-500 dark:text-slate-400">Rotación:</span>
                      <span className="font-mono-num font-semibold text-indigo-600 dark:text-indigo-300">
                        {formatNumber(item.rotation)} und
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500 dark:text-slate-400">Venta est.:</span>
                      <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-300">
                        {formatPEN(item.revenueEstimate)}
                      </span>
                    </div>
                  </div>
                );
              }}
            />
            <Bar dataKey="rotation" radius={[10, 10, 0, 0]} maxBarSize={44}>
              {topProducts.map((_, idx) => (
                <Cell
                  key={idx}
                  fill={idx === 0 ? 'url(#rotationTopGrad)' : 'url(#rotationBarGrad)'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
