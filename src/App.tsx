import { useState } from 'react';
import { RefreshCw, ServerCrash } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { GlassCard } from '@/components/ui/GlassCard';
import { InventoryProvider, useInventory } from '@/context/InventoryContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AuditView } from '@/features/audit/AuditView';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { KardexView } from '@/features/kardex/KardexView';
import { BarcodeLabelModal } from '@/features/products/components/BarcodeLabelModal';
import { BoxOpeningModal } from '@/features/products/components/BoxOpeningModal';
import { ProductDetailDrawer } from '@/features/products/components/ProductDetailDrawer';
import { ProductFormDrawer } from '@/features/products/components/ProductFormDrawer';
import {
  ProductsView,
  type StockFilterPreset,
} from '@/features/products/ProductsView';
import { SchoolListsView } from '@/features/school-lists/SchoolListsView';
import { SettingsView } from '@/features/settings/SettingsView';
import { SuppliersView } from '@/features/suppliers/SuppliersView';
import { WarehousesView } from '@/features/warehouses/WarehousesView';
import type { ModuleId, Product } from '@/types/inventory';

function WorkspaceApp() {
  const { loading, error, refresh } = useInventory();
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [productsPreset, setProductsPreset] = useState<StockFilterPreset>('all');

  // Drawers y Modales globales
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);
  const [boxModalOpen, setBoxModalOpen] = useState(false);
  const [boxTargetProduct, setBoxTargetProduct] = useState<Product | null>(null);

  const handleOpenNewProduct = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  const handleOpenEditProduct = (product: Product) => {
    setInspectedProduct(null);
    setEditingProduct(product);
    setFormOpen(true);
  };

  const handleOpenBoxModal = (product?: Product) => {
    setBoxTargetProduct(product ?? null);
    setBoxModalOpen(true);
  };

  const handleFilterProductsAndGo = (preset: 'low-stock' | 'expiring') => {
    setProductsPreset(preset);
    setActiveModule('products');
  };

  const handleNavigate = (mod: ModuleId) => {
    if (mod === 'products') {
      setProductsPreset('all');
    }
    setActiveModule(mod);
  };

  return (
    <AppShell
      activeModule={activeModule}
      onSelectModule={handleNavigate}
      onSelectProductFromSearch={(p) => setInspectedProduct(p)}
      onQuickNewProduct={handleOpenNewProduct}
      onOpenBoxModal={() => handleOpenBoxModal()}
    >
      {loading ? (
        <div className="mx-auto flex max-w-md flex-col items-center justify-center py-24 text-center">
          <RefreshCw className="mb-3 h-7 w-7 animate-spin text-indigo-500" strokeWidth={1.75} />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Cargando inventario desde SQLite...
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Conectando con la API de Kallpa Papelera
          </p>
        </div>
      ) : error ? (
        <div className="mx-auto max-w-lg py-16">
          <GlassCard className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/12 text-rose-500">
              <ServerCrash className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Error de conexión con el servidor
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{error}</p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-500"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Reintentar conexión
            </button>
          </GlassCard>
        </div>
      ) : (
        <>
          {activeModule === 'dashboard' && (
            <DashboardView
              onNavigate={handleNavigate}
              onFilterProductsAndGo={handleFilterProductsAndGo}
              onInspectProduct={(p) => setInspectedProduct(p)}
              onOpenBoxModal={() => handleOpenBoxModal()}
              onNewProduct={handleOpenNewProduct}
            />
          )}

          {activeModule === 'products' && (
            <ProductsView
              key={productsPreset}
              initialFilterPreset={productsPreset}
              onInspectProduct={(p) => setInspectedProduct(p)}
              onCreateProduct={handleOpenNewProduct}
              onEditProduct={handleOpenEditProduct}
              onOpenBarcode={(p) => setBarcodeProduct(p)}
              onOpenBoxModal={handleOpenBoxModal}
            />
          )}

          {activeModule === 'kardex' && (
            <KardexView onOpenBoxModal={() => handleOpenBoxModal()} />
          )}

          {activeModule === 'school-lists' && <SchoolListsView />}
          {activeModule === 'suppliers' && <SuppliersView />}
          {activeModule === 'warehouses' && <WarehousesView />}
          {activeModule === 'audit' && <AuditView />}
          {activeModule === 'settings' && <SettingsView />}
        </>
      )}

      {/* Drawers y Modales Compartidos */}
      <ProductDetailDrawer
        product={inspectedProduct}
        onClose={() => setInspectedProduct(null)}
        onEdit={handleOpenEditProduct}
        onOpenBarcode={(p) => setBarcodeProduct(p)}
        onOpenBoxModal={(p) => handleOpenBoxModal(p)}
      />

      <ProductFormDrawer
        open={formOpen}
        editingProduct={editingProduct}
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(null);
        }}
      />

      <BarcodeLabelModal
        product={barcodeProduct}
        onClose={() => setBarcodeProduct(null)}
      />

      <BoxOpeningModal
        open={boxModalOpen}
        initialProduct={boxTargetProduct}
        onClose={() => {
          setBoxModalOpen(false);
          setBoxTargetProduct(null);
        }}
      />
    </AppShell>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <InventoryProvider>
          <WorkspaceApp />
        </InventoryProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
