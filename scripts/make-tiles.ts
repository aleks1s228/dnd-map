/*
 * Нарезает исходную карту на тайлы {z}/{x}/{y} (x — столбец, y — строка).
 * Все параметры берутся из src/config.ts. Запуск: npm run tiles
 */
import { mkdir, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import {
  MAP_HEIGHT,
  MAP_SOURCE_PATH,
  MAP_WIDTH,
  MAX_ZOOM,
  MIN_ZOOM,
  PUBLIC_DIR,
  TILE_CONCURRENCY,
  TILE_FORMAT,
  TILE_SIZE,
  TILES_DIR,
  WEBP_EFFORT,
  WEBP_QUALITY,
} from '../src/config.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = path.resolve(ROOT, MAP_SOURCE_PATH)
const OUTPUT = path.resolve(ROOT, TILES_DIR)
const KEEP_FILE = '.gitkeep'
const CHANNELS = 4 // RGBA
const SHARP_INPUT = { limitInputPixels: false }
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 }
const BYTES_IN_MB = 1024 * 1024
const MS_IN_SECOND = 1000

interface Level {
  z: number
  width: number
  height: number
  pixels: Buffer
}

interface Stats {
  saved: number
  skipped: number
  bytes: number
}

async function checkSource() {
  const { width, height } = await sharp(SOURCE, SHARP_INPUT)
    .metadata()
    .catch((error: Error) => {
      throw new Error(
        `Не удалось прочитать исходник ${SOURCE}: ${error.message}\n` +
          'Проверьте, что файл на месте и MAP_SOURCE_PATH в src/config.ts верен.',
      )
    })

  if (width !== MAP_WIDTH || height !== MAP_HEIGHT) {
    throw new Error(
      `Размер исходника ${width}x${height} не совпадает с конфигом ${MAP_WIDTH}x${MAP_HEIGHT}.\n` +
        `Исправьте в src/config.ts: MAP_WIDTH = ${width}, MAP_HEIGHT = ${height}.`,
    )
  }
}

/** Удаляет старые тайлы, сохраняя .gitkeep. */
async function cleanOutput() {
  // Защита от опечатки в конфиге: чистить можно только подпапку внутри PUBLIC_DIR.
  const relative = path.relative(path.resolve(ROOT, PUBLIC_DIR), OUTPUT)
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(
      `Папка вывода ${OUTPUT} должна быть подпапкой ${PUBLIC_DIR}/. Проверьте src/config.ts.`,
    )
  }

  await mkdir(OUTPUT, { recursive: true })
  const entries = await readdir(OUTPUT)
  await Promise.all(
    entries
      .filter((name) => name !== KEEP_FILE)
      .map((name) =>
        rm(path.join(OUTPUT, name), { recursive: true, force: true }),
      ),
  )
}

/** Декодирует и уменьшает исходник один раз на уровень, в raw RGBA. */
async function renderLevel(z: number): Promise<Level> {
  const scale = 2 ** (z - MAX_ZOOM)
  const width = Math.ceil(MAP_WIDTH * scale)
  const height = Math.ceil(MAP_HEIGHT * scale)
  const pixels = await sharp(SOURCE, SHARP_INPUT)
    .resize(width, height, { fit: 'fill', kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer()

  return { z, width, height, pixels }
}

function isTransparent(
  level: Level,
  left: number,
  top: number,
  width: number,
  height: number,
) {
  for (let row = top; row < top + height; row++) {
    const start = (row * level.width + left) * CHANNELS
    const end = start + width * CHANNELS
    for (let alpha = start + CHANNELS - 1; alpha < end; alpha += CHANNELS) {
      if (level.pixels[alpha] !== 0) return false
    }
  }
  return true
}

async function saveTile(level: Level, x: number, y: number, stats: Stats) {
  const left = x * TILE_SIZE
  const top = y * TILE_SIZE
  const width = Math.min(TILE_SIZE, level.width - left)
  const height = Math.min(TILE_SIZE, level.height - top)

  if (isTransparent(level, left, top, width, height)) {
    stats.skipped++
    return
  }

  const column = path.join(OUTPUT, `${level.z}`, `${x}`)
  // Папка создаётся только для столбцов, где есть хотя бы один тайл.
  await mkdir(column, { recursive: true })

  const { size } = await sharp(level.pixels, {
    ...SHARP_INPUT,
    raw: { width: level.width, height: level.height, channels: CHANNELS },
  })
    .extract({ left, top, width, height })
    .extend({
      right: TILE_SIZE - width,
      bottom: TILE_SIZE - height,
      background: TRANSPARENT,
    })
    .webp({ quality: WEBP_QUALITY, effort: WEBP_EFFORT })
    .toFile(path.join(column, `${y}.${TILE_FORMAT}`))

  stats.saved++
  stats.bytes += size
}

/** Выполняет задачи, держа одновременно не больше limit штук. */
async function runLimited(tasks: (() => Promise<void>)[], limit: number) {
  const queue = tasks.values()
  const worker = async () => {
    for (const task of queue) await task()
  }
  await Promise.all(Array.from({ length: limit }, worker))
}

async function cutLevel(z: number): Promise<Stats> {
  const level = await renderLevel(z)
  const columns = Math.ceil(level.width / TILE_SIZE)
  const rows = Math.ceil(level.height / TILE_SIZE)
  const stats: Stats = { saved: 0, skipped: 0, bytes: 0 }

  const tasks: (() => Promise<void>)[] = []
  for (let x = 0; x < columns; x++) {
    for (let y = 0; y < rows; y++) {
      tasks.push(() => saveTile(level, x, y, stats))
    }
  }
  await runLimited(tasks, TILE_CONCURRENCY)

  console.log(
    `z=${z}: ${level.width}x${level.height} px, сетка ${columns}x${rows}, ` +
      `тайлов ${stats.saved}, пустых пропущено ${stats.skipped}, ` +
      `${formatMb(stats.bytes)}`,
  )
  return stats
}

function formatMb(bytes: number) {
  return `${(bytes / BYTES_IN_MB).toFixed(1)} МБ`
}

async function main() {
  const started = Date.now()

  if (!Number.isInteger(TILE_CONCURRENCY) || TILE_CONCURRENCY < 1) {
    throw new Error('TILE_CONCURRENCY в src/config.ts должен быть целым числом от 1.')
  }
  if (MIN_ZOOM < 0 || MIN_ZOOM > MAX_ZOOM) {
    throw new Error(`MIN_ZOOM в src/config.ts должен быть от 0 до ${MAX_ZOOM}.`)
  }
  // Сначала проверки: при ошибке старые тайлы должны остаться на месте.
  await checkSource()
  await cleanOutput()

  console.log(
    `Нарезка ${MAP_SOURCE_PATH} (${MAP_WIDTH}x${MAP_HEIGHT}) в ${TILES_DIR}, зумы ${MIN_ZOOM}-${MAX_ZOOM}`,
  )

  let saved = 0
  let bytes = 0
  // Уровни по очереди: в памяти держится только один raw-буфер.
  for (let z = MIN_ZOOM; z <= MAX_ZOOM; z++) {
    const stats = await cutLevel(z)
    saved += stats.saved
    bytes += stats.bytes
  }

  const seconds = ((Date.now() - started) / MS_IN_SECOND).toFixed(1)
  console.log(`Готово: тайлов ${saved}, ${formatMb(bytes)}, ${seconds} с`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
