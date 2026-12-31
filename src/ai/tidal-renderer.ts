// The film's travelling height field, rasterized back to front. A bounded
// backing store keeps the cost independent of zoom and device pixel ratio.
// The view is always centered on the original 3:4 artwork. Render only a
// central band in landscape, leaving a little overscan for object-fit: cover.
// Fixed tiers keep resizing and animated entrances below 500k samples.
type Frame = { width: number; height: number }
export const portrait = { width: 432, height: 576 }
const square = { width: 648, height: 648 }
const wide = { width: 864, height: 540 }
const panorama = { width: 960, height: 480 }

export function coverFrame(width: number, height: number): Frame {
  if (width < square.width || height <= 0 || width < height) return portrait
  if (width >= panorama.width && width >= 2 * height) return panorama
  if (width >= wide.width && width >= 1.6 * height) return wide
  return square
}
export type TidalMaterial = "ink" | "light" | "film"

const { abs, sin, cos, exp, min, max } = Math
const clamp = (value: number) => min(1, max(0, value))
const bell = (x: number) => exp(-x * x)

function noise(i: number) {
  let x = Math.imul(i + 14242, 0x9e3779b9)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function smooth(x: number) {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}

function sky({ width, height }: Frame, fullHeight: number, top: number) {
  const background = new Float32Array(width * height * 3)
  const grain = new Float32Array(width * height)
  for (let y = 0; y < height; y++) {
    const v = (top + y) / fullHeight
    const blue = 0.5 * bell((v - 0.55) / 0.25)
    const glow = 0.16 * bell((v - 0.46) / 0.17)
    const haze = 0.23 * bell((v - 0.47) / 0.2)
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const cyan = glow * bell((x / width - 0.9) / 0.42)
      const violet = haze * bell((x / width - 0.16) / 0.46)
      background[i * 3] = 4 + 10 * blue + 35 * cyan + 139 * violet
      background[i * 3 + 1] = 9 + 63 * blue + 183 * cyan + 98 * violet
      background[i * 3 + 2] = 34 + 246 * blue + 255 * cyan + 254 * violet
      grain[i] = (noise(i) - 0.5) * 5
    }
  }
  return { background, grain }
}

// The same surface carries both silk strands and spray.
function displacement(u: number, z: number, t: number, frequency: number) {
  const a = u * frequency + 13 * z - 0.54 * t + 2.35 + 0.2 * sin(u * 4 + z * 7 + t * 0.4)
  return (
    0.79 * sin(a) +
    0.24 * sin(8 * u - 11 * z + t * 0.67 + 1.8) +
    0.16 * cos(7 * z + 8 * u + t * 0.87) +
    0.092 * sin(a * 2 + 2.2)
  )
}

function surface(
  pixels: Float32Array,
  previous: Float32Array,
  t: number,
  amplitude: number,
  { width, height }: Frame,
  fullHeight: number,
  top: number,
) {
  const count = 280
  const scale = width / portrait.width
  const stride = Math.round(6 * scale)
  previous.fill(0)
  for (let i = 0; i <= count; i++) {
    const z = i / count
    const q = noise(Math.round(700 * z))
    const bands = 0.5 + 0.5 * cos(z * 150 + 2 * sin(z * 27))
    const group = 0.2 + 0.8 * (0.5 + 0.5 * sin(z * 36 + 1.6 * cos(17 * z) + 0.8 * t)) ** 2
    const frequency = 3.4 + 1.5 * cos(5 * z + t * 0.26)
    const wave = amplitude * (0.75 + 0.24 * sin(15 * z + t * 0.43))
    const depth = 0.48 + 0.69 * z + 0.046 * sin(z * 17 + t * 0.84)
    const h = bell((z - 0.43) / 0.58)
    const level = 0.14 + 0.86 * group
    const light = (0.08 + 0.37 * bands + 0.55 * q ** 3) * level * (0.38 + 0.62 * h)
    const shine = 0.5 * cos(z * 16 + t * 0.78)
    const sparkle = q ** 10
    const white = 250 * q ** 14
    // Sample the smooth geometry sparsely, keeping the lighting per pixel.
    let offset = displacement(-0.5, z, t, frequency)
    let delta = 0
    for (let x = 0; x < width; x++, offset += delta) {
      if (x % stride === 0) {
        delta = (displacement((x + stride) / width - 0.5, z, t, frequency) - offset) / stride
      }
      const y = (depth + offset * wave) * fullHeight - top
      const old = previous[x]
      previous[x] = y
      if ((y > height + 3 && old >= height) || y < -3) continue
      const slope = delta * wave * fullHeight
      const fresnel = 1 / (1 + ((y - old) / scale) ** 2 * 0.29)
      const spec = bell((slope - shine) / 0.23)
      const crest = clamp(0.06 - offset)
      const rim = crest * crest * crest
      const glint = light * (0.2 + 0.94 * fresnel + spec + 0.82 * rim + sparkle * (0.4 + 2 * spec))
      const blue = h * (0.11 + 0.4 * level + 0.2 * rim)
      const cyan = (0.24 * rim + 0.11 * spec + 0.1 * fresnel) * h
      const violet = h * 0.24 * bands * (1 - spec)
      const r = 3 + 10 * blue + 35 * cyan + 139 * violet
      const g = 10 + 63 * blue + 183 * cyan + 98 * violet
      const b = 44 + 246 * blue + 255 * cyan + 254 * violet
      if (i && y > old) {
        for (let j = max(0, Math.floor(old)); j <= min(height - 1, Math.floor(y)); j++) {
          const k = (j * width + x) * 3
          pixels[k] = pixels[k] * 0.21 + r * 0.79
          pixels[k + 1] = pixels[k + 1] * 0.21 + g * 0.79
          pixels[k + 2] = pixels[k + 2] * 0.21 + b * 0.79
        }
      }
      const ice = 0.52 * spec + 0.57 * fresnel + 0.42 * rim
      const radius = 1.14 + 0.25 * abs(slope)
      for (let j = max(0, Math.ceil(y - radius)); j <= min(height - 1, y + radius); j++) {
        const k = (j * width + x) * 3
        const alpha = min(1, radius - abs(j - y))
        const emission = glint * alpha * 1.41
        pixels[k] += (r - pixels[k]) * alpha * 0.24 + (20.3 + 187 * ice + white) * emission
        pixels[k + 1] += (g - pixels[k + 1]) * alpha * 0.24 + (106.14 + 245 * ice + white) * emission
        pixels[k + 2] += (b - pixels[k + 2]) * alpha * 0.24 + (147.9 + 255 * ice + white) * emission
      }
    }
  }
}

function spray(
  pixels: Float32Array,
  t: number,
  amplitude: number,
  { width, height }: Frame,
  fullHeight: number,
  top: number,
) {
  for (let i = 0; i < 1600; i++) {
    const z = noise(i + 331) * 0.19
    const q = noise(i + 7829)
    const u = ((noise(i + 3303) + t * 0.016 + 2) % 1) - 0.5
    const wave = amplitude * (0.75 + 0.24 * sin(15 * z + t * 0.43))
    const depth = 0.48 + 0.69 * z + 0.046 * sin(z * 17 + t * 0.84)
    const v =
      depth +
      wave * displacement(u, z, t, 3.4 + 1.5 * cos(5 * z + t * 0.26)) -
      0.2 * q * q * (0.7 + 0.25 * sin(t + i))
    const px = (u + 0.5) * width
    const py = v * fullHeight - top
    const radius = (0.25 + 0.75 * noise(i + 6141) ** 9) * Math.sqrt(width / portrait.width)
    const power = (1 + sin(2 * t + i)) * 0.55 * (1.1 - q) * smooth((v - 0.23) / 0.2)
    for (let y = max(0, Math.ceil(py - 2)); y <= min(height - 1, py + 2); y++) {
      for (let x = max(0, Math.ceil(px - 2)); x <= min(width - 1, px + 2); x++) {
        const distance = ((x - px) ** 2 + (y - py) ** 2) / (radius * radius)
        const glint = power * (exp(-distance) + 0.09 * exp(-0.15 * distance))
        const k = (y * width + x) * 3
        pixels[k] += 187 * glint
        pixels[k + 1] += 245 * glint
        pixels[k + 2] += 255 * glint
      }
    }
  }
}

const highlight = (x: number) => (x > 190 ? 255 - 65 * exp((190 - x) / 65) : x)

export function createField(context: CanvasRenderingContext2D, frame: Frame = portrait) {
  const { width, height } = frame
  const fullHeight = (width * 4) / 3
  const top = (fullHeight - height) / 2
  const { background, grain } = sky(frame, fullHeight, top)
  const pixels = new Float32Array(background.length)
  const previous = new Float32Array(width)
  const image = context.createImageData(width, height)
  const rgba = image.data
  return (time: number, level: number, material: TidalMaterial) => {
    const amplitude = 0.105 + 0.196 * clamp(level / 100)
    pixels.set(background)
    surface(pixels, previous, time, amplitude, frame, fullHeight, top)
    spray(pixels, time, amplitude, frame, fullHeight, top)
    for (let y = 0; y < height; y++) {
      const shade = material === "ink" ? 1 : 0.5 + 0.5 * smooth((1 - (y + top) / fullHeight) / 0.28)
      for (let x = 0; x < width; x++) {
        const i = y * width + x
        let r = pixels[3 * i],
          g = pixels[3 * i + 1],
          b = pixels[3 * i + 2]
        let dust = grain[i]
        if (material === "ink") {
          const m = (1 - clamp((g * 0.65 + b * 0.35) / 238)) ** 2
          r = 7 + 251 * m
          g = 7 + 247 * m
          b = 7 + 235 * m
          dust *= 4
        } else if (material === "film") {
          const m = clamp((g * 0.8 + b * 0.2) / 255)
          const root = Math.sqrt(m)
          r = 67 + 245 * root + 165 * m * m
          g = 20 + 83 * root + 151 * m * m
          b = 48 + 25 * root + 94 * m * m
          dust *= 7
        }
        rgba[4 * i] = highlight(r * shade) + dust
        rgba[4 * i + 1] = highlight(g * shade) + dust
        rgba[4 * i + 2] = highlight(b * shade) + dust
        rgba[4 * i + 3] = 255
      }
    }
    context.putImageData(image, 0, 0)
  }
}
