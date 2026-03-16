"use client"

import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

// Auto-dismiss sau 4 giây; bấm vào toast hoặc nút X để đóng ngay
const TOAST_DURATION_MS = 4000

export function Toaster() {
  const { toasts, dismiss } = useToast()

  return (
    <ToastProvider duration={TOAST_DURATION_MS}>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast
            key={id}
            duration={TOAST_DURATION_MS}
            onClick={() => dismiss(id)}
            className="cursor-pointer"
            {...props}
          >
            <div className="grid gap-1 min-w-0 flex-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose onClick={(e) => e.stopPropagation()} />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
