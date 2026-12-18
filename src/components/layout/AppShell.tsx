import React, { useEffect, useState } from 'react';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { Sidebar } from '@/components/layout/Sidebar';
import { ToastContainer } from '@/components/layout/ToastContainer';
import { Topbar } from '@/components/layout/Topbar';
import type { ModuleId, Product } from '@/types/inventory';

interface AppShellProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  onSelectProductFromSearch: (product: Product) => void;
  onQuickNewProduct: () => void;
  onOpenBoxModal: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activeModule,
  onSelectModule,
  onSelectProductFromSearch,
  onQuickNewProduct,
  onOpenBoxModal,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="ambient-canvas flex h-screen w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar
          activeModule={activeModule}
          onSelectModule={onSelectModule}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onOpenBoxModal={onOpenBoxModal}
        />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
          />
          <div className="relative z-10">
            <Sidebar
              activeModule={activeModule}
              onSelectModule={(id) => {
                onSelectModule(id);
                setMobileMenuOpen(false);
              }}
              collapsed={false}
              onToggleCollapse={() => setMobileMenuOpen(false)}
              onOpenBoxModal={() => {
                setMobileMenuOpen(false);
                onOpenBoxModal();
              }}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          activeModule={activeModule}
          onOpenCommandPalette={() => setCommandOpen(true)}
          onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
          onQuickNewProduct={onQuickNewProduct}
        />
        <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">{children}</main>
      </div>

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onNavigate={onSelectModule}
        onSelectProduct={onSelectProductFromSearch}
        onOpenBoxModal={onOpenBoxModal}
      />
      <ToastContainer />
    </div>
  );
}
