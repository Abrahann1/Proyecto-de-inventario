import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowRight, Barcode, Package, PackageOpen, Search, X } from 'lucide-react';
import { NAV_ITEMS } from '@/components/layout/navigation';
import { useInventory } from '@/context/InventoryContext';
import { getProductStockBreakdown, type ModuleId, type Product } from '@/types/inventory';
import { formatPEN } from '@/utils/formatters';
import { cn } from '@/utils/cn';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (module: ModuleId) => void;
  onSelectProduct: (product: Product) => void;
  onOpenBoxModal: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onSelectProduct,
  onOpenBoxModal,
}: CommandPaletteProps) {
  const { products } = useInventory();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setSelectedIndex(0);
      return;
    }

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    const ctx = gsap.context(() => {
      if (dialogRef.current) {
        gsap.fromTo(
          dialogRef.current,
          { opacity: 0, y: -12, scale: 0.98 },
          { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: 'power3.out' }
        );
      }
    });

    return () => {
      window.clearTimeout(timer);
      ctx.revert();
    };
  }, [open]);

  const normalizedQuery = query.trim().toLowerCase();

  const matchedProducts = useMemo(() => {
    if (!normalizedQuery) return products.slice(0, 5);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(normalizedQuery) ||
          p.brand.toLowerCase().includes(normalizedQuery) ||
          p.sku.toLowerCase().includes(normalizedQuery) ||
          p.ean13.includes(normalizedQuery) ||
          p.category.toLowerCase().includes(normalizedQuery)
      )
      .slice(0, 7);
  }, [normalizedQuery, products]);

  const matchedModules = useMemo(() => {
    if (!normalizedQuery) return NAV_ITEMS.slice(0, 4);
    return NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  type PaletteEntry =
    | { kind: 'product'; product: Product }
    | { kind: 'module'; moduleId: ModuleId; label: string; description: string }
    | { kind: 'action'; id: 'box-opening'; label: string; description: string };

  const entries: PaletteEntry[] = useMemo(() => {
    const list: PaletteEntry[] = [];
    if (!normalizedQuery || 'apertura caja conversion'.includes(normalizedQuery)) {
      list.push({
        kind: 'action',
        id: 'box-opening',
        label: 'Registrar Apertura de Caja a Unidades',
        description: 'Convertir cajas cerradas en unidades sueltas en mostrador',
      });
    }
    matchedProducts.forEach((product) => list.push({ kind: 'product', product }));
    matchedModules.forEach((mod) =>
      list.push({
        kind: 'module',
        moduleId: mod.id,
        label: mod.label,
        description: mod.description,
      })
    );
    return list;
  }, [matchedModules, matchedProducts, normalizedQuery]);

  const executeEntry = (entry: PaletteEntry) => {
    if (entry.kind === 'product') {
      onSelectProduct(entry.product);
      onClose();
    } else if (entry.kind === 'module') {
      onNavigate(entry.moduleId);
      onClose();
    } else if (entry.kind === 'action') {
      onClose();
      onOpenBoxModal();
    }
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          entries.length ? (prev - 1 + entries.length) % entries.length : 0
        );
      } else if (e.key === 'Enter' && entries[selectedIndex]) {
        e.preventDefault();
        executeEntry(entries[selectedIndex]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs dark:bg-black/70"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Buscador rápido global"
        className="glass-elevated relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 py-3.5 dark:border-white/10">
          <Search className="h-4 w-4 shrink-0 text-indigo-500" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Buscar útil escolar, marca (Faber-Castell, Artesco), SKU o código EAN-13..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
          <kbd className="font-mono-num rounded-md border border-slate-200 bg-slate-100/80 px-1.5 py-0.5 text-[10px] text-slate-500 dark:border-white/15 dark:bg-white/10 dark:text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {entries.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No se encontraron productos ni módulos para "{query}".
            </div>
          ) : (
            <div className="space-y-1">
              {entries.map((entry, idx) => {
                const isSelected = idx === selectedIndex;
                if (entry.kind === 'action') {
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => executeEntry(entry)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition',
                        isSelected
                          ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                          : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.05]'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                          <PackageOpen className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {entry.label}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {entry.description}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                        Acción rápida
                      </span>
                    </button>
                  );
                }

                if (entry.kind === 'product') {
                  const p = entry.product;
                  const { totalUnits } = getProductStockBreakdown(p);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => executeEntry(entry)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition',
                        isSelected
                          ? 'bg-indigo-600/12 dark:bg-indigo-500/20'
                          : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.05]'
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                          <Package className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                            {p.name}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>{p.brand}</span>
                            <span>·</span>
                            <span className="font-mono-num">{p.sku}</span>
                            <span className="hidden items-center gap-1 sm:inline-flex">
                              <Barcode className="h-3 w-3" strokeWidth={1.75} />
                              <span className="font-mono-num">{p.ean13}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono-num text-xs font-semibold text-slate-900 dark:text-white">
                          {formatPEN(p.unitPrice)}
                        </p>
                        <p className="font-mono-num text-[10px] text-slate-500 dark:text-slate-400">
                          {totalUnits} und · {p.locationCode}
                        </p>
                      </div>
                    </button>
                  );
                }

                return (
                  <button
                    key={entry.moduleId}
                    type="button"
                    onClick={() => executeEntry(entry)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition',
                      isSelected
                        ? 'bg-indigo-600/12 dark:bg-indigo-500/20'
                        : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.05]'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-slate-300">
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          Ir a {entry.label}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {entry.description}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400">Módulo</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200/80 px-4 py-2 text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
          <span>Usa las flechas para navegar y Enter para abrir</span>
          <span className="font-mono-num">{products.length} SKUs indexados</span>
        </div>
      </div>
    </div>
  );
}
