import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

const Breadcrumb = ({ page }: { page: string }) => (
  <nav aria-label="Jejak halaman" className="mb-4 hidden px-6 text-sm leading-6 lg:block">
    <ol className="flex items-center gap-2">
      <li>
        <Link
          className="relative text-muted transition-colors duration-150 after:absolute after:-inset-2.5 hover:text-accent"
          to="/"
        >
          Beranda
        </Link>
      </li>
      <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted" />
      <li aria-current="page" className="truncate font-semibold">
        {page}
      </li>
    </ol>
  </nav>
)

export { Breadcrumb }
