import type { Beneath } from 'claude-code'

import { GUTTER, SKIRT } from './layout'

export type Ground = { x: number; y: number; columns: number }

/** Finds the message box (or the card on top of it) under the drawing. */
export function findGround(beneath: readonly Beneath[]): Ground | null {
  // A shape that starts at the very top is out of reach, not the box.
  const wide = beneath.filter(b => b.kind === 'interface' && b.y > 0.5 && b.columns >= 20)
  if (wide.length === 0) return null
  const widest = Math.max(...wide.map(b => b.columns))
  const top = wide
    .filter(b => b.columns >= widest * 0.6)
    .reduce((a, b) => (b.y < a.y ? b : a))

  return { x: top.x, y: top.y, columns: top.columns }
}

/** Where the box should be, for an app that does not report it. */
export function guessGround(columns: number, rows: number, boxColumns: number): Ground {
  const width = Math.min(boxColumns, columns - GUTTER)

  return { x: columns - GUTTER - width, y: rows - SKIRT, columns: width }
}

/** Free rows above the box before the nearest text, per column. */
export function measureRoom(ground: Ground, beneath: readonly Beneath[]): number[] {
  const room = new Array<number>(Math.floor(ground.columns)).fill(Infinity)
  for (const b of beneath) {
    const bottom = b.y + b.rows
    if (b.kind !== 'conversation' || bottom > ground.y + 0.5) continue
    const from = Math.max(0, Math.floor(b.x - ground.x))
    const to = Math.min(room.length, Math.ceil(b.x - ground.x + b.columns))
    for (let c = from; c < to; c++) {
      room[c] = Math.min(room[c] ?? Infinity, Math.max(0, ground.y - bottom))
    }
  }

  return room
}
