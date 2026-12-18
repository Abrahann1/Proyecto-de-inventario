import { AlertCircle, ArrowUpRight, ShoppingCart } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import { getProductStockBreakdown, type Product } from '@/types/inventory';
import { formatPEN, getStockHealth } from '@/utils/formatters';

interface UrgentRestockListProps {
  products: Product[];
  onInspectProduct: (product: Product) => void;
  onViewAllLowStock: () => void;
}

export function UrgentRestockList({
  products,
  onInspectProduct,
  onViewAllLowStock,
}: UrgentRestockListProps) {
  const { registerMovement } = useInventory();
  const { pushToast } = useToast();

  const urgentItems = products
    .map((product) => {
      const breakdown = getProductStockBreakdown(product);
      const health = getStockHealth(breakdown.totalUnits, product.minStock);
      const deficit = Math.max(0, product.minStock - breakdown.totalUnits);
      return { product, breakdown, health, deficit };
    })
    .filter((entry) => entry.health !== 'optimal')
    .sort((a, b) => a.breakdown.totalUnits - b.breakdown.totalUnits)
    .slice(0, 5);

  const handleQuickRestock = async (product: Product) => {
    const suggestedQty = Math.max(product.unitsPerPack, product.minStock * 2);
    const res = await registerMovement({
      productId: product.id,
      type: 'ENTRADA',
      quantity: suggestedQty,
      location: 'Almacén / Depósito',
      reason: `Pedido rápido de reposición desde Dashboard (${suggestedQty} und)`,
      referenceDoc: `OC-RAP-${Math.floor(100 + Math.random() * 900)}`,
    });
    if (res.ok) {
      pushToast({
        variant: 'success',
        title: 'Reposición ingresada al almacén',
        description: `+${suggestedQty} und de ${product.name}`,
      });
    } else {
      pushToast({
        variant: 'error',
        title: 'Error al reponer',
        description: res.message,
      });
    }
  };

  return (
    <GlassCard className="gsap-stagger flex flex-col">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Reposición Urgente
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Productos debajo del stock mínimo configurable
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAllLowStock}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white/60 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
        >
          Ver catálogo
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>

      {urgentItems.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/5 py-8 text-center">
          <AlertCircle className="mb-2 h-5 w-5 text-emerald-500" strokeWidth={1.75} />
          <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
            Todo el catálogo supera el stock mínimo
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {urgentItems.map(({ product, breakdown, health }) => {
            const suggestedOrder = Math.max(product.unitsPerPack, product.minStock * 2);
            return (
              <div
                key={product.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-white/55 px-3.5 py-2.5 transition hover:border-indigo-400/50 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <button
                  type="button"
                  onClick={() => onInspectProduct(product)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {product.name}
                    </p>
                    <StatusBadge status={health} />
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{product.brand}</span>
                    <span className="font-mono-num">
                      Stock: <strong className="text-slate-700 dark:text-slate-200">{breakdown.totalUnits}</strong> / Mín {product.minStock}
                    </span>
                    <span className="font-mono-num hidden sm:inline">
                      Costo pedido: {formatPEN(suggestedOrder * product.costPrice)}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void handleQuickRestock(product)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600/10 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500 dark:hover:text-white"
                >
                  <ShoppingCart className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Reponer +{suggestedOrder}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}
