import { Copy, Printer } from 'lucide-react';
import { BarcodePreview } from '@/components/ui/BarcodePreview';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import type { Product } from '@/types/inventory';

interface BarcodeLabelModalProps {
  product: Product | null;
  onClose: () => void;
}

export function BarcodeLabelModal({ product, onClose }: BarcodeLabelModalProps) {
  const { pushToast } = useToast();

  if (!product) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(product.ean13);
      pushToast({
        variant: 'info',
        title: 'Código EAN-13 copiado',
        description: product.ean13,
      });
    } catch {
      pushToast({
        variant: 'warning',
        title: 'No se pudo copiar al portapapeles',
      });
    }
  };

  return (
    <Modal
      open={Boolean(product)}
      onClose={onClose}
      title="Etiqueta de Código de Barras"
      subtitle="Vista previa lista para impresora térmica de góndola o producto"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <BarcodePreview
          ean13={product.ean13}
          sku={product.sku}
          productName={product.name}
          brand={product.brand}
          unitPrice={product.unitPrice}
          wholesalePrice={product.wholesalePrice}
          packType={product.packType}
        />

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
            Copiar EAN-13
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
            Imprimir Etiqueta
          </button>
        </div>
      </div>
    </Modal>
  );
}
