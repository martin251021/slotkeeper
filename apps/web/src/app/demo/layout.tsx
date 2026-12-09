import { SiteHeader } from '@/components/site-header'

/** The site header above every page of the demo owner area. */
export default function Layout({ children }: LayoutProps<'/demo'>) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  )
}
