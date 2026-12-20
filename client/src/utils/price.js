const handleCurrency = (price) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
        minimumFractionDigits: 0
    }).format(price);
}

const wholeNumberInput = {
    formatter: (value) => `${value ?? ''}`.replace(/\B(?=(\d{3})+$)/g, '.'),
    parser: (value) => value.replace(/\D/g, ''),
    inputMode: 'numeric'
}

export {
    handleCurrency,
    wholeNumberInput
}