import { BookOpen, ChevronLeft, ChevronRight, PackageOpen } from 'lucide-react';
import { NAV_ITEMS } from '@/components/layout/navigation';
import { useInventory } from '@/context/InventoryContext';
import { getProductStockBreakdown, type ModuleId } from '@/types/inventory';
import { getDaysUntilExpiry } from '@/utils/formatters';
import { cn } from '@/utils/cn';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenBoxModal: () => void;
}

const SECTIONS: Array<'Principal' | 'Operaciones' | 'Administración'> = [
  'Principal',
  'Operaciones',
  'Administración',
];

export function Sidebar({
  activeModule,
  onSelectModule,
  collapsed,
  onToggleCollapse,
  onOpenBoxModal,
}: SidebarProps) {
  const { products } = useInventory();

  const criticalCount = products.filter((p) => {
    const { totalUnits } = getProductStockBreakdown(p);
    return totalUnits <= p.minStock;
  }).length;

  const expiringCount = products.filter((p) => {
    const days = getDaysUntilExpiry(p.expiryBatch?.expiryDate);
    return days !== null && days <= 45;
  }).length;

  return (
    <aside
      className={cn(
        'glass-panel relative z-20 flex h-screen shrink-0 flex-col rounded-r-2xl border-y-0 border-l-0 transition-all duration-300',
        collapsed ? 'w-[78px]' : 'w-[264px]'
      )}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-4 dark:border-white/10">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-md shadow-indigo-500/20">
            <BookOpen className="h-4.5 w-4.5" strokeWidth={1.75} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                Kallpa Papelera
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                Inventario Retail · Perú
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
          className="hidden h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-white/70 text-slate-500 transition hover:bg-white hover:text-slate-900 lg:flex dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          )}
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Módulos del sistema">
        {SECTIONS.map((section) => {
          const items = NAV_ITEMS.filter((item) => item.section === section);
          return (
            <div key={section}>
              {!collapsed && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                  {section}
                </p>
              )}
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  const badge =
                    item.id === 'products' && criticalCount > 0
                      ? criticalCount
                      : item.id === 'dashboard' && expiringCount > 0
                        ? expiringCount
                        : null;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectModule(item.id)}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-all',
                        isActive
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 dark:bg-indigo-500'
                          : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-100',
                        collapsed && 'justify-center px-0'
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-transform group-hover:scale-105',
                          isActive
                            ? 'text-white'
                            : 'text-slate-500 dark:text-slate-400'
                        )}
                        strokeWidth={1.75}
                      />
                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {badge !== null && (
                            <span
                              className={cn(
                                'font-mono-num rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              )}
                            >
                              {badge}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Quick Counter Action */}
      <div className="border-t border-slate-200/80 p-3 dark:border-white/10">
        <button
          type="button"
          onClick={onOpenBoxModal}
          title={collapsed ? 'Apertura de Caja' : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/18 dark:text-emerald-300',
            collapsed && 'justify-center px-0'
          )}
        >
          <PackageOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          {!collapsed && <span className="truncate">Apertura de Caja</span>}
        </button>
      </div>
    </aside>
  );
}
