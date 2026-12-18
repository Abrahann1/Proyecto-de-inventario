import { useMemo, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  Barcode,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  PackageOpen,
} from 'lucide-react';
import { BrandAvatar } from '@/components/ui/BrandAvatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassCard } from '@/components/ui/GlassCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useInventory } from '@/context/InventoryContext';
import { getProductStockBreakdown, type Product } from '@/types/inventory';
import {
  formatDatePE,
  formatNumber,
  formatPEN,
  getDaysUntilExpiry,
  getStockHealth,
} from '@/utils/formatters';
import { cn } from '@/utils/cn';

interface ProductTableProps {
  products: Product[];
  onInspect: (product: Product) => void;
  onEdit: (product: Product) => void;
  onBarcode: (product: Product) => void;
  onOpenBox: (product: Product) => void;
  onResetFilters: () => void;
}

export function ProductTable({
  products,
  onInspect,
  onEdit,
  onBarcode,
  onOpenBox,
  onResetFilters,
}: ProductTableProps) {
  const { brands } = useInventory();
  const [sorting, setSorting] = useState<SortingState>([]);

  const brandLogoMap = useMemo(() => {
    const map = new Map<string, string | null | undefined>();
    brands.forEach((b) => map.set(b.name.toLowerCase(), b.logoUrl));
    return map;
  }, [brands]);

  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Producto / SKU',
        cell: ({ row }) => {
          const p = row.original;
          const expiryDays = getDaysUntilExpiry(p.expiryBatch?.expiryDate);
          const isSoon = expiryDays !== null && expiryDays <= 45;
          const logoUrl = brandLogoMap.get(p.brand.toLowerCase());
          return (
            <div className="min-w-[240px]">
              <button
                type="button"
                onClick={() => onInspect(p)}
                className="text-left text-xs font-semibold text-slate-900 transition hover:text-indigo-600 dark:text-white dark:hover:text-indigo-300"
              >
                {p.name}
              </button>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <BrandAvatar name={p.brand} logoUrl={logoUrl} size="xs" />
                <span className="font-medium text-slate-700 dark:text-slate-300">{p.brand}</span>
                <span>·</span>
                <span className="font-mono-num">{p.sku}</span>
                <span>·</span>
                <span className="font-mono-num text-[10px]">{p.ean13}</span>
                {p.isPerishable && p.expiryBatch && (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                      isSoon
                        ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                        : 'bg-slate-500/10 text-slate-600 dark:text-slate-300'
                    )}
                  >
                    <CalendarClock className="h-2.5 w-2.5" strokeWidth={1.75} />
                    Vence {formatDatePE(p.expiryBatch.expiryDate)}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'category',
        header: 'Categoría',
        cell: ({ row }) => (
          <div>
            <span className="inline-block rounded-lg border border-slate-200/80 bg-white/70 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
              {row.original.category}
              {row.original.subcategory ? ` · ${row.original.subcategory}` : ''}
            </span>
            <p className="mt-1 text-[10px] text-slate-400">{row.original.locationCode}</p>
          </div>
        ),
      },
      {
        id: 'stock',
        accessorFn: (p) => getProductStockBreakdown(p).totalUnits,
        header: 'Stock (Caja vs. Unidad)',
        cell: ({ row }) => {
          const p = row.original;
          const b = getProductStockBreakdown(p);
          const health = getStockHealth(b.totalUnits, p.minStock);
          return (
            <div className="min-w-[180px]">
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-xs font-bold text-slate-900 dark:text-white">
                  {formatNumber(b.totalUnits)} und
                </span>
                <StatusBadge status={health} />
              </div>
              <p className="font-mono-num mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {p.unitsPerPack > 1
                  ? `${b.totalClosedPacks} ${p.packType} + ${b.totalLooseUnits} sueltas`
                  : `Presentación unitaria (Mín ${p.minStock})`}
              </p>
              {b.openBoxRemainingUnits > 0 && (
                <p className="font-mono-num mt-0.5 text-[10px] font-medium text-sky-600 dark:text-sky-300">
                  Caja abierta: {b.openBoxRemainingUnits} de {p.unitsPerPack} und
                </p>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'unitPrice',
        header: 'Precios (S/)',
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="font-mono-num min-w-[125px]">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Unit: {formatPEN(p.unitPrice)}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                Mayor: {formatPEN(p.wholesalePrice)}
              </p>
            </div>
          );
        },
      },
      {
        id: 'valuation',
        accessorFn: (p) => getProductStockBreakdown(p).valuationPEN,
        header: 'Invertido',
        cell: ({ row }) => {
          const b = getProductStockBreakdown(row.original);
          return (
            <div className="font-mono-num">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                {formatPEN(b.valuationPEN)}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                Costo: {formatPEN(row.original.costPrice)}
              </p>
            </div>
          );
        },
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Acciones</span>,
        enableSorting: false,
        cell: ({ row }) => {
          const p = row.original;
          const canOpenBox =
            p.unitsPerPack > 1 &&
            (p.counterClosedPacks + p.warehouseClosedPacks > 0 ||
              (p.openBoxRemainingUnits ?? 0) > 0);
          return (
            <div className="flex items-center justify-end gap-1">
              {canOpenBox && (
                <button
                  type="button"
                  onClick={() => onOpenBox(p)}
                  title="Apertura o extracción de caja"
                  aria-label={`Abrir caja de ${p.name}`}
                  className="rounded-xl p-1.5 text-emerald-600 transition hover:bg-emerald-500/12 dark:text-emerald-400"
                >
                  <PackageOpen className="h-4 w-4" strokeWidth={1.75} />
                </button>
              )}
              <button
                type="button"
                onClick={() => onBarcode(p)}
                title="Etiqueta EAN-13"
                aria-label={`Ver código de barras de ${p.name}`}
                className="rounded-xl p-1.5 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Barcode className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => onEdit(p)}
                title="Editar producto"
                aria-label={`Editar ${p.name}`}
                className="rounded-xl p-1.5 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Edit3 className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => onInspect(p)}
                title="Ver detalle y Kardex"
                aria-label={`Inspeccionar ${p.name}`}
                className="rounded-xl p-1.5 text-indigo-600 transition hover:bg-indigo-500/12 dark:text-indigo-400"
              >
                <Eye className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          );
        },
      },
    ],
    [brandLogoMap, onBarcode, onEdit, onInspect, onOpenBox]
  );

  const table = useReactTable({
    data: products,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 8,
      },
    },
  });

  if (products.length === 0) {
    return (
      <EmptyState
        icon={Barcode}
        title="No hay productos que coincidan con tu búsqueda"
        description="Prueba ajustando los filtros de marca, categoría o estado de stock para visualizar el catálogo."
        actionLabel="Restablecer filtros"
        onAction={onResetFilters}
      />
    );
  }

  return (
    <GlassCard padding="none" className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-slate-200/80 bg-slate-50/70 dark:border-white/10 dark:bg-white/[0.03]"
              >
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      className="px-4 py-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400"
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 transition hover:text-slate-900 dark:hover:text-white"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="h-3 w-3 opacity-60" strokeWidth={1.75} />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="gsap-row transition-colors hover:bg-indigo-500/[0.04] dark:hover:bg-white/[0.03]"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3.5 align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3 text-xs text-slate-500 sm:flex-row dark:border-white/10 dark:text-slate-400">
        <span className="font-mono-num">
          Mostrando página {table.getState().pagination.pageIndex + 1} de{' '}
          {table.getPageCount()} ({products.length} productos)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white/70 px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Anterior
          </button>
          <button
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white/70 px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
          >
            Siguiente
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </GlassCard>
  );
}
