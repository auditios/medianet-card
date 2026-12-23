import type { JsonValue } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { ART, packed } from '../hooks/drawings'
import { LOGO } from '../hooks/logo'
import { CUE, gearHeight, layOut, squareAt, TILES, truckAt } from '../hooks/show'
import { isAsleep, mass, newWorld, readClock, sense, step, toSave } from '../hooks/sim'
import type { Props } from '../hooks/sim'
import { TRUCK } from '../hooks/truck'

const BOX = { x: 20, y: 7.2, columns: 80 }
const QUIET: Props = {
  isWorking: false,
  boxColumns: 80,
  calls: [0, 0, 0, 0],
  errors: 0,
  faulty: 0,
  helpers: 0,
  outcome: null,
  startedAt: 0,
}

function play(
  seconds: number,
  propsAt: (t: number) => Partial<Props>,
  text: { x: number; y: number; columns: number; rows: number; kind: 'conversation' }[] = [],
) {
  const w = newWorld(QUIET)
  let steepest = 0
  for (let i = 0; i < seconds * 20; i++) {
    const t = i / 20
    readClock(w, t * 1000)
    sense(w, { ...QUIET, ...propsAt(t) }, BOX, text)
    step(w, 11, false)
    for (let c = 1; c < w.depth.length; c++) {
      if (t > 1) steepest = Math.max(steepest, Math.abs((w.depth[c] ?? 0) - (w.depth[c - 1] ?? 0)))
    }
  }
  return { w, steepest }
}

test('no snow is made or lost, and none stands in cliffs', () => {
  const { w, steepest } = play(120, t => ({
    isWorking: t > 17 && t < 70,
    helpers: t > 20 && t < 60 ? 4 : 0,
    calls: [Math.floor(t / 4), Math.floor(t / 5), Math.floor(t / 3), Math.floor(t / 2)],
    errors: t > 40 ? 1 : 0,
  }))
  expect(Math.abs(mass(w)) < 1e-6).toBe(true)
  expect(w.depth.every(d => d >= 0)).toBe(true)
  expect(steepest < 0.75).toBe(true)
})

test('left alone, the crew go in, snow banks up and all comes to rest', () => {
  const { w } = play(260, () => ({ outcome: 'answer' }))
  expect(w.mates.every(m => m.inside === 1)).toBe(true)
  expect(Math.max(...w.depth) > 1).toBe(true)
  expect(isAsleep(w)).toBe(true)

  // And work brings them out again.
  for (let i = 0; i < 200; i++) {
    readClock(w, 261_000 + i * 50)
    sense(w, { ...QUIET, isWorking: true }, BOX, [])
    step(w, 11, false)
  }
  expect(w.mates.every(m => m.inside === 0)).toBe(true)
  expect(w.cap).toBe(0)
})

test('after the arrival, snow, truck, gear and boss keep below the text', () => {
  const low = { x: 20, y: 5, columns: 80, rows: 1, kind: 'conversation' } as const
  const { w } = play(180, () => ({ outcome: 'answer' }), [low])
  const room = BOX.y - low.y - low.rows
  expect(Math.max(...w.depth) <= room + 0.01).toBe(true)
  const tall = (TRUCK.length / 2) * 0.145
  expect(tall - w.truckSink <= room + 0.01).toBe(true)
  expect(w.gearSink.every((s, i) => gearHeight(i) - s <= room + 0.01)).toBe(true)
})

test('what was saved comes back; what is broken is left', () => {
  const { w } = play(120, () => ({ outcome: 'answer' }))
  const back = newWorld(QUIET)
  const saved = JSON.parse(JSON.stringify(toSave(w)))
  sense(back, { ...QUIET, saved }, BOX, [])
  expect(Math.abs((back.depth[70] ?? 0) - (w.depth[70] ?? 9)) < 0.01).toBe(true)
  const broken: JsonValue[] = [null, 'x', { depth: ['a'] }, { depth: [1e9], cap: 0, idleFor: 0 }]
  for (const bad of broken) {
    const fresh = newWorld(QUIET)
    sense(fresh, { ...QUIET, saved: bad }, BOX, [])
    expect(Math.max(...fresh.depth) < 1).toBe(true)
  }
})

test('every width gets a layout with nothing on top of anything, or none', () => {
  for (let n = 20; n < 220; n++) {
    const at = layOut(n)
    if (!at) {
      expect(n < 50).toBe(true)
      continue
    }
    const edges = [
      at.tree ?? 0,
      ...(at.tree === null ? [] : [at.tree + 3.52]),
      at.sign,
      at.sign + at.signWidth,
      ...at.gear.flatMap(x => [x, x + 3.84]),
      at.truck,
      at.truck + 16.64,
      n,
    ]
    edges.forEach((e, i) => expect(e >= (edges[i - 1] ?? 0) - 0.01).toBe(true))
  }
})

test('the truck lands, never backs up, and stops on its mark', () => {
  const at = layOut(80)
  if (!at) throw new Error('no layout')
  let last = -Infinity
  for (let t = 0; t < CUE.end; t += 0.05) {
    const pose = truckAt(t, at, 20)
    expect(pose.x >= last).toBe(true)
    last = pose.x
  }
  expect(Math.abs(last - at.truck) < 0.01).toBe(true)
})

test('the packed boxes paint exactly the art they stand for', () => {
  for (const [name, art] of Object.entries(ART)) {
    const rows = art.map(r => [...r].map(() => '.'))
    for (const r of packed(name)) {
      for (let y = r.y; y < r.y + r.h; y++) rows[y]?.fill(r.ink, r.x, r.x + r.w)
    }
    expect(rows.map(r => r.join('')).join('\n')).toBe(art.join('\n'))
  }
})

test('logo, tiles and truck are whole', () => {
  expect(new Set(LOGO.map(r => r.length)).size).toBe(1)
  expect(new Set(TRUCK.map(r => r.length)).size).toBe(1)
  expect(TILES.length).toBe(4)
  // The four squares are of a size, so each pixel went to the right one.
  const sizes = [0, 1, 2, 3].map(i =>
    LOGO.reduce((sum, row, y) => sum + [...row].filter((_, x) => squareAt(x, y) === i).length, 0),
  )
  expect(Math.max(...sizes) / Math.min(...sizes) < 1.35).toBe(true)
})
