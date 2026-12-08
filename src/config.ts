/** Размер исходной карты source/Revelia2.1.png, px. */
export const MAP_WIDTH = 13332
export const MAP_HEIGHT = 8637

export const TILE_SIZE = 256

/** На этом зуме 1px карты = 1px экрана. */
export const MAX_ZOOM = Math.ceil(
  Math.log2(Math.max(MAP_WIDTH, MAP_HEIGHT) / TILE_SIZE),
)

/** На zoom 0 вся карта помещается в один тайл, то есть влезает на любой экран. */
export const MIN_ZOOM = 0

export const TILE_URL = '/tiles/{z}/{x}/{y}.webp'
