import { AlertTriangle, ExternalLink, X } from 'lucide-react';

interface ViewerDiscretionModalProps {
  open: boolean;
  targetUrl: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ViewerDiscretionModal({
  open,
  targetUrl,
  onCancel,
  onConfirm,
}: ViewerDiscretionModalProps) {
  if (!open || !targetUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="discretion-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#273E54] dark:bg-[#132232]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 id="discretion-title" className="text-lg font-bold text-[#003457] dark:text-white">
              Viewer Discretion Advised
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#1A2D40]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          You are about to leave Tourism Saskatchewan’s main destination site for the external{' '}
          <strong className="font-semibold text-slate-900 dark:text-white">
            Fish &amp; Hunt Saskatchewan
          </strong>{' '}
          portal, which contains hunting and angling imagery that may require viewer discretion.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#273E54] dark:text-slate-200 dark:hover:bg-[#1A2D40]"
          >
            Stay Here
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-lg bg-[#046A38] px-4 py-2 text-sm font-semibold text-white hover:bg-[#03552d]"
          >
            Continue to Portal
            <ExternalLink className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
