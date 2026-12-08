/*
 * Общий конфиг карты: его читают и приложение, и scripts/make-tiles.ts.
 * Поэтому здесь не должно быть импортов из Node или браузерных API.
 * Пути указываются от корня проекта.
 */

// --- Исходник ---

export const MAP_SOURCE_PATH = 'source/Revelia2.1.png'

/** Размер исходника, px. `npm run tiles` сверяет его с метаданными файла. */
export const MAP_WIDTH = 13332
export const MAP_HEIGHT = 8637

// --- Тайлы ---

export const TILE_SIZE = 256
export const TILE_FORMAT = 'webp'

/** Папка, которую Vite раздаёт из корня сайта. */
export const PUBLIC_DIR = 'public'
/** Подпапка тайлов внутри PUBLIC_DIR. Её содержимое удаляется при каждой нарезке. */
const TILES_SUBDIR = 'tiles'

export const TILES_DIR = `${PUBLIC_DIR}/${TILES_SUBDIR}`
export const TILE_URL = `/${TILES_SUBDIR}/{z}/{x}/{y}.${TILE_FORMAT}`

export const WEBP_QUALITY = 85
/** 0 (быстро) … 6 (меньше файлы). */
export const WEBP_EFFORT = 4

/**
 * Сколько тайлов кодируется одновременно. Выше 4 ускорения не будет, пока не
 * увеличен UV_THREADPOOL_SIZE: это размер пула потоков Node по умолчанию.
 */
export const TILE_CONCURRENCY = 4

// --- Зумы и поведение карты ---

/** На этом зуме 1px карты = 1px экрана. */
export const MAX_ZOOM = Math.ceil(
  Math.log2(Math.max(MAP_WIDTH, MAP_HEIGHT) / TILE_SIZE),
)

/** На zoom 0 вся карта помещается в один тайл, то есть влезает на любой экран. */
export const MIN_ZOOM = 0

/** Центр до первого fitBounds. */
export const INITIAL_CENTER: [number, number] = [0, 0]

/** 1 — карту нельзя вытащить за её границы. */
export const MAX_BOUNDS_VISCOSITY = 1
