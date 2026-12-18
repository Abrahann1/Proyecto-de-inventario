import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Download, ShieldCheck, UserCheck } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import { getProductStockBreakdown } from '@/types/inventory';
import { formatPEN } from '@/utils/formatters';

type UserRole = 'Administrador' | 'Vendedor / Almacenero';

export function SettingsView() {
  const { products } = useInventory();
  const { pushToast } = useToast();
  const [activeRole, setActiveRole] = useState<UserRole>('Administrador');
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.from('.gsap-set', {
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

  const exportCsv = (mode: 'valuation' | 'slow-moving') => {
    const rows =
      mode === 'valuation'
        ? products
        : products.filter((p) => p.monthlyRotation < 100);

    const header = 'SKU,EAN-13,Producto,Marca,Categoria,Stock Total,Costo Unit (S/),Valorizado (S/),Rotacion 30d\n';
    const body = rows
      .map((p) => {
        const b = getProductStockBreakdown(p);
        return `"${p.sku}","${p.ean13}","${p.name}","${p.brand}","${p.category}",${b.totalUnits},${p.costPrice.toFixed(2)},${b.valuationPEN.toFixed(2)},${p.monthlyRotation}`;
      })
      .join('\n');

    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      mode === 'valuation'
        ? 'reporte-valorizacion-libreria.csv'
        : 'reporte-baja-rotacion.csv';
    link.click();
    URL.revokeObjectURL(url);

    pushToast({
      variant: 'success',
      title: 'Reporte CSV exportado',
      description: `Se descargaron ${rows.length} registros.`,
    });
  };

  const totalValuation = products.reduce(
    (acc, p) => acc + getProductStockBreakdown(p).valuationPEN,
    0
  );
  const slowMoving = products.filter((p) => p.monthlyRotation < 100);

  return (
    <div ref={containerRef} className="mx-auto max-w-[1440px] space-y-5">
      <div className="gsap-set">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Reportes y Gestión de Usuarios
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Exportación contable en Soles y control de permisos por rol operativo
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <GlassCard className="gsap-set space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Exportación de Reportes (CSV / Excel)
          </h2>

          <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Valorización Total de Inventario
              </p>
              <p className="font-mono-num mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {products.length} SKUs · Capital actual {formatPEN(totalValuation)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportCsv('valuation')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-indigo-500"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              Descargar
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Productos con Baja Rotación (&lt; 100 und/mes)
              </p>
              <p className="font-mono-num mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {slowMoving.length} SKUs detectados para liquidación o promoción
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportCsv('slow-moving')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/10 dark:text-white"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              Descargar
            </button>
          </div>
        </GlassCard>

        <GlassCard className="gsap-set space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Control de Roles del Sistema
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              Activo: {activeRole}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(['Administrador', 'Vendedor / Almacenero'] as const).map((role) => {
              const selected = activeRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setActiveRole(role);
                    pushToast({
                      variant: 'info',
                      title: 'Perfil de vista cambiado',
                      description: `Simulando permisos de ${role}`,
                    });
                  }}
                  className={`rounded-2xl border p-4 text-left transition ${
                    selected
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-slate-200/80 bg-white/50 hover:bg-white dark:border-white/10 dark:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-indigo-500" strokeWidth={1.75} />
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {role}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {role === 'Administrador'
                      ? 'Acceso total: costos, ajustes auditados, reportes contables y gestión de catálogo.'
                      : 'Operación de mostrador: ventas, apertura de cajas, listas escolares y traslados.'}
                  </p>
                </button>
              );
            })}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
