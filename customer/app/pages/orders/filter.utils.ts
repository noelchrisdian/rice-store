const STATUSES = [
  { label: 'Semua', slug: 'semua', value: '' },
  { label: 'Belum dibayar', slug: 'belum-dibayar', value: 'pending' },
  { label: 'Diproses', slug: 'diproses', value: 'processing' },
  { label: 'Dikirim', slug: 'dikirim', value: 'shipped' },
  { label: 'Selesai', slug: 'selesai', value: 'delivered' },
  { label: 'Dibatalkan', slug: 'dibatalkan', value: 'failed' }
]

const RANGES = [
  { label: 'Semua waktu', slug: 'semua', value: '' },
  { label: 'Hari ini', slug: 'hari-ini', value: 'today' },
  { label: '7 hari terakhir', slug: '7-hari', value: '7d' },
  { label: '30 hari terakhir', slug: '30-hari', value: '30d' },
  { label: '90 hari terakhir', slug: '90-hari', value: '90d' }
]

const ReadFilters = (search: string) => {
  const params = new URLSearchParams(search)
  return {
    range: RANGES.find(({ slug }) => slug === params.get('waktu')) ?? RANGES[0]!,
    status: STATUSES.find(({ slug }) => slug === params.get('status')) ?? STATUSES[0]!
  }
}

export { RANGES, ReadFilters, STATUSES }
