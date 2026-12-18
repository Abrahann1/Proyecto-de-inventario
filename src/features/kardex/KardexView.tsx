import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ArrowLeftRight, PackageOpen, Plus } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import { getProductStockBreakdown, type KardexMovementType } from '@/types/inventory';
import { formatDateTimePE, formatPEN } from '@/utils/formatters';
import { cn } from '@/utils/cn';

interface KardexViewProps {
  onOpenBoxModal: () => void;
}

const moveSchema = z.object({
  productId: z.string().min(1),
  type: z.enum(['ENTRADA', 'SALIDA', 'MERMA']),
  quantity: z.coerce.number().int().min(1, 'Mínimo 1 unidad'),
  location: z.enum(['Tienda / Mostrador', 'Almacén / Depósito']),
  reason: z.string().trim().min(4, 'El motivo es obligatorio (mín. 4 caracteres)'),
});

type MoveValues = z.infer<typeof moveSchema>;

const BADGE_STYLE: Record<KardexMovementType, string> = {
  ENTRADA: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  SALIDA: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
  APERTURA_CAJA: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  EXTRACCION_PARCIAL: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300',
  MERMA: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
  TRASLADO: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  AJUSTE: 'bg-slate-500/12 text-slate-700 dark:text-slate-300',
};

export function KardexView({ onOpenBoxModal }: KardexViewProps) {
  const { products, kardex, registerMovement } = useInventory();
  const { pushToast } = useToast();
  const [filterType, setFilterType] = useState<KardexMovementType | 'all'>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.from('.gsap-kardex', {
        y: 12,
        opacity: 0,
        duration: 0.38,
        stagger: 0.04,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: containerRef }
  );

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MoveValues>({
    resolver: zodResolver(moveSchema),
    defaultValues: {
      productId: products[0]?.id ?? '',
      type: 'ENTRADA',
      quantity: 12,
      location: 'Almacén / Depósito',
      reason: '',
    },
  });

  const onSubmit = async (values: MoveValues) => {
    const prod = products.find((p) => p.id === values.productId);
    if (!prod) return;
    const { totalUnits } = getProductStockBreakdown(prod);

    if ((values.type === 'SALIDA' || values.type === 'MERMA') && values.quantity > totalUnits) {
      setError('quantity', {
        message: `Stock insuficiente (${totalUnits} und disponibles).`,
      });
      return;
    }

    const res = await registerMovement(values);
    if (res.ok) {
      pushToast({
        variant: 'success',
        title: `Movimiento ${values.type} registrado`,
        description: `${prod.name} · ${values.quantity} und`,
      });
      reset({ ...values, reason: '' });
    } else {
      pushToast({ variant: 'error', title: 'No se pudo registrar', description: res.message });
    }
  };

  const visibleMovements =
    filterType === 'all' ? kardex : kardex.filter((m) => m.type === filterType);

  return (
    <div ref={containerRef} className="mx-auto max-w-[1440px] space-y-5">
      <div className="gsap-kardex flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Movimientos y Kardex Valorizado
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Registro trazable en SQLite de compras, ventas, apertura/extracción de cajas y mermas
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenBoxModal}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/18 dark:text-emerald-300"
        >
          <PackageOpen className="h-4 w-4" strokeWidth={1.75} />
          Apertura de Caja a Unidades
        </button>
      </div>

      {/* Quick Movement Bar */}
      <GlassCard className="gsap-kardex">
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Producto
            </label>
            <select
              {...register('productId')}
              className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({getProductStockBreakdown(p).totalUnits} und)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Tipo
            </label>
            <select
              {...register('type')}
              className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
            >
              <option value="ENTRADA">Entrada (Compra)</option>
              <option value="SALIDA">Salida (Venta)</option>
              <option value="MERMA">Merma / Daño</option>
            </select>
          </div>

          <div className="md:col-span-1">
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Cant.
            </label>
            <input
              type="number"
              {...register('quantity')}
              className="font-mono-num w-full rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Motivo / Documento
            </label>
            <input
              {...register('reason')}
              placeholder="Boleta, factura o detalle de merma..."
              className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              {isSubmitting ? 'Guardando...' : 'Registrar'}
            </button>
          </div>
        </form>
        {(errors.quantity || errors.reason) && (
          <p className="mt-2 text-[11px] text-rose-500">
            {errors.quantity?.message || errors.reason?.message}
          </p>
        )}
      </GlassCard>

      {/* Filter Pills + Table */}
      <div className="gsap-kardex flex flex-wrap items-center gap-2">
        {(
          [
            'all',
            'ENTRADA',
            'SALIDA',
            'APERTURA_CAJA',
            'EXTRACCION_PARCIAL',
            'MERMA',
            'TRASLADO',
            'AJUSTE',
          ] as const
        ).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={cn(
              'rounded-xl px-3 py-1.5 text-xs font-medium transition',
              filterType === t
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
            )}
          >
            {t === 'all' ? 'Todos' : t.replace('_', ' ')}
          </button>
        ))}
      </div>

      <GlassCard padding="none" className="gsap-kardex overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
                <th className="px-4 py-3">Fecha / Ref</th>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Saldo Ant.</th>
                <th className="px-4 py-3">Movido</th>
                <th className="px-4 py-3">Saldo Final</th>
                <th className="px-4 py-3">Valor (S/)</th>
                <th className="px-4 py-3">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
              {visibleMovements.map((m) => (
                <tr key={m.id} className="hover:bg-indigo-500/[0.03]">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-medium text-slate-900 dark:text-white">
                      {formatDateTimePE(m.timestamp)}
                    </p>
                    <p className="font-mono-num text-[10px] text-slate-400">{m.referenceDoc}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">{m.productName}</p>
                    <p className="font-mono-num text-[10px] text-slate-400">{m.sku}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold',
                        BADGE_STYLE[m.type] ?? BADGE_STYLE.AJUSTE
                      )}
                    >
                      <ArrowLeftRight className="h-2.5 w-2.5" strokeWidth={1.75} />
                      {m.type.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="font-mono-num px-4 py-3 text-slate-600 dark:text-slate-300">
                    {m.previousStock}
                  </td>
                  <td className="font-mono-num px-4 py-3 font-semibold text-slate-900 dark:text-white">
                    {m.quantity} und
                  </td>
                  <td className="font-mono-num px-4 py-3 font-bold text-indigo-600 dark:text-indigo-300">
                    {m.resultingStock}
                  </td>
                  <td className="font-mono-num px-4 py-3 text-slate-700 dark:text-slate-200">
                    {formatPEN(m.totalPEN)}
                  </td>
                  <td className="max-w-[280px] px-4 py-3 text-slate-600 dark:text-slate-300">
                    <p className="truncate">{m.reason}</p>
                    <p className="text-[10px] text-slate-400">
                      {m.location} · {m.user}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
