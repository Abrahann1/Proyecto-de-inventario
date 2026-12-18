import { ChevronRight, Menu, Monitor, Moon, Plus, Search, Sun } from 'lucide-react';
import { NAV_ITEMS } from '@/components/layout/navigation';
import { useTheme } from '@/context/ThemeContext';
import type { ModuleId } from '@/types/inventory';
import { cn } from '@/utils/cn';

interface TopbarProps {
  activeModule: ModuleId;
  onOpenCommandPalette: () => void;
  onToggleMobileMenu: () => void;
  onQuickNewProduct: () => void;
}

export function Topbar({
  activeModule,
  onOpenCommandPalette,
  onToggleMobileMenu,
  onQuickNewProduct,
}: TopbarProps) {
  const { mode, setMode } = useTheme();
  const currentNav = NAV_ITEMS.find((item) => item.id === activeModule) ?? NAV_ITEMS[0];

  return (
    <header className="glass-panel sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-4 rounded-b-2xl border-x-0 border-t-0 px-4 lg:px-6">
      {/* Left: Mobile Menu + Breadcrumbs */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label="Abrir menú"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white/70 text-slate-600 lg:hidden dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
        >
          <Menu className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs">
          <span className="hidden font-medium text-slate-400 sm:inline dark:text-slate-500">
            Kallpa ERP
          </span>
          <ChevronRight
            className="hidden h-3.5 w-3.5 text-slate-400 sm:inline dark:text-slate-500"
            strokeWidth={1.75}
          />
          <span className="hidden text-slate-500 md:inline dark:text-slate-400">
            {currentNav.section}
          </span>
          <ChevronRight
            className="hidden h-3.5 w-3.5 text-slate-400 md:inline dark:text-slate-500"
            strokeWidth={1.75}
          />
          <span className="truncate font-semibold text-slate-900 dark:text-white">
            {currentNav.label}
          </span>
        </nav>
      </div>

      {/* Center/Right: Command Palette Trigger + Quick Action + Theme Switch */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="group flex h-9 items-center gap-3 rounded-xl border border-slate-200/90 bg-white/75 px-3 text-xs text-slate-500 shadow-xs transition hover:border-indigo-400/60 hover:text-slate-800 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-400 dark:hover:border-indigo-400/40 dark:hover:text-slate-200"
        >
          <Search className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-500" strokeWidth={1.75} />
          <span className="hidden sm:inline">Buscar producto, marca o EAN-13...</span>
          <span className="sm:hidden">Buscar...</span>
          <kbd className="font-mono-num hidden rounded-md border border-slate-200 bg-slate-100/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 md:inline dark:border-white/15 dark:bg-white/10 dark:text-slate-300">
            Ctrl K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onQuickNewProduct}
          className="hidden h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-medium text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 sm:inline-flex dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Nuevo SKU</span>
        </button>

        {/* Theme Switcher Pill (Light / System / Dark) */}
        <div
          role="group"
          aria-label="Selector de tema"
          className="flex items-center rounded-xl border border-slate-200/80 bg-slate-100/70 p-0.5 dark:border-white/12 dark:bg-white/[0.04]"
        >
          {(
            [
              { id: 'light', icon: Sun, label: 'Modo claro' },
              { id: 'system', icon: Monitor, label: 'Seguir sistema' },
              { id: 'dark', icon: Moon, label: 'Modo oscuro' },
            ] as const
          ).map((option) => {
            const Icon = option.icon;
            const active = mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setMode(option.id)}
                title={option.label}
                aria-label={option.label}
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-lg transition',
                  active
                    ? 'bg-white text-indigo-600 shadow-xs dark:bg-white/12 dark:text-indigo-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
