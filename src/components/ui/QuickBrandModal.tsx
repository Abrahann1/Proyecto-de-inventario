import { useEffect, useState } from 'react';
import { ImagePlus, Link2, Upload, X } from 'lucide-react';
import { BrandAvatar } from '@/components/ui/BrandAvatar';
import { Modal } from '@/components/ui/Modal';
import { useInventory } from '@/context/InventoryContext';
import { useToast } from '@/context/ToastContext';
import type { BrandItem } from '@/types/inventory';

interface QuickBrandModalProps {
  open: boolean;
  defaultSupplierId?: string | null;
  onClose: () => void;
  onCreated?: (brand: BrandItem) => void;
}

export function QuickBrandModal({
  open,
  defaultSupplierId = null,
  onClose,
  onCreated,
}: QuickBrandModalProps) {
  const { suppliers, createBrand } = useInventory();
  const { pushToast } = useToast();

  const [name, setName] = useState('');
  const [supplierId, setSupplierId] = useState<string>(defaultSupplierId ?? '');
  const [logoUrl, setLogoUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName('');
    setSupplierId(defaultSupplierId ?? '');
    setLogoUrl('');
    setSelectedFile(null);
    setPreviewUrl(null);
    setErrorMsg(null);
  }, [defaultSupplierId, open]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Formato inválido. Usa una imagen PNG, JPG o WEBP.');
      return;
    }
    setErrorMsg(null);
    setSelectedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (name.trim().length < 2) {
      setErrorMsg('Ingresa el nombre de la marca (mín. 2 caracteres).');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await createBrand({
      name: name.trim(),
      logoUrl: selectedFile ? null : logoUrl.trim() || null,
      supplierId: supplierId || null,
      file: selectedFile,
    });

    setSubmitting(false);

    if (!res.ok || !res.brand) {
      setErrorMsg(res.message);
      return;
    }

    pushToast({
      variant: 'success',
      title: 'Marca registrada',
      description: `${res.brand.name} ya está disponible en todo el catálogo.`,
    });
    onCreated?.(res.brand);
    onClose();
  };

  const effectivePreview = previewUrl || (logoUrl.trim() ? logoUrl.trim() : null);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Agregar Nueva Marca"
      subtitle="Registra la marca con su logo en SQLite para usarla en catálogo y proveedores"
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Vista previa */}
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <BrandAvatar name={name || 'Marca'} logoUrl={effectivePreview} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
              {name.trim() || 'Vista previa de marca'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {selectedFile
                ? `Archivo listo: ${selectedFile.name}`
                : effectivePreview
                  ? 'Logo por URL externa'
                  : 'Sin foto (se mostrarán iniciales)'}
            </p>
          </div>
          {selectedFile && (
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              aria-label="Quitar archivo"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
            Nombre de la Marca
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Staedtler, Vikingo, Vinifan"
            className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">
            Proveedor Asociado (opcional)
          </label>
          <select
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            className="w-full rounded-xl border border-slate-200/90 bg-white/80 px-3 py-2 text-xs text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
          >
            <option value="">Sin proveedor específico</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.tradeName}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white/60 p-3.5 dark:border-white/10 dark:bg-white/[0.02]">
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
            <ImagePlus className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.75} />
            Logo o Foto de Marca (PNG / JPG / WEBP)
          </p>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-400/50 bg-indigo-500/5 px-3 py-2.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-500/10 dark:text-indigo-300">
            <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{selectedFile ? 'Cambiar imagen' : 'Subir archivo desde dispositivo'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {!selectedFile && (
            <div className="relative">
              <Link2
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                strokeWidth={1.75}
              />
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="O pega URL opcional de logo (https://...)"
                className="w-full rounded-xl border border-slate-200/90 bg-white/80 py-2 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-white/12 dark:bg-white/[0.04] dark:text-white"
              />
            </div>
          )}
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
            disabled={submitting}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {submitting ? 'Guardando...' : 'Guardar Marca'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
