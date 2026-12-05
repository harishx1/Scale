import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

import { useUi } from '../state/ui'

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

const tones = {
  success: 'border-primary/30 bg-primary-soft text-primary',
  error: 'alert-danger',
  info: 'border-line bg-surface text-ink',
}

export function ToastHost() {
  const toasts = useUi((state) => state.toasts)
  const dismiss = useUi((state) => state.dismiss)

  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4" aria-live="polite">
      {toasts.map((toast) => {
        const Icon = icons[toast.kind]
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lift animate-in ${tones[toast.kind]}`}
          >
            <Icon size={17} className="mt-0.5 shrink-0" />
            <p className="flex-1 text-sm font-medium">{toast.message}</p>
            <button onClick={() => dismiss(toast.id)} aria-label="Dismiss" className="text-current/70 hover:text-current">
              <X size={15} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
