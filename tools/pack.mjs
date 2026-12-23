// Remakes hooks/packed.ts from the art. Run from the mod's folder:
//   npx esbuild tools/art.ts --bundle --format=esm --outfile=/tmp/art.mjs
//   node tools/pack.mjs /tmp/art.mjs
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const { ART } = await import(pathToFileURL(path.resolve(process.argv[2])))

/** Covers each ink in turn with the boxes that take most of it, free to run under later inks. */
function cover(art, order) {
  const height = art.length
  const width = art[0].length
  const boxes = []
  order.forEach((ink, i) => {
    const later = new Set(order.slice(i))
    const must = art.map(r => [...r].map(p => (p === ink ? 1 : 0)))
    const may = art.map(r => [...r].map(p => later.has(p)))
    for (;;) {
      const sum = Array.from({ length: height + 1 }, () => new Int32Array(width + 1))
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          sum[y + 1][x + 1] = must[y][x] + sum[y][x + 1] + sum[y + 1][x] - sum[y][x]
        }
      }
      if (sum[height][width] === 0) break
      let best = [0]
      const up = new Int32Array(width)
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) up[x] = may[y][x] ? up[x] + 1 : 0
        for (let x = 0; x < width; x++) {
          let tall = Infinity
          for (let e = x; e < width; e++) {
            tall = Math.min(tall, up[e])
            if (tall === 0) break
            const t = y - tall + 1
            const n = sum[y + 1][e + 1] - sum[t][e + 1] - sum[y + 1][x] + sum[t][x]
            if (n > best[0]) best = [n, x, t, e - x + 1, tall]
          }
        }
      }
      const [, x, y, w, h] = best
      for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) must[b][a] = 0
      boxes.push([x, y, w, h, ink])
    }
  })
  return boxes
}

function pack(art) {
  const count = {}
  for (const row of art) for (const p of row) if (p !== '.') count[p] = (count[p] ?? 0) + 1
  let order = Object.keys(count).sort((a, b) => count[b] - count[a])
  let best = cover(art, order)
  for (let isBetter = true; isBetter; ) {
    isBetter = false
    for (let i = 0; i < order.length; i++) {
      for (let j = i + 1; j < order.length; j++) {
        const other = [...order]
        ;[other[i], other[j]] = [other[j], other[i]]
        const boxes = cover(art, other)
        if (boxes.length < best.length) [best, order, isBetter] = [boxes, other, true]
      }
    }
  }
  return best
}

const lines = Object.entries(ART).map(([name, art]) => {
  const boxes = pack(art)
  console.log(name, boxes.length)
  return `  ${JSON.stringify(name)}: '${boxes.map(b => b.join(' ')).join(',')}',`
})
fs.writeFileSync(
  'hooks/packed.ts',
  `// Every large drawing as few boxes ("x y width height ink"), painted in order: a
// box may run under a later one. Made by tools/pack.mjs; a test holds it to the art.

export const PACKED: Record<string, string> = {\n${lines.join('\n')}\n}\n`,
)
