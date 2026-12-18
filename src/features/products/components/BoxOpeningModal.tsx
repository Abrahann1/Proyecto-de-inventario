import { useEffect, useState } from 'react';
import { ArrowRight, Box, Layers, PackageOpen, Scissors } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import type { Product } from '@/types/inventory';
import { cn } from '@/utils/cn';

interface BoxOpeningModalProps {
  open: boolean;
  initialProduct: Product | null;
  onClose: () => void;
}

type BoxMode = 'full_box' | 'tens_dozens' | 'partial_extract';

export function BoxOpeningModal({
  open,
  initialProduct,
  onClose,
}: BoxOpeningModalProps) {
  const { products, openBoxes } = useInventory();
  const { pushToast } = useToast();

  const eligibleProducts = products.filter(
    (p) =>
      p.unitsPerPack > 1 &&
      (p.warehouseClosedPacks + p.counterClosedPacks > 0 ||
        (p.openBoxRemainingUnits ?? 0) > 0)
  );

  const [productId, setProductId] = useState('');
  const [mode, setMode] = useState<BoxMode>('full_box');
  const [sourceArea, setSourceArea] = useState<'warehouse' | 'counter'>('warehouse');
  const [packsToOpen, setPacksToOpen] = useState(1);
  const [packageUnit, setPackageUnit] = useState<'decena' | 'docena'>('docena');
  const [packageCount, setPackageCount] = useState(1);
  const [unitsToExtract, setUnitsToExtract] = useState(5);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const target = initialProduct ?? eligibleProducts[0];
    setProductId(target?.id ?? '');
    setSourceArea(target && target.warehouseClosedPacks > 0 ? 'warehouse' : 'counter');
    setMode('full_box');
    setPacksToOpen(1);
    setPackageUnit('docena');
    setPackageCount(1);
    setUnitsToExtract(target ? Math.min(5, target.unitsPerPack) : 5);
    setReason('');
    setErrorMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProduct, open]);

  const selectedProduct = products.find((p) => p.id === productId);

  // Cálculo "Antes -> Después" en tiempo real
  const preview = (() => {
    if (!selectedProduct) return null;
    const perPack = selectedProduct.unitsPerPack;
    const beforeSourcePacks =
      sourceArea === 'warehouse'
        ? selectedProduct.warehouseClosedPacks
        : selectedProduct.counterClosedPacks;
    const beforeOpenRem = selectedProduct.openBoxRemainingUnits ?? 0;
    const beforeCounterLoose = selectedProduct.counterLooseUnits;

    let unitsMoved = 0;
    let afterSourcePacks = beforeSourcePacks;
    let afterOpenRem = beforeOpenRem;
    let isValid = true;
    let validationMessage = '';

    if (mode === 'full_box') {
      if (packsToOpen < 1 || packsToOpen > beforeSourcePacks) {
        isValid = false;
        validationMessage = `Solo hay ${beforeSourcePacks} caja(s) cerrada(s) en esta ubicación.`;
      } else {
        unitsMoved = packsToOpen * perPack;
        afterSourcePacks = beforeSourcePacks - packsToOpen;
      }
    } else {
      unitsMoved =
        mode === 'tens_dozens'
          ? (packageUnit === 'decena' ? 10 : 12) * Math.max(0, packageCount)
          : Math.max(0, unitsToExtract);

      const availablePool = beforeSourcePacks * perPack + beforeOpenRem;
      if (unitsMoved <= 0) {
        isValid = false;
        validationMessage = 'La cantidad de unidades debe ser mayor a cero.';
      } else if (unitsMoved > availablePool) {
        isValid = false;
        validationMessage = `Disponible en cajas: ${availablePool} und.`;
      } else {
        let remNeed = unitsMoved;
        let simOpen = beforeOpenRem;
        let simPacks = beforeSourcePacks;
        if (simOpen > 0) {
          const take = Math.min(simOpen, remNeed);
          simOpen -= take;
          remNeed -= take;
        }
        while (remNeed > 0 && simPacks > 0) {
          simPacks -= 1;
          simOpen += perPack;
          const take = Math.min(simOpen, remNeed);
          simOpen -= take;
          remNeed -= take;
        }
        afterSourcePacks = simPacks;
        afterOpenRem = simOpen;
      }
    }

    return {
      perPack,
      beforeSourcePacks,
      afterSourcePacks,
      beforeOpenRem,
      afterOpenRem,
      beforeCounterLoose,
      afterCounterLoose: beforeCounterLoose + (isValid ? unitsMoved : 0),
      unitsMoved,
      isValid,
      validationMessage,
    };
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !preview) return;
    if (!preview.isValid) {
      setErrorMsg(preview.validationMessage);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await openBoxes({
      productId: selectedProduct.id,
      mode,
      sourceArea,
      packsToOpen: mode === 'full_box' ? packsToOpen : undefined,
      packageUnit: mode === 'tens_dozens' ? packageUnit : undefined,
      packageCount: mode === 'tens_dozens' ? packageCount : undefined,
      unitsToExtract: mode === 'partial_extract' ? unitsToExtract : undefined,
      reason: reason.trim() || undefined,
    });

    setSubmitting(false);

    if (res.ok) {
      pushToast({
        variant: 'success',
        title: 'Conversión de caja registrada en Kardex',
        description: res.message,
      });
      onClose();
    } else {
      setErrorMsg(res.message);
    }
  };

  const modes: Array<{
    id: BoxMode;
    title: string;
    desc: string;
    icon: typeof Box;
  }> = [
    {
      id: 'full_box',
      title: 'Caja completa',
      desc: 'Todo a mostrador',
      icon: PackageOpen,
    },
    {
      id: 'tens_dozens',
      title: 'Decenas / Docenas',
      desc: 'Múltiplos x10 o x12',
      icon: Layers,
    },
    {
      id: 'partial_extract',
      title: 'Extracción parcial',
      desc: 'Retirar unidades puntuales',
      icon: Scissors,
    },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Apertura de Caja y Control de Unidades"
      subtitle="Convierte cajas cerradas o extrae unidades puntuales dejando trazabilidad exacta en Kardex"
      maxWidthClass="max-w-xl"
    >
      {eligibleProducts.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          No hay productos con cajas cerradas o abiertas disponibles para conversión.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Selección de Producto y Área */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Producto
              </label>
              <select
                value={productId}
                onChange={(e) => {
                  setProductId(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
              >
                {eligibleProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.packType})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Origen de Cajas
              </label>
              <select
                value={sourceArea}
                onChange={(e) =>
                  setSourceArea(e.target.value as 'warehouse' | 'counter')
                }
                className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
              >
                <option value="warehouse">
                  Depósito ({selectedProduct?.warehouseClosedPacks ?? 0} caj)
                </option>
                <option value="counter">
                  Mostrador ({selectedProduct?.counterClosedPacks ?? 0} caj)
                </option>
              </select>
            </div>
          </div>

          {/* Selector de 3 Modos */}
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              Modalidad de Apertura
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {modes.map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMode(m.id);
                      setErrorMsg(null);
                    }}
                    className={cn(
                      'flex flex-col items-start rounded-xl border p-2.5 text-left transition',
                      active
                        ? 'border-indigo-500 bg-indigo-500/12 text-indigo-700 dark:text-indigo-200'
                        : 'border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300'
                    )}
                  >
                    <Icon className="mb-1 h-4 w-4" strokeWidth={1.75} />
                    <span className="text-xs font-semibold">{m.title}</span>
                    <span className="text-[10px] opacity-80">{m.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Controles según el modo */}
          {mode === 'full_box' && (
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Cantidad de Cajas Completas a Abrir ({selectedProduct?.packType})
              </label>
              <input
                type="number"
                min={1}
                value={packsToOpen}
                onChange={(e) => setPacksToOpen(Math.max(1, Number(e.target.value) || 1))}
                className="font-mono-num w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
              />
            </div>
          )}

          {mode === 'tens_dozens' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  Múltiplo de Conversión
                </label>
                <select
                  value={packageUnit}
                  onChange={(e) => setPackageUnit(e.target.value as 'decena' | 'docena')}
                  className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
                >
                  <option value="docena">Docena (x 12 und)</option>
                  <option value="decena">Decena (x 10 und)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  Cantidad de {packageUnit === 'decena' ? 'Decenas' : 'Docenas'}
                </label>
                <input
                  type="number"
                  min={1}
                  value={packageCount}
                  onChange={(e) => setPackageCount(Math.max(1, Number(e.target.value) || 1))}
                  className="font-mono-num w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
                />
              </div>
            </div>
          )}

          {mode === 'partial_extract' && (
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Unidades Puntuales a Extraer hacia Mostrador
              </label>
              <input
                type="number"
                min={1}
                value={unitsToExtract}
                onChange={(e) => setUnitsToExtract(Math.max(1, Number(e.target.value) || 1))}
                className="font-mono-num w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
              />
            </div>
          )}

          {/* Resumen Visual Antes -> Después */}
          {selectedProduct && preview && (
            <div
              className={cn(
                'rounded-2xl border p-3.5 text-xs',
                preview.isValid
                  ? 'border-emerald-500/30 bg-emerald-500/8'
                  : 'border-rose-500/30 bg-rose-500/8'
              )}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-200">
                  Resumen Antes → Después
                </span>
                {preview.isValid && (
                  <span className="font-mono-num rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    +{preview.unitsMoved} und a mostrador
                  </span>
                )}
              </div>

              {!preview.isValid ? (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-300">
                  {preview.validationMessage}
                </p>
              ) : (
                <div className="grid grid-cols-3 items-center gap-2 rounded-xl border border-slate-200/70 bg-white/70 p-2.5 dark:border-white/10 dark:bg-black/20">
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">Antes</p>
                    <p className="font-mono-num text-[11px] text-slate-700 dark:text-slate-300">
                      Cerradas: <strong>{preview.beforeSourcePacks} caj</strong>
                    </p>
                    <p className="font-mono-num text-[11px] text-slate-700 dark:text-slate-300">
                      Caja abierta:{' '}
                      <strong>
                        {preview.beforeOpenRem} de {preview.perPack}
                      </strong>
                    </p>
                    <p className="font-mono-num text-[11px] text-slate-700 dark:text-slate-300">
                      Mostrador: <strong>{preview.beforeCounterLoose} und</strong>
                    </p>
                  </div>

                  <div className="flex justify-center">
                    <ArrowRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                  </div>

                  <div className="space-y-1 text-right">
                    <p className="text-[10px] font-semibold text-emerald-600 uppercase dark:text-emerald-400">
                      Después
                    </p>
                    <p className="font-mono-num text-[11px] text-slate-900 dark:text-white">
                      Cerradas: <strong>{preview.afterSourcePacks} caj</strong>
                    </p>
                    <p className="font-mono-num text-[11px] text-sky-700 dark:text-sky-300">
                      Caja abierta:{' '}
                      <strong>
                        {preview.afterOpenRem} de {preview.perPack}
                      </strong>
                    </p>
                    <p className="font-mono-num text-[11px] text-emerald-700 dark:text-emerald-300">
                      Mostrador: <strong>{preview.afterCounterLoose} und</strong>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
              Nota o Referencia (opcional)
            </label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Reposición fraccionada para vitrina escolar"
              className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
            />
          </div>

          {errorMsg && <p className="text-[11px] font-medium text-rose-500">{errorMsg}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200/80 px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || !preview?.isValid}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-45"
            >
              {submitting ? 'Procesando...' : 'Confirmar Operación'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
