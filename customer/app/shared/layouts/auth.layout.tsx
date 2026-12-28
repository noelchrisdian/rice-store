import { Link, Outlet, useLocation } from 'react-router'

const AuthLayout = () => (
  <main className="grid min-h-dvh place-items-center bg-[#fbf4dc] bg-[url(/images/rice_field_phone.svg)] bg-size-[100%_auto] bg-bottom bg-no-repeat p-4 sm:bg-[url(/images/rice_field.svg)] lg:p-8">
    <div
      className="form-card w-full max-w-110 rounded-2xl bg-surface px-5 pt-2.5 pb-2.5 shadow-[0_12px_40px_rgb(20_60_20/0.16)] lg:px-10 lg:pt-7.5 lg:pb-7.5 lg:has-[[data-wide]]:max-w-160"
      key={useLocation().pathname}
    >
      <Link
        className="inline-flex h-11 items-center font-heading text-lg font-semibold text-accent transition-colors duration-150 hover:text-accent-hover"
        to="/"
      >
        Toko Beras AD
      </Link>
      <Outlet />
    </div>
  </main>
)

export { AuthLayout as default }
