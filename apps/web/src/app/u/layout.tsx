import { SiteHeader } from '@/components/site-header'

/** The site header above every owner's public booking page, the demo one included. */
export default function Layout({ children }: LayoutProps<'/u'>) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  )
}
