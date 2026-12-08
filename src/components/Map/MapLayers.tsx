import { useEffect, useMemo } from 'react'
import { latLngBounds } from 'leaflet'
import { TileLayer, useMap } from 'react-leaflet'
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  MAX_ZOOM,
  MIN_ZOOM,
  TILE_SIZE,
  TILE_URL,
} from '../../config'

export function MapLayers() {
  const map = useMap()

  // Пиксели исходника -> координаты CRS.Simple: левый нижний и правый верхний углы.
  const bounds = useMemo(
    () =>
      latLngBounds(
        map.unproject([0, MAP_HEIGHT], MAX_ZOOM),
        map.unproject([MAP_WIDTH, 0], MAX_ZOOM),
      ),
    [map],
  )

  useEffect(() => {
    map.fitBounds(bounds, { animate: false })
    map.setMaxBounds(bounds)
  }, [map, bounds])

  return (
    <TileLayer
      url={TILE_URL}
      tileSize={TILE_SIZE}
      minNativeZoom={MIN_ZOOM}
      maxNativeZoom={MAX_ZOOM}
      bounds={bounds}
      noWrap
    />
  )
}
