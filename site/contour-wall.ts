type Point = { x: number; y: number }
export type ContourCursor = Point & { strength: number }

const rows = 25
const turn = 2 * Math.PI
const folds = [
  { seed: 31, u: 0.24, v: 0.47, width: 0.25, height: 0.64, lift: -0.2, twist: 0.31, period: 9.7 },
  { seed: 79, u: 0.48, v: 0.58, width: 0.3, height: 0.68, lift: 0.21, twist: -0.34, period: 13.1 },
  { seed: 163, u: 0.73, v: 0.36, width: 0.29, height: 0.6, lift: -0.18, twist: 0.44, period: 17.9 },
  { seed: 277, u: 0.79, v: 0.73, width: 0.2, height: 0.49, lift: 0.1, twist: -0.24, period: 11.3 },
]

function hash(index: number, seed: number) {
  let bits = Math.imul(index ^ seed, 0x9e3779b1)
  bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b)
  return ((bits ^ (bits >>> 16)) >>> 0) / 2 ** 31 - 1
}

// Interpolate seeded samples so the folds wander without jumping between poses.
function noise(seed: number, time: number) {
  const step = Math.floor(time)
  const progress = time - step
  const blend = progress * progress * progress * (progress * (6 * progress - 15) + 10)
  const from = hash(step, seed)
  return from + (hash(step + 1, seed) - from) * blend
}

function movingFolds(width: number, height: number, time: number) {
  return folds.map((fold) => {
    const phase = time / fold.period
    const sample = (channel: number) => noise(fold.seed + channel * 79, phase + channel * 0.37)
    const radiusY = height * fold.height * (1 + 0.17 * sample(4))
    return {
      x: width * (fold.u + 0.15 * sample(1)),
      y: height * (fold.v + 0.19 * sample(2)),
      radiusX: width * fold.width * (1 + 0.24 * sample(3)),
      radiusY,
      lift: radiusY * (fold.lift + 0.2 * sample(5)),
      twist: fold.twist * 1.45 + 0.26 * sample(6),
      squeeze: -0.05 + 0.18 * sample(7),
    }
  })
}

export function createContourWall(width: number, height: number) {
  const columns = Math.max(1, Math.min(144, Math.round(width / 5.2)))
  const dots = Array.from({ length: rows * columns }, (_, index) => {
    const row = Math.floor(index / columns)
    const u = (index % columns) / Math.max(1, columns - 1)
    const v = row / (rows - 1)
    const edge = Math.sin(Math.PI * u) ** 0.75
    const rowWeight = row % 5 === 0 ? 1 : 0.81 + 0.08 * Math.cos(row * 1.4)
    const verticalFade = 0.69 + 0.31 * Math.sin(Math.PI * v)
    return {
      x: width * (0.02 + u * 0.95 + (v - 0.5) * (0.06 - 0.085 * u)),
      y: height * (0.48 + (v - 0.5) * (0.58 + 0.13 * u) + 0.031 * Math.sin(7 * u + 1.6 * v)),
      radius: 0.54 + 0.26 * edge + 0.045 * hash(index, 67),
      alpha: 0.66 * edge * rowWeight * verticalFade,
    }
  })
  return { width, height, dots }
}

type ContourWall = ReturnType<typeof createContourWall>

export function paintContourWall(
  ctx: CanvasRenderingContext2D,
  { width, height, dots }: ContourWall,
  elapsed: number,
  cursor: ContourCursor | null,
) {
  const current = movingFolds(width, height, elapsed / 1000)
  const fadeHeight = Math.min(16, height * 0.1)
  const reachSquared = Math.min(136, width * 0.36, height * 0.72) ** 2
  ctx.clearRect(0, 0, width, height)

  for (const dot of dots) {
    if (dot.alpha < 0.02) continue
    let { x, y, alpha } = dot
    // Compose the folds in order so each one bends the same sheet without crossing its rows.
    for (const fold of current) {
      const dx = (x - fold.x) / fold.radiusX
      const dy = (y - fold.y) / fold.radiusY
      const edge = 1 - (dx * dx + dy * dy)
      if (edge <= 0) continue

      const weight = edge * edge
      const scale = 1 + fold.squeeze * weight
      const angle = fold.twist * weight
      const sin = Math.sin(angle)
      const cos = Math.cos(angle)
      const localX = (dx * cos - dy * sin) * scale
      const localY = (dx * sin + dy * cos) * scale
      const bend = 1 - (localX * localX + localY * localY)
      x = fold.x + localX * fold.radiusX
      y = fold.y + localY * fold.radiusY + fold.lift * bend * bend
      alpha *= 1 + (0.08 - 0.1 * dy) * weight
    }

    if (cursor) {
      const dx = x - cursor.x
      const dy = y - cursor.y
      const distance = (dx * dx + dy * dy) / reachSquared
      if (distance < 1) {
        // Open a soft lens under the pointer. The radial distance stays ordered even at full stretch.
        const stretch = 2.5 * cursor.strength * (1 - Math.sqrt(distance)) ** 3
        x += dx * stretch
        y += dy * stretch
      }
    }

    const edge = Math.min(1, y / fadeHeight, (height - y) / fadeHeight)
    if (edge <= 0) continue
    ctx.globalAlpha = Math.min(0.91, alpha) * edge * edge * (3 - 2 * edge)
    ctx.beginPath()
    ctx.arc(x, y, dot.radius, 0, turn)
    ctx.fill()
  }
}
