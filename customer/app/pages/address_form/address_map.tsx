import type { Map as LeafletMap } from 'leaflet'
import type { MapContainerProps } from 'react-leaflet'
import type { Ref } from 'react'
import { AttributionControl, MapContainer, TileLayer } from 'react-leaflet'
import { MapPin } from 'lucide-react'
import 'leaflet/dist/leaflet.css'

type AddressMapProps = MapContainerProps & {
  lifted?: boolean
  ref?: Ref<LeafletMap>
  wrong?: boolean
}

const AddressMap = ({ children, lifted, wrong, ...props }: AddressMapProps) => (
  <div className="address-map relative size-full">
    <MapContainer
      attributionControl={false}
      className="size-full"
      zoomControl={false}
      {...props}
    >
      <AttributionControl prefix={false} />
      <TileLayer
        attribution='© <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">OpenStreetMap</a>'
        maxZoom={19}
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {children}
    </MapContainer>
    <span
      aria-hidden
      className={`pointer-events-none absolute top-1/2 left-1/2 z-500 size-1.5 -translate-1/2 rounded-full bg-foreground transition-opacity duration-150 ${lifted ? '' : 'opacity-0'}`}
    />
    <MapPin
      aria-hidden
      className={`pointer-events-none absolute top-1/2 left-1/2 z-500 size-11 -translate-x-1/2 -translate-y-11/12 stroke-white stroke-[1.5] drop-shadow-md transition-[fill,translate] duration-150 ease-out-quint [&_circle]:fill-white ${wrong ? 'fill-danger' : 'fill-accent'} ${lifted ? 'motion-safe:-translate-y-12' : ''}`}
    />
  </div>
)

export { AddressMap }
