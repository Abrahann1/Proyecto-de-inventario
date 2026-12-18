import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { getProductStockBreakdown, type Category, type Product } from '@/types/inventory';
import { formatPEN } from '@/utils/formatters';

interface CapitalDonutChartProps {
  products: Product[];
}

const CATEGORY_COLORS: Record<Category, string> = {
  'Cuadernos y Papel': '#6366f1',
  Escritura: '#10b981',
  'Arte y Manualidades': '#f59e0b',
  Oficina: '#3b82f6',
  'Mochilas y Accesorios': '#ec4899',
};

export function CapitalDonutChart({ products }: CapitalDonutChartProps) {
  const categoryTotals = new Map<Category, number>();
  let totalCapital = 0;

  for (const product of products) {
    const { valuationPEN } = getProductStockBreakdown(product);
    totalCapital += valuationPEN;
    categoryTotals.set(
      product.category,
      (categoryTotals.get(product.category) ?? 0) + valuationPEN
    );
  }

  const data = Array.from(categoryTotals.entries())
    .map(([name, value]) => ({
      name,
      value: Number(value.toFixed(2)),
      color: CATEGORY_COLORS[name],
      pct: totalCapital > 0 ? Math.round((value / totalCapital) * 100) : 0,
    }))
    .sort((a, b) => b.value - a.value);

  return (
    <GlassCard className="gsap-stagger flex h-full flex-col">
      <div className="mb-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Capital por Categoría
        </h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Distribución del inventario valorizado al costo
        </p>
      </div>

      <div className="relative h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={64}
              outerRadius={88}
              paddingAngle={3}
              stroke="none"
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as (typeof data)[number];
                return (
                  <div className="glass-elevated rounded-xl px-3 py-2 text-xs shadow-xl">
                    <p className="font-semibold text-slate-900 dark:text-white">{item.name}</p>
                    <p className="font-mono-num mt-0.5 font-medium text-indigo-600 dark:text-indigo-300">
                      {formatPEN(item.value)} ({item.pct}%)
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center Total Display */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500">
            Total Invertido
          </span>
          <span className="font-mono-num mt-0.5 text-base font-bold text-slate-900 dark:text-white">
            {formatPEN(totalCapital)}
          </span>
        </div>
      </div>

      <div className="mt-2 space-y-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
        {data.map((item) => (
          <div key={item.name} className="flex items-center justify-between text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-slate-600 dark:text-slate-300">{item.name}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-mono-num font-medium text-slate-900 dark:text-white">
                {formatPEN(item.value)}
              </span>
              <span className="font-mono-num w-8 text-right text-[11px] text-slate-400">
                {item.pct}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
