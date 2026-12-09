import { LogoLink } from '@/components/logo'

/** Puts the logo above every page of the owner area, linking back to the home page. */
export default function Layout({ children }: LayoutProps<'/dashboard'>) {
  return (
    <>
      <header className="mx-auto w-full max-w-2xl px-6 pt-6">
        <LogoLink />
      </header>
      {children}
    </>
  )
}
