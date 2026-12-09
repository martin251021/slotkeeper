import { SiteHeader } from '@/components/site-header'

/** The site header above the guest's booking page, opened from the confirmation email. */
export default function Layout({ children }: LayoutProps<'/bookings'>) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  )
}
