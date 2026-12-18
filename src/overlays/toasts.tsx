"use client"

import { Toast } from "@base-ui/react/toast"
import { CircleCheck, CircleAlert, Info, TriangleAlert, X } from "lucide-react"
import { useMemo, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"

const icons = { neutral: Info, success: CircleCheck, danger: CircleAlert, warning: TriangleAlert }
type ToastData = { tone: keyof typeof icons }

export interface ToastOptions {
  /** Reuse an id to refresh a notification in place. */
  id?: string
  title: string
  description?: string
  tone?: ToastData["tone"]
  /** Milliseconds before dismissal. Set to zero for persistent messages. */
  timeout?: number
}

export interface ToastProviderProps {
  children: ReactNode
  timeout?: number
  limit?: number
  closeLabel?: string
}

export function useToast() {
  const { add, close } = Toast.useToastManager<ToastData>()
  return useMemo(
    () => ({
      add({ tone = "neutral", title, description, id, timeout }: ToastOptions): string {
        return add({
          id,
          title,
          description,
          timeout,
          data: { tone },
          priority: tone === "danger" ? "high" : "low",
        })
      },
      close,
    }),
    [add, close],
  )
}

function Notifications({ closeLabel }: { closeLabel: string }) {
  const { toasts } = Toast.useToastManager<ToastData>()
  return (
    <Toast.Viewport className="limo-toast-viewport">
      {toasts.map((toast) => {
        const tone = toast.data?.tone ?? "neutral"
        const Icon = icons[tone]
        return (
          <Toast.Root
            key={toast.id}
            toast={toast}
            data-tone={tone}
            swipeDirection={["left", "right"]}
            className="limo-overlay limo-toast"
          >
            <Icon size={18} className="limo-toast-icon" aria-hidden />
            <Toast.Content className="limo-toast-content">
              <AdaptiveHeight>
                <Toast.Title className="limo-toast-title" />
                {toast.description && <Toast.Description className="limo-toast-description" />}
              </AdaptiveHeight>
            </Toast.Content>
            <Toast.Close className="limo-overlay-close" aria-hidden={false} aria-label={closeLabel}>
              <X size={16} aria-hidden />
            </Toast.Close>
          </Toast.Root>
        )
      })}
    </Toast.Viewport>
  )
}

export function ToastProvider({
  children,
  closeLabel = "Dismiss notification",
  timeout,
  limit,
}: ToastProviderProps) {
  return (
    <Toast.Provider timeout={timeout} limit={limit}>
      {children}
      <Toast.Portal>
        <Notifications closeLabel={closeLabel} />
      </Toast.Portal>
    </Toast.Provider>
  )
}
