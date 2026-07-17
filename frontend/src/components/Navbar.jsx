// Flowbite "Sticky navbar" bileşeninden uyarlandı (flowbite-mcp-pro-1.0.0/data/components/navbar.md)
// Hamburger/mobil menü kaldırıldı: DESIGN.md'ye göre mobilde yalnız logo görünür, çapalar `hidden sm:flex`.
export default function Navbar() {
  return (
    <nav className="sticky top-0 z-40 h-16 border-b border-default bg-neutral-primary-soft/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <a href="#" className="flex items-center gap-2.5">
          <svg className="h-7 w-7 text-brand" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="24" height="24" rx="6" stroke="currentColor" strokeWidth="2.5" />
            <rect x="8" y="10.5" width="12" height="7" rx="1.5" fill="currentColor" />
          </svg>
          <span className="font-display text-xl font-semibold tracking-tight text-heading">Rsize</span>
        </a>
        <div className="hidden items-center gap-8 sm:flex">
          <a
            href="#nasil-calisir"
            className="text-sm font-medium text-body transition-colors duration-150 ease-out hover:text-heading"
          >
            Nasıl çalışır
          </a>
          <a
            href="#sss"
            className="text-sm font-medium text-body transition-colors duration-150 ease-out hover:text-heading"
          >
            SSS
          </a>
        </div>
      </div>
    </nav>
  )
}
