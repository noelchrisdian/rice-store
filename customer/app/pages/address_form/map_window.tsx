import type { LeafletEventHandlerFnMap, Map as LeafletMap } from 'leaflet'
import { Button, Modal, Spinner, useMediaQuery } from '@heroui/react'
import { Circle } from 'react-leaflet'
import { latLng } from 'leaflet'
import { LocateFixed, Minus, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'

import { AddressMap } from './address_map'
import { useBackToClose } from '~/shared/utils/close_watcher.utils'

type Position = { latitude: number; longitude: number }

type MapWindowProps = {
  onClose: () => void
  onUse: (position: Position) => void
  open: boolean
  position: Position | undefined
}

const STORE = latLng(-7.505165, 110.207374)
const LOCATE_OPTIONS = { enableHighAccuracy: true, maxZoom: 17, setView: true }

const MapWindow = ({ onClose, onUse, open, position }: MapWindowProps) => {
  const desktop = useMediaQuery('(width >= 64rem)')
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [map, setMap] = useState<LeafletMap | null>(null)
  const [dragging, setDragging] = useState(false)
  const [search, setSearch] = useState<'failed' | 'running' | null>(position ? null : 'running')
  const [{ center, zoom }, setView] = useState({
    center: position ? latLng(position.latitude, position.longitude) : STORE,
    zoom: position ? 17 : 11
  })

  const distance = STORE.distanceTo(center) / 1000
  const outside = distance > 10
  const imprecise = zoom < 16
  const moved = !center.equals(STORE, 1e-5)

  useBackToClose(open, onClose)

  useEffect(() => {
    if (!map) return

    const container = map.getContainer()
    container.role = 'application'
    container.ariaLabel = 'Peta, geser dengan tombol panah'

    const handlers: LeafletEventHandlerFnMap = {
      click: ({ latlng, originalEvent }) => {
        if (originalEvent.detail < 2) map.panTo(latlng, { animate: !reducedMotion })
      },
      dragstart: () => setDragging(true),
      locationerror: () => setSearch((current) => current && 'failed'),
      locationfound: () => setSearch(null),
      moveend: () => {
        setDragging(false)
        setView({ center: map.getCenter(), zoom: map.getZoom() })
      },
      movestart: () => {
        map.stopLocate()
        setSearch(null)
      }
    }
    map.on(handlers)
    return () => {
      map.off(handlers)
    }
  }, [map, reducedMotion])

  useEffect(() => {
    if (!position) map?.locate(LOCATE_OPTIONS)
  }, [map])

  const HandleUse = () => {
    if (!map) return
    const { lat, lng } = map.getCenter()
    onUse({ latitude: lat, longitude: lng })
  }

  const HandleLocate = () => {
    setSearch('running')
    map?.locate(LOCATE_OPTIONS)
  }

  return (
    <Modal.Backdrop isOpen={open} onOpenChange={onClose}>
      <Modal.Container className="window" placement="center" size={desktop ? 'md' : 'full'}>
        <Modal.Dialog className="p-0 lg:max-w-160 lg:rounded-3xl">
          <Modal.CloseTrigger
            aria-label="Tutup"
            className="top-[calc(0.375rem+env(safe-area-inset-top))] left-1.5 size-11 not-hover:bg-transparent lg:top-3 lg:right-3 lg:left-auto"
          />
          <Modal.Header className="h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 items-center justify-end pb-3.5 lg:h-17 lg:items-start lg:justify-center lg:px-6 lg:pb-0">
            <Modal.Heading className="text-xl leading-snug font-semibold lg:text-lg">
              Pilih lokasi
            </Modal.Heading>
          </Modal.Header>
          <div className="relative isolate min-h-0 grow lg:h-110 lg:shrink">
            <AddressMap
              center={center}
              doubleClickZoom="center"
              inertia={!reducedMotion}
              lifted={dragging}
              minZoom={9}
              ref={setMap}
              scrollWheelZoom="center"
              touchZoom="center"
              wrong={outside}
              zoom={zoom}
              zoomAnimation={!reducedMotion}
            >
              <Circle
                center={STORE}
                interactive={false}
                pathOptions={{
                  className: 'fill-foreground stroke-foreground',
                  fillOpacity: 0.08,
                  weight: 2
                }}
                radius={10_000}
              />
            </AddressMap>
            <Button
              className="absolute bottom-8 left-3 z-1000 bg-surface pr-3.5 pl-3 text-accent shadow-md hover:bg-default"
              onPress={HandleLocate}
              variant="ghost"
            >
              {search === 'running' ? (
                <Spinner aria-hidden color="current" size="sm" />
              ) : (
                <LocateFixed aria-hidden />
              )}
              Gunakan lokasi saya
            </Button>
            <div className="absolute right-3 bottom-8 z-1000 grid divide-y divide-separator rounded-xl bg-surface shadow-md">
              {[
                { Icon: Plus, label: 'Perbesar peta', limit: 19, step: 1 },
                { Icon: Minus, label: 'Perkecil peta', limit: 9, step: -1 }
              ].map(({ Icon, label, limit, step }) => (
                <Button
                  aria-label={label}
                  className="w-11 text-accent-hover transition-[background-color,scale] duration-150 ease-out-quint data-pressed:transform-none motion-safe:data-pressed:scale-90"
                  isDisabled={zoom === limit}
                  isIconOnly
                  key={label}
                  onPress={() => map?.setZoom(map.getZoom() + step)}
                  variant="ghost"
                >
                  <Icon aria-hidden />
                </Button>
              ))}
            </div>
          </div>
          <div className="shrink-0 px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:px-6 lg:pb-6">
            <div className="min-h-12 max-[22.5rem]:min-h-18" role="status">
              {search === 'running' ? (
                <p>Mencari lokasi Anda</p>
              ) : search === 'failed' ? (
                <p>Lokasi Anda tidak ditemukan, geser peta ke alamat Anda</p>
              ) : outside ? (
                <p className="text-danger">
                  Lokasi ini{' '}
                  {(Math.ceil(distance * 10) / 10).toLocaleString('id-ID', {
                    minimumFractionDigits: 1
                  })}{' '}
                  km dari toko, kami mengantar sampai 10 km
                </p>
              ) : imprecise ? (
                <p>Perbesar peta sampai jalan di alamat Anda terlihat</p>
              ) : (
                <>
                  <p>Geser peta sampai pin berada di alamat Anda</p>
                  <p className="text-muted">
                    {distance.toLocaleString('id-ID', {
                      maximumFractionDigits: 1,
                      minimumFractionDigits: 1
                    })}{' '}
                    km dari toko
                  </p>
                </>
              )}
            </div>
            <Button
              className="mt-3 h-12 disabled:bg-default disabled:text-muted disabled:opacity-100"
              fullWidth
              isDisabled={search === 'running' || !moved || outside || imprecise}
              onPress={HandleUse}
            >
              Pilih lokasi ini
            </Button>
          </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}

export { MapWindow }
