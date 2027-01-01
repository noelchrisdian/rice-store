import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

import 'dayjs/locale/id'

dayjs.extend(utc)

const NextOpenDay = (day: Dayjs): Dayjs => {
  const next = day.add(1, 'day')
  return next.day() === 0 ? next.add(1, 'day') : next
}

const EstimateDelivery = (time: Date | string) => {
  const day = dayjs(time).utcOffset(7).locale('id')
  const today = day.day() !== 0 && day.hour() < 16
  const processed = today ? day : NextOpenDay(day)
  const first = NextOpenDay(processed)
  const last = NextOpenDay(first)
  const sameMonth = first.month() === last.month()
  const separator = last.diff(first, 'day') > 1 ? ' atau ' : sameMonth ? '–' : ' – '

  return {
    today,
    over: dayjs().isAfter(last.endOf('day')),
    processed: processed.format('dddd, D MMMM'),
    arrival: `${first.format(sameMonth ? 'D' : 'D MMMM')}${separator}${last.format('D MMMM')}`
  }
}

const FormatDeadline = (time: string): string =>
  dayjs(time).utcOffset(7).locale('id').format('dddd, D MMMM YYYY, HH.mm[\u00a0WIB]')

const FormatDistance = (distance: number): string =>
  `${(distance > 10 ? Math.ceil(distance * 10) / 10 : distance).toLocaleString('id-ID', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1
  })} km`

export { EstimateDelivery, FormatDeadline, FormatDistance }
