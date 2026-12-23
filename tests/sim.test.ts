import type { JsonValue } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { ART, packed } from '../hooks/drawings'
import { LOGO } from '../hooks/logo'
import { crewAt, CUE, HOUSE_HEIGHT, layOut, squareAt, stationOf, TILES, truckAt } from '../hooks/show'
import { isAsleep, mass, newWorld, readClock, sense, step, toSave } from '../hooks/sim'
import type { Props } from '../hooks/sim'
import { sleepsInTruck, TEAM, TOSSERS, whoRuns, ZAC } from '../hooks/team'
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
    isWorking: t > 27 && t < 75,
    helpers: t > 30 && t < 65 ? 4 : 0,
    calls: [Math.floor(t / 4), Math.floor(t / 5), Math.floor(t / 3), Math.floor(t / 2)],
    errors: t > 40 ? 1 : 0,
  }))
  expect(Math.abs(mass(w)) < 1e-6).toBe(true)
  expect(w.depth.every(d => d >= 0)).toBe(true)
  expect(steepest < 0.75).toBe(true)
})

test('left alone, the crew go in, snow banks up and all comes to rest', () => {
  const { w } = play(275, () => ({ outcome: 'answer' }))
  // Those with an office stay in it; the rest sit in the truck.
  expect(w.mates.every((m, i) => (m.inside === 1) === sleepsInTruck(i))).toBe(true)
  expect(Math.max(...w.depth) > 1).toBe(true)
  expect(isAsleep(w)).toBe(true)

  // And work brings them out again.
  for (let i = 0; i < 200; i++) {
    readClock(w, 276_000 + i * 50)
    sense(w, { ...QUIET, isWorking: true }, BOX, [])
    step(w, 11, false)
  }
  expect(w.mates.every(m => m.inside === 0)).toBe(true)
  expect(w.cap).toBe(0)
})

test('after the arrival, snow, truck, offices and boss keep below the text', () => {
  const low = { x: 20, y: 5, columns: 80, rows: 1, kind: 'conversation' } as const
  const { w } = play(180, () => ({ outcome: 'answer' }), [low])
  const room = BOX.y - low.y - low.rows
  expect(Math.max(...w.depth) <= room + 0.01).toBe(true)
  const tall = (TRUCK.length / 2) * 0.145
  expect(tall - w.truckSink <= room + 0.01).toBe(true)
  for (const sink of [w.stowSink, w.rochesterSink]) {
    expect(HOUSE_HEIGHT - sink <= room + 0.01).toBe(true)
  }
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
      expect(n < 60).toBe(true)
      continue
    }
    const edges = [
      at.stow,
      at.stow + at.houseWidth,
      ...(at.tree === null ? [] : [at.tree, at.tree + 3.52]),
      at.field,
      at.field + 5 * at.spot,
      at.lift,
      at.lift + 4.4,
      at.truck,
      at.truck + 16.64,
      at.rochester,
      at.rochester + at.houseWidth,
      n,
    ]
    edges.forEach((e, i) => expect(e >= (edges[i - 1] ?? 0) - 0.01).toBe(true))
  }
})

test('names at their posts never run into each other', () => {
  for (let n = 60; n < 200; n++) {
    const at = layOut(n)
    if (!at) throw new Error('no layout')
    const plates = TEAM.flatMap((p, i) => {
      if (i === ZAC || p.post.at === 'lift') return []
      const { x, y } = stationOf(at, i)
      const isUp = at.isStaggered && p.post.at === 'field' && p.post.spot % 2 === 1
      return [{ row: `${y}${isUp}`, from: x - p.name.length * 0.36, to: x + p.name.length * 0.36 }]
    })
    for (const a of plates) {
      for (const b of plates) {
        if (a !== b && a.row === b.row && a.from <= b.from) expect(a.to <= b.from + 0.35).toBe(true)
      }
    }
  }
})

test('everyone is out of the truck and at their post before the lights go on', () => {
  for (const n of [60, 80, 118, 200]) {
    const at = layOut(n)
    if (!at) throw new Error('no layout')
    TEAM.forEach((_, i) => {
      if (i !== ZAC) expect(crewAt(CUE.toss, at, i)?.isHome).toBe(true)
    })
    // One at a time: nobody hops out on another's heels.
    expect(CUE.hopEvery >= 0.5).toBe(true)
    // The four who throw are in place before their turn.
    TOSSERS.forEach((i, order) => {
      expect(crewAt(CUE.toss + order * CUE.tossEvery - 0.05, at, i)?.isHome).toBe(true)
    })
  }
  for (const trade of ['audio', 'video', 'lighting', 'control'] as const) {
    expect(whoRuns(trade) >= 0).toBe(true)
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
