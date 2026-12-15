import { SiteHeader } from '@/components/site-header'

/** No header actions: Clerk's forms link to each other, and the logo leads back home. */
export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  )
}
