import { CREW, nameArt, ribbonArt, SLEEPING, WHEEL } from './art'
import type { Run } from './draw'
import { LOGO } from './logo'
import { PACKED } from './packed'
import { squareAt } from './show'
import { TEAM } from './team'
import { TRUCK } from './truck'

/** The logo without its red squares, and each square alone. */
const LETTERS = LOGO.map((row, y) =>
  [...row].map((p, x) => (squareAt(x, y) < 0 ? p : '.')).join(''),
)
const square = (i: number) =>
  LOGO.map((row, y) =>
    [...row.slice(0, 24)].map((p, x) => (squareAt(x, y) === i ? p : '.')).join(''),
  )

/** The large drawings, by the name their packed boxes go by. */
export const ART: Record<string, readonly string[]> = {
  truck: TRUCK,
  wheel0: WHEEL[0] ?? [],
  wheel1: WHEEL[1] ?? [],
  letters: LETTERS,
  mark: LETTERS.map(row => row.slice(0, 24)),
  square0: square(0),
  square1: square(1),
  square2: square(2),
  square3: square(3),
  ribbon: ribbonArt('MERRY CHRISTMAS'),
  stow: nameArt('STOW'),
  rochester: nameArt('ROCHESTER'),
  ...CREW,
  sleeping: SLEEPING,
  ...Object.fromEntries(
    TEAM.flatMap(p => (p.prop ?? []).map((art, i) => [`${p.name}${i}`, art] as const)),
  ),
}

const known = new Map<string, readonly Run[]>()

export function packed(name: string): readonly Run[] {
  const before = known.get(name)
  if (before) return before
  const runs = (PACKED[name] ?? '').split(',').flatMap(box => {
    const [x, y, w, h, ink] = box.split(' ')
    return ink === undefined ? [] : [{ x: Number(x), y: Number(y), w: Number(w), h: Number(h), ink }]
  })
  known.set(name, runs)

  return runs
}
