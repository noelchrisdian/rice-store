const NextPath = (url: string): string => {
  const { origin, searchParams } = new URL(url)
  const next = searchParams.get('lanjut') ?? '/'
  if (!URL.canParse(next, origin)) return '/'

  const target = new URL(next, origin)
  if (target.origin !== origin || target.pathname.startsWith('//')) return '/'
  return target.pathname + target.search + target.hash
}

export { NextPath }
