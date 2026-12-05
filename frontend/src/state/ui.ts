import { create } from 'zustand'

export type ToastKind = 'success' | 'error' | 'info'

export interface ToastItem {
  id: number
  message: string
  kind: ToastKind
}

interface UiState {
  toasts: ToastItem[]
  focusMode: boolean
  toast: (message: string, kind?: ToastKind) => void
  dismiss: (id: number) => void
  setFocusMode: (value: boolean) => void
}

let toastId = 0

export const useUi = create<UiState>((set) => ({
  toasts: [],
  focusMode: false,
  toast: (message, kind = 'info') => {
    const id = ++toastId
    set((state) => ({ toasts: [...state.toasts, { id, message, kind }] }))
    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }))
    }, 4200)
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
  setFocusMode: (value) => set({ focusMode: value }),
}))
