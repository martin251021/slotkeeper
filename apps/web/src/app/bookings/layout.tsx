import { LogoLink } from '@/components/logo'

/** Puts the logo above the guest's booking page, opened from the confirmation email. */
export default function Layout({ children }: LayoutProps<'/bookings'>) {
  return (
    <>
      <header className="mx-auto w-full max-w-xl px-4 pt-6 sm:px-6">
        <LogoLink />
      </header>
      {children}
    </>
  )
}
