import { memo } from 'react'
import { CRS } from 'leaflet'
import { MapContainer } from 'react-leaflet'
import {
  INITIAL_CENTER,
  MAX_BOUNDS_VISCOSITY,
  MAX_ZOOM,
  MIN_ZOOM,
} from '../../config'
import { MapLayers } from './MapLayers'
import './Map.css'

/**
 * Не подписывается на стор и не принимает пропсов, поэтому не перерендеривается
 * при изменении состояния. Всё, что зависит от стора, выносить в дочерние
 * компоненты со своими селекторами.
 */
export const MapView = memo(function MapView() {
  return (
    <MapContainer
      className="map"
      crs={CRS.Simple}
      center={INITIAL_CENTER}
      zoom={MIN_ZOOM}
      minZoom={MIN_ZOOM}
      maxZoom={MAX_ZOOM}
      maxBoundsViscosity={MAX_BOUNDS_VISCOSITY}
      preferCanvas
    >
      <MapLayers />
    </MapContainer>
  )
})
