import type { ClientSurface, RenderElement } from 'claude-code'

import { COLORS, PH, PW } from './art'
import type { Ground } from './ground'
import { NAME_HEIGHT } from './show'

export type Run = { x: number; y: number; w: number; h: number; ink: string }

const runsOf = new Map<string, Run[]>()

/** Same-letter neighbours, across and then down, become one box, worked out once. */
export function toRuns(name: string, art: readonly string[]): Run[] {
  const known = runsOf.get(name)
  if (known) return known
  const runs: Run[] = []
  art.forEach((line, y) => {
    for (let x = 0; x < line.length; ) {
      const ink = line[x] ?? '.'
      let end = x + 1
      while (end < line.length && line[end] === ink) end++
      const width = end - x
      const above = runs.find(r => r.x === x && r.w === width && r.ink === ink && r.y + r.h === y)
      if (above) above.h += 1
      else if (ink !== '.') runs.push({ x, y, w: width, h: 1, ink })
      x = end
    }
  })
  runsOf.set(name, runs)

  return runs
}

type Elements = Pick<ClientSurface['elements'], 'Box' | 'Text'>
type Style = {
  inks?: Record<string, string | undefined>
  /** The art's width, to turn it round. */
  mirror?: number
  /** Also below the box's edge, for what is still in the air beside it. */
  isFree?: boolean
  scale?: number
}

/** The app takes at most 100,000 characters a drawing, so numbers are kept short. */
const short = (v: number) => Math.round(v * 100) / 100

/** Draws in the box's own frame: columns from its left end, rows up from its top edge. */
export function makePen({ Box, Text }: Elements, ground: Ground) {
  const boxes: RenderElement[] = []
  const put = (x: number, y: number, width: number, height: number, color: string) => {
    if (width <= 0 || height <= 0) return
    boxes.push(
      <Box
        position="absolute"
        left={short(ground.x + x)}
        top={short(ground.y + y)}
        width={short(width)}
        height={short(height)}
        backgroundColor={color}
      />,
    )
  }
  /** As `put`, but what is below the box's edge is under the snow, so not drawn. */
  const stand = (x: number, y: number, width: number, height: number, color: string) =>
    put(x, y, width, Math.min(height, -y), color)

  const draw = (
    runs: readonly Run[],
    x: number,
    y: number,
    { inks = {}, mirror = 0, isFree = false, scale = 1 }: Style = {},
  ) => {
    for (const r of runs) {
      const color = inks[r.ink] ?? COLORS[r.ink]
      if (!color) continue
      const left = mirror ? mirror - r.x - r.w : r.x
      const place = isFree ? put : stand
      const [w, h] = [PW * scale, PH * scale]
      place(x + left * w, y + r.y * h, r.w * w + 0.03, r.h * h + 0.02, color)
    }
  }

  /** A name on a dark plate, its middle over `x` and its top at `y`. */
  const label = (words: string, x: number, y: number) => {
    boxes.push(
      <Box
        position="absolute"
        left={short(ground.x + x - 4)}
        top={short(ground.y + y)}
        width={8}
        height={NAME_HEIGHT}
        justifyContent="center"
      >
        <Box backgroundColor="#20252e" paddingX={0.35} height={NAME_HEIGHT} alignItems="center">
          <Text size="caption" color="#ffffff" wrap="clip">
            {words}
          </Text>
        </Box>
      </Box>,
    )
  }

  return { boxes, put, stand, draw, label }
}
