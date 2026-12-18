import { useMemo, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { PackageOpen, Plus, Search, X } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { CATEGORIES } from '@/constants/catalog';
import { useInventory } from '@/context/InventoryContext';
import { ProductTable } from '@/features/products/components/ProductTable';
import {
  getProductStockBreakdown,
  type Brand,
  type Category,
  type Product,
} from '@/types/inventory';
import { getDaysUntilExpiry, getStockHealth } from '@/utils/formatters';

export type StockFilterPreset = 'all' | 'optimal' | 'low-stock' | 'expiring' | 'out';

interface ProductsViewProps {
  initialFilterPreset?: StockFilterPreset;
  onInspectProduct: (product: Product) => void;
  onCreateProduct: () => void;
  onEditProduct: (product: Product) => void;
  onOpenBarcode: (product: Product) => void;
  onOpenBoxModal: (product?: Product) => void;
}

export function ProductsView({
  initialFilterPreset = 'all',
  onInspectProduct,
  onCreateProduct,
  onEditProduct,
  onOpenBarcode,
  onOpenBoxModal,
}: ProductsViewProps) {
  const { products, brands } = useInventory();
  const containerRef = useRef<HTMLDivElement>(null);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [selectedBrand, setSelectedBrand] = useState<Brand | 'all'>('all');
  const [stockFilter, setStockFilter] = useState<StockFilterPreset>(initialFilterPreset);

  useGSAP(
    () => {
      gsap.from('.gsap-products-enter, .gsap-row', {
        y: 12,
        opacity: 0,
        duration: 0.38,
        stagger: 0.035,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: containerRef }
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (q) {
        const matchesQuery =
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.ean13.includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.subcategory?.toLowerCase().includes(q) ?? false);
        if (!matchesQuery) return false;
      }

      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;

      if (stockFilter !== 'all') {
        const { totalUnits } = getProductStockBreakdown(p);
        const health = getStockHealth(totalUnits, p.minStock);
        const days = getDaysUntilExpiry(p.expiryBatch?.expiryDate);

        if (stockFilter === 'optimal' && health !== 'optimal') return false;
        if (stockFilter === 'low-stock' && health === 'optimal') return false;
        if (stockFilter === 'out' && health !== 'out') return false;
        if (stockFilter === 'expiring' && (days === null || days > 45)) return false;
      }

      return true;
    });
  }, [products, search, selectedBrand, selectedCategory, stockFilter]);

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setSelectedBrand('all');
    setStockFilter('all');
  };

  return (
    <div ref={containerRef} className="mx-auto max-w-[1440px] space-y-5">
      {/* Header */}
      <div className="gsap-products-enter flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Catálogo de Productos
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Gestión de SKUs, equivalencias caja/unidad, precios por mayor en S/ y códigos EAN-13
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenBoxModal()}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/18 dark:text-emerald-300"
          >
            <PackageOpen className="h-4 w-4" strokeWidth={1.75} />
            Apertura de Caja
          </button>
          <button
            type="button"
            onClick={onCreateProduct}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Nuevo Producto
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <GlassCard padding="sm" className="gsap-products-enter">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, SKU, marca o código EAN-13..."
              className="w-full rounded-xl border border-slate-200/90 bg-white/80 py-2 pr-8 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-white/12 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as Category | 'all')}
              aria-label="Filtrar por categoría"
              className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
            >
              <option value="all">Todas las categorías</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              aria-label="Filtrar por marca"
              className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
            >
              <option value="all">Todas las marcas</option>
              {brands.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as StockFilterPreset)}
              aria-label="Filtrar por estado de stock"
              className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
            >
              <option value="all">Estado: Todos ({products.length})</option>
              <option value="optimal">Stock óptimo</option>
              <option value="low-stock">Stock bajo / crítico</option>
              <option value="expiring">Próximos a vencer (&lt;= 45 días)</option>
              <option value="out">Agotados</option>
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Data Table */}
      <div className="gsap-products-enter">
        <ProductTable
          products={filteredProducts}
          onInspect={onInspectProduct}
          onEdit={onEditProduct}
          onBarcode={onOpenBarcode}
          onOpenBox={(p) => onOpenBoxModal(p)}
          onResetFilters={resetFilters}
        />
      </div>
    </div>
  );
}
