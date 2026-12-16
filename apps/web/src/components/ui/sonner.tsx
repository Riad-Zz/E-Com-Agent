"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import {
  FiCheckCircle,
  FiInfo,
  FiAlertTriangle,
  FiAlertOctagon,
  FiLoader,
} from "react-icons/fi"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <FiCheckCircle className="size-4" aria-hidden="true" />,
        info: <FiInfo className="size-4" aria-hidden="true" />,
        warning: <FiAlertTriangle className="size-4" aria-hidden="true" />,
        error: <FiAlertOctagon className="size-4" aria-hidden="true" />,
        loading: <FiLoader className="size-4 animate-spin" aria-hidden="true" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
