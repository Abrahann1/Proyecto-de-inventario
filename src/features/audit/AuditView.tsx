import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ClipboardCheck } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { CATEGORIES } from '@/constants/catalog';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import { getProductStockBreakdown, type Category } from '@/types/inventory';
import { formatPEN } from '@/utils/formatters';

export function AuditView() {
  const { products, applyAuditBatch } = useInventory();
  const { pushToast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState<Category>('Escritura');
  const [countedMap, setCountedMap] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.from('.gsap-audit', {
        y: 12,
        opacity: 0,
        duration: 0.38,
        stagger: 0.04,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: containerRef }
  );

  const categoryProducts = products.filter((p) => p.category === selectedCategory);

  const handleApplyAdjustments = async () => {
    const adjustments = categoryProducts
      .map((p) => {
        const systemTotal = getProductStockBreakdown(p).totalUnits;
        const physical = countedMap[p.id];
        if (typeof physical === 'number' && physical >= 0 && physical !== systemTotal) {
          return { productId: p.id, physicalCount: physical };
        }
        return null;
      })
      .filter((item): item is { productId: string; physicalCount: number } => item !== null);

    if (adjustments.length === 0) {
      pushToast({
        variant: 'info',
        title: 'Sin diferencias registradas',
        description: 'Modifica el conteo físico en al menos un producto para ajustar.',
      });
      return;
    }

    setSaving(true);
    const res = await applyAuditBatch(selectedCategory, adjustments);
    setSaving(false);

    if (res.ok) {
      pushToast({
        variant: 'success',
        title: 'Ajustes auditados guardados en SQLite',
        description: res.message,
      });
      setCountedMap({});
    } else {
      pushToast({ variant: 'error', title: 'Error al auditar', description: res.message });
    }
  };

  return (
    <div ref={containerRef} className="mx-auto max-w-[1440px] space-y-5">
      <div className="gsap-audit flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Inventario Físico (Conteo Cíclico)
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Ingresa el conteo real de estantes por categoría para calcular diferencias y auditar ajustes
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleApplyAdjustments()}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          <ClipboardCheck className="h-4 w-4" strokeWidth={1.75} />
          {saving ? 'Aplicando...' : 'Aplicar Ajustes Auditados'}
        </button>
      </div>

      <div className="gsap-audit flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              selectedCategory === cat
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <GlassCard padding="none" className="gsap-audit overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
                <th className="px-4 py-3">Producto / Ubicación</th>
                <th className="px-4 py-3">Stock Sistema</th>
                <th className="px-4 py-3">Conteo Físico Real</th>
                <th className="px-4 py-3">Diferencia</th>
                <th className="px-4 py-3">Impacto (S/)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
              {categoryProducts.map((p) => {
                const systemUnits = getProductStockBreakdown(p).totalUnits;
                const physical = countedMap[p.id] ?? systemUnits;
                const diff = physical - systemUnits;
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
                      <p className="font-mono-num text-[10px] text-slate-400">
                        {p.sku} · {p.locationCode}
                      </p>
                    </td>
                    <td className="font-mono-num px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                      {systemUnits} und
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        value={physical}
                        onChange={(e) =>
                          setCountedMap((prev) => ({
                            ...prev,
                            [p.id]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="font-mono-num w-28 rounded-xl border border-slate-200/90 bg-white/80 px-3 py-1.5 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.05] dark:text-white"
                      />
                    </td>
                    <td
                      className={`font-mono-num px-4 py-3 font-semibold ${
                        diff === 0
                          ? 'text-slate-400'
                          : diff > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {diff > 0 ? `+${diff}` : diff} und
                    </td>
                    <td className="font-mono-num px-4 py-3 text-slate-700 dark:text-slate-200">
                      {formatPEN(diff * p.costPrice)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
