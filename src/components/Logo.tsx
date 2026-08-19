import NavLogo from "@/assets/favicon.svg"
import { cn } from "@/lib/utils"

interface LogoProps {
  className?: string
}

const Logo = ({ className }: LogoProps) => {
  return (
    <img
      src={NavLogo}
      alt="Judge"
      className={cn("h-6 w-auto object-contain", className)}
    />
  )
}

export default Logo