import { SiteHeader } from '@/components/site-header'

export default function Layout({ children }: LayoutProps<'/bookings'>) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  )
}
