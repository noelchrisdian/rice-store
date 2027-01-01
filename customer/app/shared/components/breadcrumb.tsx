import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

type BreadcrumbProps = {
  page: string
  parents?: { label: string; to: string }[]
}

const Breadcrumb = ({ page, parents = [] }: BreadcrumbProps) => (
  <nav aria-label="Jejak halaman" className="mb-4 hidden px-6 text-sm leading-6 lg:block print:hidden">
    <ol className="flex items-center gap-2">
      {[{ label: 'Beranda', to: '/' }, ...parents].map(({ label, to }) => (
        <li className="flex items-center gap-2" key={to}>
          <Link
            className="relative text-muted transition-colors duration-150 after:absolute after:-inset-2.5 hover:text-accent"
            to={to}
          >
            {label}
          </Link>
          <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted" />
        </li>
      ))}
      <li aria-current="page" className="truncate font-semibold">
        {page}
      </li>
    </ol>
  </nav>
)

export { Breadcrumb }
