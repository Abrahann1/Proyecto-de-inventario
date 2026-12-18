import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Barcode,
  CalendarClock,
  Edit3,
  MapPin,
  PackageOpen,
  Store,
  Warehouse,
} from 'lucide-react';
import { BrandAvatar } from '@/components/ui/BrandAvatar';
import { Drawer } from '@/components/ui/Drawer';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import { getProductStockBreakdown, type Product } from '@/types/inventory';
import {
  formatDatePE,
  formatPEN,
  getDaysUntilExpiry,
  getStockHealth,
} from '@/utils/formatters';

interface ProductDetailDrawerProps {
  product: Product | null;
  onClose: () => void;
  onEdit: (product: Product) => void;
  onOpenBarcode: (product: Product) => void;
  onOpenBoxModal: (product: Product) => void;
}

const quickMoveSchema = z.object({
  type: z.enum(['ENTRADA', 'SALIDA', 'MERMA']),
  quantity: z.coerce.number().int().min(1, 'Mínimo 1 unidad'),
  location: z.enum(['Tienda / Mostrador', 'Almacén / Depósito']),
  reason: z.string().trim().min(4, 'Ingresa un motivo obligatorio (mín. 4 caracteres)'),
});

type QuickMoveValues = z.infer<typeof quickMoveSchema>;

export function ProductDetailDrawer({
  product,
  onClose,
  onEdit,
  onOpenBarcode,
  onOpenBoxModal,
}: ProductDetailDrawerProps) {
  const { registerMovement, kardex, products, brands } = useInventory();
  const { pushToast } = useToast();

  const liveProduct = product ? products.find((p) => p.id === product.id) ?? product : null;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<QuickMoveValues>({
    resolver: zodResolver(quickMoveSchema),
    defaultValues: {
      type: 'SALIDA',
      quantity: 1,
      location: 'Tienda / Mostrador',
      reason: '',
    },
  });

  useEffect(() => {
    reset({
      type: 'SALIDA',
      quantity: 1,
      location: 'Tienda / Mostrador',
      reason: '',
    });
  }, [liveProduct?.id, reset]);

  if (!liveProduct) return null;

  const breakdown = getProductStockBreakdown(liveProduct);
  const health = getStockHealth(breakdown.totalUnits, liveProduct.minStock);
  const expiryDays = getDaysUntilExpiry(liveProduct.expiryBatch?.expiryDate);
  const moveType = watch('type');
  const productKardex = kardex.filter((m) => m.productId === liveProduct.id).slice(0, 4);
  const brandMeta = brands.find((b) => b.name.toLowerCase() === liveProduct.brand.toLowerCase());

  const onSubmitMovement = async (values: QuickMoveValues) => {
    if (
      (values.type === 'SALIDA' || values.type === 'MERMA') &&
      values.quantity > breakdown.totalUnits
    ) {
      setError('quantity', {
        message: `No puedes descontar más de ${breakdown.totalUnits} und disponibles.`,
      });
      return;
    }

    const res = await registerMovement({
      productId: liveProduct.id,
      type: values.type,
      quantity: values.quantity,
      location: values.location,
      reason: values.reason,
    });

    if (res.ok) {
      pushToast({
        variant: 'success',
        title: `Movimiento ${values.type} registrado`,
        description: `${liveProduct.name} · ${values.quantity} und`,
      });
      reset({
        type: values.type,
        quantity: 1,
        location: values.location,
        reason: '',
      });
    } else {
      pushToast({ variant: 'error', title: 'Error de validación', description: res.message });
    }
  };

  return (
    <Drawer
      open={Boolean(liveProduct)}
      onClose={onClose}
      title={liveProduct.name}
      subtitle={`${liveProduct.brand} · SKU ${liveProduct.sku} · EAN ${liveProduct.ean13}`}
      widthClass="max-w-xl"
    >
      <div className="space-y-5">
        {/* Header Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BrandAvatar name={liveProduct.brand} logoUrl={brandMeta?.logoUrl} size="sm" />
            <StatusBadge status={health} />
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-white/10 dark:text-slate-300">
              <MapPin className="h-3 w-3" strokeWidth={1.75} />
              {liveProduct.locationCode}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {liveProduct.unitsPerPack > 1 &&
              (breakdown.totalClosedPacks > 0 || breakdown.openBoxRemainingUnits > 0) && (
                <button
                  type="button"
                  onClick={() => onOpenBoxModal(liveProduct)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/18 dark:text-emerald-300"
                >
                  <PackageOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Abrir Caja
                </button>
              )}
            <button
              type="button"
              onClick={() => onOpenBarcode(liveProduct)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
            >
              <Barcode className="h-3.5 w-3.5" strokeWidth={1.75} />
              Etiqueta
            </button>
            <button
              type="button"
              onClick={() => onEdit(liveProduct)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500"
            >
              <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Editar
            </button>
          </div>
        </div>

        {/* Stock Split: Mostrador vs Depósito */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Store className="h-4 w-4 text-indigo-500" strokeWidth={1.75} />
              Tienda / Mostrador
            </div>
            <p className="font-mono-num mt-2 text-xl font-bold text-slate-900 dark:text-white">
              {breakdown.counterTotal} und
            </p>
            <p className="font-mono-num mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {liveProduct.counterClosedPacks} {liveProduct.packType} +{' '}
              {liveProduct.counterLooseUnits} sueltas
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Warehouse className="h-4 w-4 text-emerald-500" strokeWidth={1.75} />
              Almacén / Depósito
            </div>
            <p className="font-mono-num mt-2 text-xl font-bold text-slate-900 dark:text-white">
              {breakdown.warehouseTotal} und
            </p>
            <p className="font-mono-num mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {liveProduct.warehouseClosedPacks} {liveProduct.packType} +{' '}
              {liveProduct.warehouseLooseUnits} sueltas
            </p>
            {breakdown.openBoxRemainingUnits > 0 && (
              <p className="font-mono-num mt-1 text-[11px] font-medium text-sky-600 dark:text-sky-300">
                Caja abierta: {breakdown.openBoxRemainingUnits} de {liveProduct.unitsPerPack} und
              </p>
            )}
          </div>
        </div>

        {/* Precios & Ganancia Proyectada */}
        <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.02]">
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Costo Base</p>
            <p className="font-mono-num mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
              {formatPEN(liveProduct.costPrice)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Precio Unitario</p>
            <p className="font-mono-num mt-0.5 text-sm font-semibold text-indigo-600 dark:text-indigo-300">
              {formatPEN(liveProduct.unitPrice)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Precio Mayor</p>
            <p className="font-mono-num mt-0.5 text-sm font-semibold text-emerald-600 dark:text-emerald-300">
              {formatPEN(liveProduct.wholesalePrice)}
            </p>
          </div>
        </div>

        {liveProduct.isPerishable && liveProduct.expiryBatch && (
          <div className="flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="h-4 w-4 text-amber-600 dark:text-amber-300" strokeWidth={1.75} />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  Lote {liveProduct.expiryBatch.batchCode}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Vence el {formatDatePE(liveProduct.expiryBatch.expiryDate)}
                </p>
              </div>
            </div>
            <span className="font-mono-num rounded-full bg-amber-500/20 px-2.5 py-0.5 font-semibold text-amber-800 dark:text-amber-200">
              {expiryDays !== null ? `${expiryDays} días` : 'Controlado'}
            </span>
          </div>
        )}

        {/* Registro Rápido de Movimiento */}
        <form
          onSubmit={handleSubmit(onSubmitMovement)}
          className="space-y-3 rounded-2xl border border-slate-200/80 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.03]"
        >
          <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
            Registro Rápido de Movimiento
          </h3>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                Tipo
              </label>
              <select
                {...register('type')}
                className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.05] dark:text-white"
              >
                <option value="SALIDA">Salida / Venta</option>
                <option value="ENTRADA">Entrada / Compra</option>
                <option value="MERMA">Merma / Daño</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                Cantidad (und)
              </label>
              <input
                type="number"
                {...register('quantity')}
                className="font-mono-num w-full rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.05] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                Área
              </label>
              <select
                {...register('location')}
                className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.05] dark:text-white"
              >
                <option value="Tienda / Mostrador">Mostrador</option>
                <option value="Almacén / Depósito">Almacén</option>
              </select>
            </div>
          </div>
          {errors.quantity && (
            <p className="text-[11px] text-rose-500">{errors.quantity.message}</p>
          )}

          <div>
            <input
              {...register('reason')}
              placeholder={
                moveType === 'MERMA'
                  ? 'Motivo obligatorio de merma (ej. envase roto o tinta seca)'
                  : 'Motivo / Boleta o Factura de referencia'
              }
              className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 dark:border-white/12 dark:bg-white/[0.05] dark:text-white"
            />
            {errors.reason && (
              <p className="mt-1 text-[11px] text-rose-500">{errors.reason.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {isSubmitting ? 'Registrando...' : 'Aplicar Movimiento al Kardex'}
          </button>
        </form>

        {/* Mini Historial del Producto */}
        {productKardex.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold text-slate-900 dark:text-white">
              Últimos movimientos de este SKU
            </h3>
            <div className="space-y-2">
              {productKardex.map((mov) => (
                <div
                  key={mov.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white/50 px-3 py-2 text-[11px] dark:border-white/8 dark:bg-white/[0.02]"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {mov.type}
                    </span>
                    <span className="ml-2 text-slate-500 dark:text-slate-400">{mov.reason}</span>
                  </div>
                  <span className="font-mono-num shrink-0 font-semibold text-slate-900 dark:text-white">
                    {mov.quantity} und (Saldo {mov.resultingStock})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
}
