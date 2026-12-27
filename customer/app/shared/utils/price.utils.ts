const FormatPrice = (price: number): string =>
  `Rp${price.toLocaleString('id-ID', { maximumFractionDigits: 0 })}`

export { FormatPrice }
