import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Building2, Phone, Plus, ShoppingBag, Truck } from 'lucide-react';
import { BrandAvatar } from '@/components/ui/BrandAvatar';
import { GlassCard } from '@/components/ui/GlassCard';
import { QuickBrandModal } from '@/components/ui/QuickBrandModal';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import { getProductStockBreakdown } from '@/types/inventory';
import { formatPEN } from '@/utils/formatters';

export function SuppliersView() {
  const { suppliers, brands, products, registerMovement } = useInventory();
  const { pushToast } = useToast();
  const containerRef = useRef<HTMLDivElement>(null);

  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [brandSupplierId, setBrandSupplierId] = useState<string | null>(null);

  useGSAP(
    () => {
      gsap.from('.gsap-sup', {
        y: 12,
        opacity: 0,
        duration: 0.38,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: containerRef }
  );

  const handleReceiveOrder = async (supplierId: string) => {
    const lowProducts = products.filter(
      (p) =>
        p.supplierId === supplierId &&
        getProductStockBreakdown(p).totalUnits <= p.minStock
    );
    const targetList =
      lowProducts.length > 0
        ? lowProducts
        : products.filter((p) => p.supplierId === supplierId).slice(0, 1);

    if (targetList.length === 0) return;

    for (const prod of targetList) {
      const qty = Math.max(prod.unitsPerPack * 2, prod.minStock);
      await registerMovement({
        productId: prod.id,
        type: 'ENTRADA',
        quantity: qty,
        location: 'Almacén / Depósito',
        reason: `Recepción de Orden de Compra - Proveedor ${supplierId.toUpperCase()}`,
        referenceDoc: `OC-2026-${Math.floor(100 + Math.random() * 900)}`,
      });
    }

    pushToast({
      variant: 'success',
      title: 'Mercadería recibida en Almacén',
      description: `Se actualizaron ${targetList.length} SKU(s) del proveedor.`,
    });
  };

  return (
    <div ref={containerRef} className="mx-auto max-w-[1440px] space-y-5">
      <div className="gsap-sup flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Proveedores y Compras Mayoristas
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Directorio de distribuidores oficiales en Lima, marcas con logo y recepción de órdenes de compra
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setBrandSupplierId(suppliers[0]?.id ?? null);
            setBrandModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-medium text-indigo-700 transition hover:bg-indigo-500/18 dark:text-indigo-300"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Agregar Marca
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {suppliers.map((sup) => {
          const supProducts = products.filter((p) => p.supplierId === sup.id);
          const supBrands = brands.filter(
            (b) => b.supplierId === sup.id || sup.brands.includes(b.name)
          );
          const lowCount = supProducts.filter(
            (p) => getProductStockBreakdown(p).totalUnits <= p.minStock
          ).length;
          const totalValuation = supProducts.reduce(
            (acc, p) => acc + getProductStockBreakdown(p).valuationPEN,
            0
          );

          return (
            <GlassCard key={sup.id} className="gsap-sup flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
                      <Building2 className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {sup.tradeName}
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {sup.businessName} · RUC <span className="font-mono-num">{sup.ruc}</span>
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num rounded-full border border-slate-200/80 px-2.5 py-0.5 text-[10px] font-medium text-slate-600 dark:border-white/10 dark:text-slate-300">
                    Entrega {sup.leadTimeDays} días
                  </span>
                </div>

                {/* Marcas del proveedor con logo en miniatura + Agregar marca */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {supBrands.map((brand) => (
                    <div
                      key={brand.id}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/70 py-1 pr-2.5 pl-1.5 text-[11px] font-medium text-slate-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200"
                    >
                      <BrandAvatar name={brand.name} logoUrl={brand.logoUrl} size="sm" />
                      <span>{brand.name}</span>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setBrandSupplierId(sup.id);
                      setBrandModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-dashed border-indigo-400/60 bg-indigo-500/5 px-2.5 py-1.5 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-500/12 dark:text-indigo-300"
                  >
                    <Plus className="h-3 w-3" strokeWidth={1.75} />
                    Agregar marca
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200/70 bg-white/55 p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Contacto</p>
                    <p className="font-medium text-slate-900 dark:text-white">{sup.contactName}</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Phone className="h-3 w-3" strokeWidth={1.75} />
                      {sup.phone}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      SKUs / Stock Actual
                    </p>
                    <p className="font-mono-num font-semibold text-slate-900 dark:text-white">
                      {supProducts.length} SKUs · {formatPEN(totalValuation)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-600 dark:text-amber-300">
                      {lowCount} en stock bajo
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 dark:border-white/10">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <Truck className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {sup.city}
                </span>
                <button
                  type="button"
                  onClick={() => void handleReceiveOrder(sup.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-indigo-500"
                >
                  <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {lowCount > 0 ? `Reponer ${lowCount} críticos` : 'Generar Orden Rápida'}
                </button>
              </div>
            </GlassCard>
          );
        })}
      </div>

      <QuickBrandModal
        open={brandModalOpen}
        defaultSupplierId={brandSupplierId}
        onClose={() => setBrandModalOpen(false)}
      />
    </div>
  );
}
