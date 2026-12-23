import { GEAR, PH, PW } from './art'
import { LOGO } from './logo'
import { TRUCK } from './truck'
import type { Trade } from '../types'

export const TRADES: readonly Trade[] = ['audio', 'video', 'lighting', 'control']

const MARK = 24
const PAD = 4
export const POSTS = 5
export const TRUCK_WIDTH = 52 * PW
export const TRUCK_HEIGHT = (TRUCK.length / 2) * PH
export const CREW_WIDTH = 8 * PW
const GEAR_WIDTH = 12 * PW
const TREE_WIDTH = 11 * PW

export type Layout = {
  sign: number
  /** Pixels of the logo that fit: all of it, or the round mark alone. */
  logoWidth: number
  signWidth: number
  signHeight: number
  gear: number[]
  truck: number
  tree: number | null
}

/** Sign on the left, truck on the right, gear between, slack shared out evenly. */
export function layOut(columns: number): Layout | null {
  const wide = (LOGO[0]?.length ?? 0) + 2 * PAD + 2
  const small = MARK + 2 * PAD + 2
  const rest = TRUCK_WIDTH + 4 * GEAR_WIDTH + 3
  const signPixels = columns >= wide * PW + rest ? wide : small
  const signWidth = signPixels * PW
  const hasTree = columns >= signWidth + rest + TREE_WIDTH + 1
  // The ribbon's pole keeps a place of its own at the far end.
  const spare = columns - 0.8 - signWidth - rest + 3 - (hasTree ? TREE_WIDTH : 0)
  if (spare < 1) return null

  const gap = spare / (hasTree ? 5 : 4)
  let x = gap / 2
  const tree = hasTree ? x : null
  if (hasTree) x += TREE_WIDTH + gap
  const sign = x
  x += signWidth + gap
  const step = GEAR_WIDTH + gap / 4
  const gear = [0, 1, 2, 3].map(i => x + i * step)
  const truck = columns - 0.8 - TRUCK_WIDTH - gap / 2

  return {
    sign,
    logoWidth: signPixels - 2 * PAD - 2,
    signWidth,
    signHeight: (MARK + 2 * PAD + 2 + POSTS) * PH,
    gear,
    truck,
    tree,
  }
}

/** Middles of the logo's four red squares, in its pixels, from the SVG's paths. */
const SQUARES = [
  [7.4, 10.7],
  [12.2, 7.5],
  [10.8, 16.4],
  [16.6, 13.1],
] as const

/** Which red square a pixel of the logo belongs to, or -1. */
export function squareAt(x: number, y: number): number {
  const p = LOGO[y]?.[x] ?? '.'
  if (x >= MARK || !'Ryx'.includes(p)) return -1
  let best = 0
  let least = Infinity
  SQUARES.forEach(([sx, sy], i) => {
    const d = Math.hypot(x + 0.5 - sx, y + 0.5 - sy)
    if (d < least) [least, best] = [d, i]
  })

  return best
}

/** One red square on its own, and where its corner sits in the logo. */
export const TILES = [0, 1, 2, 3].map(i => {
  const spots: [number, number][] = []
  LOGO.forEach((row, y) => {
    for (let x = 0; x < Math.min(MARK, row.length); x++) if (squareAt(x, y) === i) spots.push([x, y])
  })
  const x = Math.min(...spots.map(s => s[0]))
  const y = Math.min(...spots.map(s => s[1]))
  const right = Math.max(...spots.map(s => s[0]))
  const bottom = Math.max(...spots.map(s => s[1]))
  const art: string[] = []
  for (let r = y; r <= bottom; r++) {
    let line = ''
    for (let c = x; c <= right; c++) line += squareAt(c, r) === i ? (LOGO[r]?.[c] ?? '.') : '.'
    art.push(line)
  }

  // Without its blended edge, which belongs to the white of the sign.
  const solid = art.map(line => line.replace(/x/g, '.').replace(/y/g, 'R'))

  return { x, y, art: solid }
})

/** The arrival, in seconds from its start. */
export const CUE = {
  land: 1,
  park: 3.4,
  hop: 3.7,
  hopEvery: 0.35,
  boss: 5.4,
  signUp: 5.6,
  signFor: 1,
  toss: 8,
  tossEvery: 0.8,
  flight: 0.6,
  gear: 11.2,
  gearEvery: 0.3,
  lights: 12.9,
  end: 16,
} as const

const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v))
const easeOut = (u: number) => 1 - (1 - clamp(u)) ** 2
/** Overshoots a little, then settles. */
const spring = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 2 * Math.cos(u * 7))

export type TruckPose = { x: number; y: number; speed: number }

/** It jumps up from the left edge of the pane, lands on the box and brakes. */
export function truckAt(t: number, at: Layout, runUp: number): TruckPose {
  const from = -TRUCK_WIDTH - runUp
  const span = at.truck - from
  const x = from + span * easeOut(t / CUE.park)
  const speed = t < CUE.park ? ((2 * span) / CUE.park) * (1 - clamp(t / CUE.park)) : 0
  const u = clamp(t / CUE.land)
  if (u < 1) return { x, y: 2.5 * (1 - u) - 14 * u * (1 - u), speed }
  const since = t - CUE.land
  // The springs give twice: on landing, and on the brakes.
  const dip = 0.35 * Math.exp(-since * 5) * Math.abs(Math.sin(since * 9))

  return { x, y: dip, speed }
}

export const signRise = (t: number) => spring((t - CUE.signUp) / CUE.signFor)
export const tossAt = (i: number) => CUE.toss + i * CUE.tossEvery
export const hasTile = (t: number, i: number) => t >= tossAt(i) + CUE.flight
export const gearRise = (t: number, i: number) => spring((t - CUE.gear - i * CUE.gearEvery) / 0.6)

/** Top left corner of the logo on the sign. */
export const logoCorner = (at: Layout) => ({
  x: at.sign + (PAD + 1) * PW,
  y: -at.signHeight + (PAD + 1) * PH,
})

/** Where each of the crew stands when they run their gear. */
export const homeOf = (at: Layout, i: number) => (at.gear[i] ?? 0) + 2 * PW
/** Where each stands to throw a tile. */
const tossSpot = (at: Layout, i: number) => at.sign + (i - 0.6) * 2.9

export type CrewPose = {
  x: number
  y: number
  dir: 1 | -1
  isRunning: boolean
  hasTile: boolean
  isCheering: boolean
}

/** One of the four crew in the arrival; null while still in the truck. */
export function crewAt(t: number, at: Layout, i: number): CrewPose | null {
  const start = CUE.hop + i * CUE.hopEvery
  if (t < start) return null
  const bed = at.truck + (2 + i * 3) * PW
  const ground = at.truck - 3 - i * 0.6
  const pose = { y: 0, dir: -1, isRunning: false, hasTile: true, isCheering: false } as const
  const leap = 0.55
  if (t < start + leap) {
    const u = (t - start) / leap
    return { ...pose, x: bed + (ground - bed) * u, y: -1.6 * (1 - u) - 5 * u * (1 - u) }
  }
  const toss = tossAt(i)
  const spot = tossSpot(at, i)
  const arrive = toss - 0.35
  if (t < arrive) {
    const u = (t - start - leap) / (arrive - start - leap)
    return { ...pose, x: ground + (spot - ground) * u, isRunning: true }
  }
  if (t < toss) return { ...pose, x: spot, isCheering: true }
  const leave = toss + 0.5
  const home = homeOf(at, i)
  if (t < leave) return { ...pose, x: spot, dir: 1, hasTile: false, isCheering: true }
  const back = leave + 2.2
  if (t < back) {
    const u = (t - leave) / 2.2
    return { ...pose, x: spot + (home - spot) * u, dir: 1, isRunning: true, hasTile: false }
  }

  return { ...pose, x: home, hasTile: false, isCheering: t > CUE.lights }
}

/** A tile in the air, from the thrower's head to its place in the logo. */
export function flyingTile(t: number, at: Layout, i: number) {
  const u = (t - tossAt(i)) / CUE.flight
  const tile = TILES[i]
  if (u < 0 || u >= 1 || !tile) return null
  const corner = logoCorner(at)
  const from = { x: tossSpot(at, i), y: -2 }
  const to = { x: corner.x + tile.x * PW, y: corner.y + tile.y * PH }

  return {
    x: from.x + (to.x - from.x) * u,
    y: from.y + (to.y - from.y) * u - 3 * u * (1 - u),
  }
}

export const gearHeight = (i: number) => {
  const trade = TRADES[i]
  return trade ? GEAR[trade].length * PH : 0
}

/** How far to sink a thing of this height so that it covers no text above it. */
export function sinkFor(room: readonly number[], x: number, width: number, height: number): number {
  let clear = Infinity
  const to = Math.min(room.length, Math.ceil(x + width))
  for (let c = Math.max(0, Math.floor(x)); c < to; c++) clear = Math.min(clear, room[c] ?? Infinity)

  return clamp(height - clear, 0, height)
}
