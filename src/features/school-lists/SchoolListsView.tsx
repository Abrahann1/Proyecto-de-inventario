import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { CheckCircle2, GraduationCap, PackageCheck } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import { getProductStockBreakdown } from '@/types/inventory';
import { formatPEN } from '@/utils/formatters';

export function SchoolListsView() {
  const { schoolLists, products, dispatchSchoolList } = useInventory();
  const { pushToast } = useToast();
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.from('.gsap-list-card', {
        y: 12,
        opacity: 0,
        duration: 0.4,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: containerRef }
  );

  const handleDispatch = async (listId: string) => {
    const res = await dispatchSchoolList(listId, 1);
    pushToast({
      variant: res.ok ? 'success' : 'error',
      title: res.ok ? 'Lista Escolar Despachada' : 'Stock Insuficiente',
      description: res.message,
    });
  };

  return (
    <div ref={containerRef} className="mx-auto max-w-[1440px] space-y-5">
      <div className="gsap-list-card">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Listas Escolares (Kits por Grado)
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Cálculo automático de kits armables según stock real y descuento en bloque en una sola operación
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {schoolLists.map((list) => {
          let maxArmable = Infinity;
          let limitingName = '';
          let subtotalPEN = 0;

          const resolvedItems = list.items.map((item) => {
            const prod = products.find((p) => p.id === item.productId);
            const stock = prod ? getProductStockBreakdown(prod).totalUnits : 0;
            const possible = prod ? Math.floor(stock / item.quantity) : 0;
            if (possible < maxArmable) {
              maxArmable = possible;
              limitingName = prod?.name ?? '';
            }
            if (prod) subtotalPEN += prod.unitPrice * item.quantity;
            return { ...item, prod, stock, possible };
          });

          if (maxArmable === Infinity) maxArmable = 0;
          const finalPrice = subtotalPEN * (1 - list.discountPercent / 100);

          return (
            <GlassCard key={list.id} className="gsap-list-card flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
                      <GraduationCap className="h-4.5 w-4.5" strokeWidth={1.75} />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {list.name}
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {list.grade} · {list.items.length} útiles
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    -{list.discountPercent}% Pack
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200/80 bg-white/60 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Kits completos disponibles
                    </p>
                    <p className="font-mono-num text-lg font-bold text-slate-900 dark:text-white">
                      {maxArmable} listas
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Precio Kit</p>
                    <p className="font-mono-num text-base font-bold text-indigo-600 dark:text-indigo-300">
                      {formatPEN(finalPrice)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {resolvedItems.map((entry) => (
                    <div
                      key={entry.productId}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-slate-700 dark:text-slate-300">
                        <strong className="font-mono-num">{entry.quantity}×</strong>{' '}
                        {entry.prod?.name ?? 'Producto'}
                      </span>
                      <span className="font-mono-num shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                        Stock: {entry.stock}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 border-t border-slate-200/70 pt-3 dark:border-white/10">
                {limitingName && (
                  <p className="mb-2.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    Cuello de botella: {limitingName}
                  </p>
                )}
                <button
                  type="button"
                  disabled={maxArmable === 0}
                  onClick={() => void handleDispatch(list.id)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {maxArmable > 0 ? (
                    <>
                      <PackageCheck className="h-4 w-4" strokeWidth={1.75} />
                      Descontar 1 Kit Completo
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                      Sin Stock Suficiente
                    </>
                  )}
                </button>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
