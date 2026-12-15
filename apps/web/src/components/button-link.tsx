import Link from 'next/link'
import type { ComponentProps } from 'react'
import { type ButtonVariantProps, buttonVariants } from '@/components/ui/button'

/** Takes the same `variant` and `size` as Button. */
export function ButtonLink({
  className,
  variant,
  size,
  ...props
}: ComponentProps<typeof Link> & ButtonVariantProps) {
  return <Link className={buttonVariants({ variant, size, className })} {...props} />
}
