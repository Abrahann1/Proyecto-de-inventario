import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToast, type ToastVariant } from '@/context/ToastContext';
import { cn } from '@/utils/cn';

const VARIANT_CONFIG: Record<
  ToastVariant,
  { icon: typeof CheckCircle2; accent: string }
> = {
  success: {
    icon: CheckCircle2,
    accent: 'text-emerald-600 dark:text-emerald-400',
  },
  info: {
    icon: Info,
    accent: 'text-indigo-600 dark:text-indigo-400',
  },
  warning: {
    icon: AlertTriangle,
    accent: 'text-amber-600 dark:text-amber-400',
  },
  error: {
    icon: XCircle,
    accent: 'text-rose-600 dark:text-rose-400',
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => {
        const cfg = VARIANT_CONFIG[toast.variant];
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className="glass-elevated pointer-events-auto flex items-start gap-3 rounded-2xl p-3.5 shadow-lg transition-all"
          >
            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', cfg.accent)} strokeWidth={1.75} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Cerrar notificación"
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
