import { LogoLink } from '@/components/logo'

/** Puts the logo above every owner's public booking page, the demo one included. */
export default function Layout({ children }: LayoutProps<'/u'>) {
  return (
    <>
      <header className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
        <LogoLink />
      </header>
      {children}
    </>
  )
}
