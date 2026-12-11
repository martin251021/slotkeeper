import { SiteHeader } from '@/components/site-header'

/**
 * The site header above the sign-in and sign-up pages, without actions: Clerk's forms link
 * to each other, and the logo leads back home.
 */
export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  )
}
