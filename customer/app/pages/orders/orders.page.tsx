import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { Skeleton, toast } from '@heroui/react'
import { useEffect } from 'react'
import { useLocation, useNavigate, useNavigation } from 'react-router'

import type { Route } from './+types/orders.page'
import { ApiError } from '~/shared/utils/api.utils'
import { Breadcrumb } from '~/shared/components/breadcrumb'
import { BuyAgain } from '~/shared/utils/order_action.utils'
import { OrderCard } from './order_card'
import { OrdersQuery } from '~/api/order/order.api'
import { queryClient } from '~/shared/utils/query.utils'
import { RangeSelect, StatusSection } from './filter.section'
import { ReadFilters } from './filter.utils'
import { SubmitButton } from '~/shared/components/submit_button'

const meta: Route.MetaFunction = () => [{ title: 'Pesanan - Toko Beras AD' }]

const clientLoader = ({ request }: Route.ClientLoaderArgs) => {
  const { range, status } = ReadFilters(new URL(request.url).search)
  queryClient.infiniteQuery(OrdersQuery(range.value, status.value)).catch(() => null)
  return null
}

const clientAction = ({ request }: Route.ClientActionArgs) => BuyAgain(request)

const OrdersPage = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const next = useNavigation().location
  const { search } = next?.pathname === location.pathname ? next : location
  const { range, status } = ReadFilters(search)
  const filtered = Boolean(range.value || status.value)
  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPlaceholderData: waiting
  } = useInfiniteQuery({
    ...OrdersQuery(range.value, status.value),
    placeholderData: keepPreviousData,
    refetchOnMount: false,
    refetchOnWindowFocus: 'always',
    retry: false,
    throwOnError: (failure, { state }) =>
      !state.data && !(failure instanceof ApiError && failure.status === 401)
  })
  const loaded = data?.pages.flatMap((page) => page.orders)
  const orders = waiting && !loaded?.length ? undefined : loaded
  const signedOut = error instanceof ApiError && error.status === 401

  useEffect(() => {
    if (!signedOut) return
    queryClient.clear()
    navigate(`/masuk?lanjut=${encodeURIComponent(`/pesanan${search}`)}`, { replace: true })
  }, [navigate, search, signedOut])

  const HandleFilter = (name: string) => (slug: string) => {
    const params = new URLSearchParams(search)
    if (slug === 'semua') params.delete(name)
    else params.set(name, slug)
    navigate({ search: params.toString() }, { preventScrollReset: true, replace: true })
  }

  const HandleMore = async () => {
    const { error } = await fetchNextPage()
    if (error && !(error instanceof ApiError && error.status === 401)) {
      toast.danger('Pesanan belum dimuat, coba lagi')
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100svh-3.5rem)] max-w-236 flex-col lg:min-h-svh lg:pt-28">
      <Breadcrumb page="Pesanan" />
      <div className="px-4 pt-1 sm:px-6 lg:pt-0">
        <div className="flex min-h-11 items-center justify-between gap-4">
          <h1 className="text-[26px] leading-tight font-semibold lg:text-[32px]">Pesanan</h1>
          {(filtered || orders?.length !== 0) && (
            <RangeSelect onChange={HandleFilter('waktu')} value={range.slug} />
          )}
        </div>
        {(filtered || orders?.length !== 0) && (
          <StatusSection onChange={HandleFilter('status')} value={status.slug} />
        )}
      </div>
      {!orders ? (
        <div
          aria-label="Memuat pesanan"
          className="mt-5 grid gap-4 px-4 sm:px-6 lg:mt-4 lg:gap-3"
          role="status"
        >
          {[1, 2, 3].map((key) => (
            <div className="rounded-2xl bg-surface p-5 shadow-surface lg:px-6" key={key}>
              <div className="flex items-center justify-between border-b border-separator pb-4">
                <Skeleton className="h-5 w-32 rounded-lg" />
                <Skeleton className="h-7 w-24 rounded-full" />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-5 pt-4">
                <Skeleton className="size-18 rounded-lg" />
                <Skeleton className="h-5 w-40 rounded-lg" />
                <div className="flex h-11 items-center justify-between max-lg:basis-full lg:ml-auto lg:gap-4">
                  <Skeleton className="h-6 w-24 rounded-lg" />
                  <Skeleton className="h-11 w-26 rounded-xl lg:w-40" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : orders.length > 0 ? (
        <div
          aria-busy={waiting}
          className={`mt-5 px-4 transition-opacity ease-out sm:px-6 lg:mt-4 ${waiting ? 'opacity-50 duration-150' : 'duration-200'}`}
          key="orders"
        >
          <ul className="grid gap-4 lg:gap-3">
            {orders.map((order) => (
              <li className="fade-in" key={order._id}>
                <OrderCard order={order} />
              </li>
            ))}
          </ul>
          {hasNextPage && (
            <>
              <p className="mt-5 text-center text-muted tabular-nums" role="status">
                {orders.length} dari {data?.pages.at(-1)?.meta.total} pesanan
              </p>
              <SubmitButton
                className="mt-3 border-field-border bg-surface text-accent sm:mx-auto sm:flex sm:w-50"
                isPending={isFetchingNextPage}
                label="Muat lainnya"
                onPress={HandleMore}
                type="button"
                variant="outline"
              />
            </>
          )}
        </div>
      ) : (
        <div
          className={`fade-in grid grow place-content-center justify-items-center px-4 pt-6 text-center ${filtered ? 'pb-47 lg:pb-70' : 'pb-32 lg:pb-55'}`}
          key="empty"
        >
          <img
            alt=""
            height={160}
            src={filtered ? '/images/no_match.svg' : '/images/no_orders.svg'}
            width={200}
          />
          <h2 className="mt-5 text-xl font-medium">
            {filtered ? 'Tidak ada pesanan yang cocok' : 'Belum ada pesanan'}
          </h2>
        </div>
      )}
    </div>
  )
}

export { clientAction, clientLoader, meta, OrdersPage as default }
