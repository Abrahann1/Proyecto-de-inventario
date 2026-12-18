import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Plus } from 'lucide-react';
import { BarcodePreview } from '@/components/ui/BarcodePreview';
import { Drawer } from '@/components/ui/Drawer';
import { QuickBrandModal } from '@/components/ui/QuickBrandModal';
import { CATEGORIES, PACK_TYPES, WRITING_SUBCATEGORIES } from '@/constants/catalog';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import {
  productFormSchema,
  type ProductFormValues,
} from '@/features/products/schemas/productSchema';
import type { Product } from '@/types/inventory';
import { formatPEN } from '@/utils/formatters';

interface ProductFormDrawerProps {
  open: boolean;
  editingProduct: Product | null;
  onClose: () => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-white/12 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-500';

const LABEL_CLASS = 'mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300';

export function ProductFormDrawer({
  open,
  editingProduct,
  onClose,
}: ProductFormDrawerProps) {
  const { suppliers, brands, addProduct, updateProduct } = useInventory();
  const { pushToast } = useToast();
  const [quickBrandOpen, setQuickBrandOpen] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      sku: '',
      ean13: '7750000000001',
      name: '',
      brand: brands[0]?.name ?? 'Faber-Castell',
      category: 'Escritura',
      subcategory: 'Lapicero',
      packType: 'Caja x 12',
      unitsPerPack: 12,
      counterClosedPacks: 1,
      counterLooseUnits: 0,
      warehouseClosedPacks: 2,
      warehouseLooseUnits: 0,
      openBoxRemainingUnits: 0,
      costPrice: 3.5,
      unitPrice: 5.5,
      wholesalePrice: 4.5,
      minStock: 24,
      locationCode: 'VIT-A1',
      supplierId: suppliers[0]?.id ?? 'sup-01',
      isPerishable: false,
      batchCode: '',
      expiryDate: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingProduct) {
      reset({
        sku: editingProduct.sku,
        ean13: editingProduct.ean13,
        name: editingProduct.name,
        brand: editingProduct.brand,
        category: editingProduct.category,
        subcategory: editingProduct.subcategory ?? (editingProduct.category === 'Escritura' ? 'Otros' : null),
        packType: editingProduct.packType,
        unitsPerPack: editingProduct.unitsPerPack,
        counterClosedPacks: editingProduct.counterClosedPacks,
        counterLooseUnits: editingProduct.counterLooseUnits,
        warehouseClosedPacks: editingProduct.warehouseClosedPacks,
        warehouseLooseUnits: editingProduct.warehouseLooseUnits,
        openBoxRemainingUnits: editingProduct.openBoxRemainingUnits ?? 0,
        costPrice: editingProduct.costPrice,
        unitPrice: editingProduct.unitPrice,
        wholesalePrice: editingProduct.wholesalePrice,
        minStock: editingProduct.minStock,
        locationCode: editingProduct.locationCode,
        supplierId: editingProduct.supplierId,
        isPerishable: editingProduct.isPerishable,
        batchCode: editingProduct.expiryBatch?.batchCode ?? '',
        expiryDate: editingProduct.expiryBatch?.expiryDate ?? '',
      });
    } else {
      reset({
        sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
        ean13: `775${Math.floor(1000000000 + Math.random() * 8999999999)}`,
        name: '',
        brand: brands[0]?.name ?? 'Faber-Castell',
        category: 'Escritura',
        subcategory: 'Lapicero',
        packType: 'Caja x 12',
        unitsPerPack: 12,
        counterClosedPacks: 1,
        counterLooseUnits: 0,
        warehouseClosedPacks: 2,
        warehouseLooseUnits: 0,
        openBoxRemainingUnits: 0,
        costPrice: 3.5,
        unitPrice: 5.5,
        wholesalePrice: 4.5,
        minStock: 24,
        locationCode: 'VIT-A1',
        supplierId: suppliers[0]?.id ?? 'sup-01',
        isPerishable: false,
        batchCode: '',
        expiryDate: '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingProduct, open]);

  const watchCategory = watch('category');
  const watchPackType = watch('packType');
  const watchUnitsPerPack = Number(watch('unitsPerPack')) || 1;
  const watchCounterPacks = Number(watch('counterClosedPacks')) || 0;
  const watchCounterLoose = Number(watch('counterLooseUnits')) || 0;
  const watchWhPacks = Number(watch('warehouseClosedPacks')) || 0;
  const watchWhLoose = Number(watch('warehouseLooseUnits')) || 0;
  const watchOpenRem = Number(watch('openBoxRemainingUnits')) || 0;
  const watchIsPerishable = watch('isPerishable');
  const watchEan = watch('ean13') || '7750000000001';
  const watchSku = watch('sku') || 'SKU-000';
  const watchName = watch('name') || 'Nuevo Producto de Librería';
  const watchBrand = watch('brand');
  const watchSupplierId = watch('supplierId');
  const watchUnitPrice = Number(watch('unitPrice')) || 0;
  const watchWholesalePrice = Number(watch('wholesalePrice')) || 0;

  const totalPreviewUnits =
    (watchCounterPacks + watchWhPacks) * watchUnitsPerPack +
    watchCounterLoose +
    watchWhLoose +
    watchOpenRem;

  const handlePackChange = (nextPack: ProductFormValues['packType']) => {
    setValue('packType', nextPack);
    const match = PACK_TYPES.find((p) => p.label === nextPack);
    if (match) {
      setValue('unitsPerPack', match.defaultUnits, { shouldValidate: true });
    }
  };

  const onSubmit = async (values: ProductFormValues) => {
    const payload = {
      sku: values.sku.toUpperCase(),
      ean13: values.ean13,
      name: values.name,
      brand: values.brand,
      category: values.category,
      subcategory:
        values.category === 'Escritura' ? values.subcategory || 'Otros' : null,
      packType: values.packType,
      unitsPerPack: values.unitsPerPack,
      counterClosedPacks: values.counterClosedPacks,
      counterLooseUnits: values.counterLooseUnits,
      warehouseClosedPacks: values.warehouseClosedPacks,
      warehouseLooseUnits: values.warehouseLooseUnits,
      openBoxRemainingUnits: values.openBoxRemainingUnits,
      costPrice: values.costPrice,
      unitPrice: values.unitPrice,
      wholesalePrice: values.wholesalePrice,
      minStock: values.minStock,
      locationCode: values.locationCode.toUpperCase(),
      supplierId: values.supplierId,
      isPerishable: values.isPerishable,
      expiryBatch:
        values.isPerishable && values.batchCode && values.expiryDate
          ? { batchCode: values.batchCode.toUpperCase(), expiryDate: values.expiryDate }
          : null,
      monthlyRotation: editingProduct?.monthlyRotation ?? 0,
    };

    const res = editingProduct
      ? await updateProduct(editingProduct.id, payload)
      : await addProduct(payload);

    if (!res.ok) {
      pushToast({ variant: 'error', title: 'Error al guardar', description: res.message });
      return;
    }

    pushToast({
      variant: 'success',
      title: editingProduct ? 'Producto actualizado' : 'Producto registrado en SQLite',
      description: `${payload.name} · ${totalPreviewUnits} unidades`,
    });
    onClose();
  };

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        title={editingProduct ? 'Editar Producto' : 'Registrar Nuevo Producto'}
        subtitle="Configura marca, presentación por caja, precios en S/ y código EAN-13"
        widthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Identificación */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Nombre del Producto</label>
              <input
                {...register('name')}
                placeholder="Ej. Cuaderno Standford A4 Cuadriculado 100h"
                className={INPUT_CLASS}
              />
              {errors.name && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Código SKU</label>
              <input {...register('sku')} placeholder="CUA-STF-100C" className={INPUT_CLASS} />
              {errors.sku && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.sku.message}</p>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Código de Barras (EAN-13)</label>
              <input
                {...register('ean13')}
                maxLength={13}
                placeholder="7750822001014"
                className={`${INPUT_CLASS} font-mono-num`}
              />
              {errors.ean13 && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.ean13.message}</p>
              )}
            </div>

            {/* Marca con botón inline "+ Agregar marca" */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  Marca
                </label>
                <button
                  type="button"
                  onClick={() => setQuickBrandOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600 transition hover:bg-indigo-500/10 dark:text-indigo-300"
                >
                  <Plus className="h-3 w-3" strokeWidth={1.75} />
                  Agregar marca
                </button>
              </div>
              <select {...register('brand')} className={INPUT_CLASS}>
                {brands.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
              {errors.brand && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.brand.message}</p>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Categoría</label>
              <select {...register('category')} className={INPUT_CLASS}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {watchCategory === 'Escritura' && (
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>
                  Tipo en Escritura (incluye Otros accesorios)
                </label>
                <select {...register('subcategory')} className={INPUT_CLASS}>
                  {WRITING_SUBCATEGORIES.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub === 'Otros'
                        ? 'Otros (correctores, tintas, minas, portaminas, etc.)'
                        : sub}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className={LABEL_CLASS}>Ubicación Física</label>
              <input {...register('locationCode')} placeholder="VIT-B2" className={INPUT_CLASS} />
              {errors.locationCode && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.locationCode.message}</p>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Proveedor Principal</label>
              <select {...register('supplierId')} className={INPUT_CLASS}>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.tradeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Equivalencias Caja / Unidad */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                Equivalencia de Unidades y Stock Físico
              </h3>
              <span className="font-mono-num rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                Total: {totalPreviewUnits} und base
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Presentación Mayorista</label>
                <select
                  value={watchPackType}
                  onChange={(e) =>
                    handlePackChange(e.target.value as ProductFormValues['packType'])
                  }
                  className={INPUT_CLASS}
                >
                  {PACK_TYPES.map((p) => (
                    <option key={p.label} value={p.label}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Unidades por Caja/Paq</label>
                <input
                  type="number"
                  {...register('unitsPerPack')}
                  className={`${INPUT_CLASS} font-mono-num`}
                />
                {errors.unitsPerPack && (
                  <p className="mt-1 text-[11px] text-rose-500">{errors.unitsPerPack.message}</p>
                )}
              </div>

              <div>
                <label className={LABEL_CLASS}>Stock Mínimo (und)</label>
                <input
                  type="number"
                  {...register('minStock')}
                  className={`${INPUT_CLASS} font-mono-num`}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Cajas en Mostrador</label>
                <input
                  type="number"
                  {...register('counterClosedPacks')}
                  className={`${INPUT_CLASS} font-mono-num`}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Sueltas en Mostrador</label>
                <input
                  type="number"
                  {...register('counterLooseUnits')}
                  className={`${INPUT_CLASS} font-mono-num`}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Cajas en Depósito</label>
                <input
                  type="number"
                  {...register('warehouseClosedPacks')}
                  className={`${INPUT_CLASS} font-mono-num`}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Sueltas en Depósito</label>
                <input
                  type="number"
                  {...register('warehouseLooseUnits')}
                  className={`${INPUT_CLASS} font-mono-num`}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>En Caja Abierta (und)</label>
                <input
                  type="number"
                  {...register('openBoxRemainingUnits')}
                  className={`${INPUT_CLASS} font-mono-num`}
                />
              </div>
            </div>
          </div>

          {/* Precios en Soles */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label className={LABEL_CLASS}>Costo Unitario (S/)</label>
              <input
                type="number"
                step="0.01"
                {...register('costPrice')}
                className={`${INPUT_CLASS} font-mono-num`}
              />
              {errors.costPrice && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.costPrice.message}</p>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Precio Venta Unitario (S/)</label>
              <input
                type="number"
                step="0.01"
                {...register('unitPrice')}
                className={`${INPUT_CLASS} font-mono-num`}
              />
              {errors.unitPrice && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.unitPrice.message}</p>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Precio por Mayor (S/)</label>
              <input
                type="number"
                step="0.01"
                {...register('wholesalePrice')}
                className={`${INPUT_CLASS} font-mono-num`}
              />
              {errors.wholesalePrice && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.wholesalePrice.message}</p>
              )}
              <p className="font-mono-num mt-1 text-[10px] text-slate-400">
                Caja est.: {formatPEN(watchWholesalePrice * watchUnitsPerPack)}
              </p>
            </div>
          </div>

          {/* Control de Vencimiento */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                {...register('isPerishable')}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Producto perecible (témperas, siliconas, gomas, plumones o tintas)
            </label>

            {watchIsPerishable && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>Código de Lote</label>
                  <input {...register('batchCode')} placeholder="L-2601FC" className={INPUT_CLASS} />
                  {errors.batchCode && (
                    <p className="mt-1 text-[11px] text-rose-500">{errors.batchCode.message}</p>
                  )}
                </div>
                <div>
                  <label className={LABEL_CLASS}>Fecha de Vencimiento</label>
                  <input type="date" {...register('expiryDate')} className={INPUT_CLASS} />
                  {errors.expiryDate && (
                    <p className="mt-1 text-[11px] text-rose-500">{errors.expiryDate.message}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Vista previa de Etiqueta EAN-13 */}
          <div>
            <p className="mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Vista previa de etiqueta en tiempo real
            </p>
            <BarcodePreview
              ean13={watchEan}
              sku={watchSku}
              productName={watchName}
              brand={watchBrand}
              unitPrice={watchUnitPrice}
              wholesalePrice={watchWholesalePrice}
              packType={watchPackType}
              compact
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/80 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200/80 px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {isSubmitting
                ? 'Guardando...'
                : editingProduct
                  ? 'Guardar Cambios'
                  : 'Crear Producto'}
            </button>
          </div>
        </form>
      </Drawer>

      <QuickBrandModal
        open={quickBrandOpen}
        defaultSupplierId={watchSupplierId}
        onClose={() => setQuickBrandOpen(false)}
        onCreated={(brand) => {
          setValue('brand', brand.name, { shouldValidate: true });
        }}
      />
    </>
  );
}
