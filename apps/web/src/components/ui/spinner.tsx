import { cn } from "cn"
import { FiLoader } from "react-icons/fi"

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <FiLoader data-slot="spinner" role="status" aria-label="Loading" className={cn("size-4 animate-spin", className)} {...props} />
  )
}

export { Spinner }
