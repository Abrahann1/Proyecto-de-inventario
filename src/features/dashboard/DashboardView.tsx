import { useMemo, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { PackageOpen, Plus } from 'lucide-react';
import { useInventory } from '@/context/InventoryContext';
import { CapitalDonutChart } from '@/features/dashboard/components/CapitalDonutChart';
import { KpiCards } from '@/features/dashboard/components/KpiCards';
import { RecentKardexFeed } from '@/features/dashboard/components/RecentKardexFeed';
import { RotationBarChart } from '@/features/dashboard/components/RotationBarChart';
import { UrgentRestockList } from '@/features/dashboard/components/UrgentRestockList';
import { getProductStockBreakdown, type ModuleId, type Product } from '@/types/inventory';
import { getDaysUntilExpiry } from '@/utils/formatters';

interface DashboardViewProps {
  onNavigate: (module: ModuleId) => void;
  onFilterProductsAndGo: (preset: 'low-stock' | 'expiring') => void;
  onInspectProduct: (product: Product) => void;
  onOpenBoxModal: () => void;
  onNewProduct: () => void;
}

export function DashboardView({
  onNavigate,
  onFilterProductsAndGo,
  onInspectProduct,
  onOpenBoxModal,
  onNewProduct,
}: DashboardViewProps) {
  const { products, kardex } = useInventory();
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.from('.gsap-stagger', {
        y: 12,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: containerRef }
  );

  const metrics = useMemo(() => {
    let totalInvestedPEN = 0;
    let projectedRevenuePEN = 0;
    let projectedProfitPEN = 0;
    let totalUnits = 0;
    let criticalCount = 0;
    let expiringCount = 0;

    for (const product of products) {
      const b = getProductStockBreakdown(product);
      totalInvestedPEN += b.valuationPEN;
      projectedRevenuePEN += b.projectedRevenuePEN;
      projectedProfitPEN += b.projectedProfitPEN;
      totalUnits += b.totalUnits;
      if (b.totalUnits <= product.minStock) criticalCount += 1;

      const days = getDaysUntilExpiry(product.expiryBatch?.expiryDate);
      if (days !== null && days <= 45) expiringCount += 1;
    }

    let realizedProfitPEN = 0;
    for (const mov of kardex) {
      if (mov.type === 'SALIDA') {
        const matched = products.find((p) => p.id === mov.productId);
        const salePrice = mov.unitSalePricePEN ?? matched?.unitPrice ?? mov.unitCostPEN;
        realizedProfitPEN += (salePrice - mov.unitCostPEN) * mov.quantity;
      }
    }

    const marginPercent =
      projectedRevenuePEN > 0 ? (projectedProfitPEN / projectedRevenuePEN) * 100 : 0;

    return {
      totalInvestedPEN,
      projectedProfitPEN,
      realizedProfitPEN,
      marginPercent,
      totalSkus: products.length,
      totalUnits,
      criticalCount,
      expiringCount,
    };
  }, [kardex, products]);

  return (
    <div ref={containerRef} className="mx-auto max-w-[1440px] space-y-6">
      {/* Page Header */}
      <div className="gsap-stagger flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Resumen Operativo de Librería
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Control de inversión, ganancias en Soles, rotación de útiles y alertas de vencimiento
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenBoxModal}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/18 dark:text-emerald-300"
          >
            <PackageOpen className="h-4 w-4" strokeWidth={1.75} />
            Apertura de Caja
          </button>
          <button
            type="button"
            onClick={onNewProduct}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Registrar Producto
          </button>
        </div>
      </div>

      {/* Row 1: KPI Cards (Inversión, Ganancias, SKUs, Crítico, Vencimientos) */}
      <KpiCards
        totalInvestedPEN={metrics.totalInvestedPEN}
        projectedProfitPEN={metrics.projectedProfitPEN}
        realizedProfitPEN={metrics.realizedProfitPEN}
        marginPercent={metrics.marginPercent}
        totalSkus={metrics.totalSkus}
        totalUnits={metrics.totalUnits}
        criticalCount={metrics.criticalCount}
        expiringCount={metrics.expiringCount}
        onFilterLowStock={() => onFilterProductsAndGo('low-stock')}
        onFilterExpiring={() => onFilterProductsAndGo('expiring')}
      />

      {/* Row 2: 65% BarChart + 35% DonutChart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[65fr_35fr]">
        <RotationBarChart products={products} />
        <CapitalDonutChart products={products} />
      </div>

      {/* Row 3: Urgent Restock + Recent Kardex */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <UrgentRestockList
          products={products}
          onInspectProduct={onInspectProduct}
          onViewAllLowStock={() => onFilterProductsAndGo('low-stock')}
        />
        <RecentKardexFeed
          movements={kardex}
          onViewAllKardex={() => onNavigate('kardex')}
        />
      </div>
    </div>
  );
}
