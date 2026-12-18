import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ArrowLeft, Store, Warehouse } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import { getProductStockBreakdown } from '@/types/inventory';
import { formatNumber, formatPEN } from '@/utils/formatters';

export function WarehousesView() {
  const { products, registerMovement } = useInventory();
  const { pushToast } = useToast();
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.from('.gsap-wh', {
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

  let totalCounterUnits = 0;
  let totalWarehouseUnits = 0;
  let totalCounterPEN = 0;
  let totalWarehousePEN = 0;

  products.forEach((p) => {
    const b = getProductStockBreakdown(p);
    totalCounterUnits += b.counterTotal;
    totalWarehouseUnits += b.warehouseTotal;
    totalCounterPEN += b.counterTotal * p.costPrice;
    totalWarehousePEN += b.warehouseTotal * p.costPrice;
  });

  const handleTransferToCounter = async (productId: string, qty: number, name: string) => {
    const res = await registerMovement({
      productId,
      type: 'TRASLADO',
      quantity: qty,
      location: 'Mostrador <-> Depósito',
      reason: `Reposición de vitrina desde Almacén / Depósito (${qty} und)`,
    });
    pushToast({
      variant: res.ok ? 'success' : 'error',
      title: res.ok ? 'Traslado completado' : 'Error en traslado',
      description: res.ok ? `${name} (+${qty} und en mostrador)` : res.message,
    });
  };

  return (
    <div ref={containerRef} className="mx-auto max-w-[1440px] space-y-5">
      <div className="gsap-wh">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Almacenes y Ubicaciones Físicas
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Separación entre Tienda / Mostrador y Almacén / Depósito con traslados internos
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <GlassCard className="gsap-wh">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
                <Store className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Tienda / Mostrador
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Vitrinas y exhibición para venta directa
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono-num text-lg font-bold text-slate-900 dark:text-white">
                {formatNumber(totalCounterUnits)} und
              </p>
              <p className="font-mono-num text-xs text-indigo-600 dark:text-indigo-300">
                {formatPEN(totalCounterPEN)}
              </p>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="gsap-wh">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                <Warehouse className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Almacén / Depósito
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cajas cerradas de reserva y caja abierta en curso
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono-num text-lg font-bold text-slate-900 dark:text-white">
                {formatNumber(totalWarehouseUnits)} und
              </p>
              <p className="font-mono-num text-xs text-emerald-600 dark:text-emerald-300">
                {formatPEN(totalWarehousePEN)}
              </p>
            </div>
          </div>
        </GlassCard>
      </div>

      <GlassCard padding="none" className="gsap-wh overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Góndola / Código</th>
                <th className="px-4 py-3">En Mostrador</th>
                <th className="px-4 py-3">En Depósito</th>
                <th className="px-4 py-3 text-right">Reponer Vitrina</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
              {products.map((p) => {
                const b = getProductStockBreakdown(p);
                const transferPool =
                  p.warehouseClosedPacks * p.unitsPerPack + p.warehouseLooseUnits;
                const transferQty = Math.min(transferPool, p.unitsPerPack);
                return (
                  <tr key={p.id} className="hover:bg-indigo-500/[0.03]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
                      <p className="font-mono-num text-[10px] text-slate-400">{p.sku}</p>
                    </td>
                    <td className="font-mono-num px-4 py-3 text-slate-600 dark:text-slate-300">
                      {p.locationCode}
                    </td>
                    <td className="font-mono-num px-4 py-3 font-medium text-indigo-600 dark:text-indigo-300">
                      {b.counterTotal} und ({p.counterClosedPacks} caj + {p.counterLooseUnits} u)
                    </td>
                    <td className="font-mono-num px-4 py-3 font-medium text-emerald-600 dark:text-emerald-300">
                      {b.warehouseTotal} und ({p.warehouseClosedPacks} caj + {p.warehouseLooseUnits} u
                      {b.openBoxRemainingUnits > 0
                        ? ` + ${b.openBoxRemainingUnits}/${p.unitsPerPack} abierta`
                        : ''}
                      )
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={transferQty <= 0}
                        onClick={() => void handleTransferToCounter(p.id, transferQty, p.name)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 dark:text-indigo-300"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Mover +{transferQty} und
                      </button>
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
