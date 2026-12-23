import { PH, PW } from './art'
import { LOGO } from './logo'
import { TEAM, TOSSERS, ZAC } from './team'
import { TRUCK } from './truck'
import type { Trade } from '../types'

export const TRADES: readonly Trade[] = ['audio', 'video', 'lighting', 'control']

const MARK = 24
const PAD = 4
export const TRUCK_WIDTH = 52 * PW
export const TRUCK_HEIGHT = (TRUCK.length / 2) * PH
export const CREW_WIDTH = 8 * PW
const TREE_WIDTH = 11 * PW
/** A crab in a hat, and a crab with a name over it. */
export const CREW_HEIGHT = 8 * PH
export const NAME_HEIGHT = 0.95
export const NAMED_HEIGHT = CREW_HEIGHT + NAME_HEIGHT + 0.05

/** One storey of an office, and the band under its roof with its town. */
export const STOREY = 2.36
const BAND = 7 * PH
export const HOUSE_HEIGHT = 2 * STOREY + BAND
export const LIFT_HEIGHT = 2.2
const WALL = 0.4

export type Layout = {
  stow: number
  rochester: number
  houseWidth: number
  /** From one desk to the next. */
  desk: number
  /** The first field spot, and from one to the next. */
  field: number
  spot: number
  /** Neighbours too close for their names side by side: every other goes higher. */
  isStaggered: boolean
  lift: number
  truck: number
  tree: number | null
  sign: number
  signWidth: number
  signHeight: number
  /** From the ground to the sign's lower edge. */
  legs: number
  /** Pixels of the logo that fit, all or the round mark alone, and their size. */
  logoWidth: number
  logoScale: number
}

const FULL = LOGO[0]?.length ?? 0
/** Names side by side need this much; desk and prop side by side a little less. */
const ROOMY = 5.4
const TIGHT = 3.2

/** Stow, the job, the lift, the truck, Rochester: west to east. */
export function layOut(columns: number): Layout | null {
  const fixed = 4 * WALL + TRUCK_WIDTH + 1.2
  // Ten slots: two desks an office, five field spots and the lift are nine.
  const even = (columns - fixed) / 10
  const isStaggered = even < ROOMY
  const desk = isStaggered ? 4.9 : Math.min(6.4, even)
  const houseWidth = 2 * desk + 2 * WALL
  const lift = isStaggered ? 4.4 : Math.min(6.4, even)
  const left = columns - 2 * houseWidth - lift - TRUCK_WIDTH - 1.2
  const hasTree = left > 5 * 6.4 + TREE_WIDTH + 1.5
  const spot = Math.min(8, (left - (hasTree ? TREE_WIDTH + 1 : 0)) / 5)
  if (spot < TIGHT) return null

  const gap = (left - (hasTree ? TREE_WIDTH + 1 : 0) - 5 * spot) / 4
  const stow = 0.3
  let x = stow + houseWidth + gap
  const tree = hasTree ? x : null
  if (hasTree) x += TREE_WIDTH + 1
  const field = x
  x += 5 * spot + gap
  const liftAt = x
  x += lift + gap
  const truck = x + 0.2

  const wide = 5 * spot - 0.4
  const frame = 2 * PAD + 2
  const full = Math.min(0.78, (wide / PW - frame) / FULL)
  const isFull = full >= 0.52
  const logoScale = isFull ? full : 0.7
  const logoWidth = isFull ? FULL : MARK
  const signWidth = (logoWidth * logoScale + frame) * PW
  const legs = NAMED_HEIGHT + 0.2 + (isStaggered ? NAME_HEIGHT : 0)

  return {
    stow,
    rochester: columns - houseWidth - 0.3,
    houseWidth,
    desk,
    field,
    spot,
    isStaggered,
    lift: liftAt,
    truck,
    tree,
    sign: field + (5 * spot - signWidth) / 2,
    signWidth,
    signHeight: legs + (MARK * logoScale + frame) * PH,
    legs,
    logoWidth,
    logoScale,
  }
}

export type Station = { x: number; y: number; propX: number; hasProp: boolean }

/** Where each of the team works: left foot, height of the floor, and their prop. */
export function stationOf(at: Layout, i: number): Station {
  const post = TEAM[i]?.post
  const beside = (x: number, y: number, room: number): Station => ({
    x: x + (room >= 5.4 ? Math.min(0.5, (room - 5.4) / 2) : 0),
    y,
    propX: x + Math.min(room - 9 * PW, 2.75 + Math.min(0.5, (room - 5.4) / 2)),
    hasProp: room > 4.6,
  })
  if (post?.at === 'stow' || post?.at === 'rochester') {
    const left = post.at === 'stow' ? at.stow : at.rochester
    return beside(left + WALL + post.desk * at.desk, -post.floor * (STOREY + PH * 0.5), at.desk)
  }
  if (post?.at === 'field') return beside(at.field + post.spot * at.spot, 0, at.spot)
  if (post?.at === 'lift') return beside(at.lift, -LIFT_HEIGHT, at.isStaggered ? 4.4 : at.desk)

  return { x: at.truck + 12 * PW, y: -TRUCK_HEIGHT, propX: 0, hasProp: false }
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

/**
 * The arrival, in seconds from its start. One thing at a time: empty snow, the
 * truck, the offices, the team one by one, the sign, and last the lights.
 */
export const CUE = {
  enter: 1.5,
  land: 2.7,
  park: 6,
  offices: 6.4,
  hop: 8,
  hopEvery: 0.6,
  boss: 16.6,
  signUp: 17.4,
  signFor: 1,
  toss: 19,
  tossEvery: 0.6,
  flight: 0.6,
  lights: 21.8,
  end: 25.5,
} as const

const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v))
const easeOut = (u: number) => 1 - (1 - clamp(u)) ** 2
/** Overshoots a little, then settles. */
const spring = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 2 * Math.cos(u * 7))

export type TruckPose = { x: number; y: number }

/** It jumps up from the left edge of the pane, lands on the box and brakes. */
export function truckAt(t: number, at: Layout, runUp: number): TruckPose {
  const from = -TRUCK_WIDTH - runUp
  const span = at.truck - from
  const share = clamp((t - CUE.enter) / (CUE.park - CUE.enter))
  const x = from + span * easeOut(share)
  const u = clamp((t - CUE.enter) / (CUE.land - CUE.enter))
  if (u < 1) return { x, y: 2.5 * (1 - u) - 14 * u * (1 - u) }
  const since = t - CUE.land
  // The springs give twice: on landing, and on the brakes.
  const dip = 0.35 * Math.exp(-since * 5) * Math.abs(Math.sin(since * 9))

  return { x, y: dip }
}

/** The offices, Stow and then Rochester, and the lift come up once the truck has parked. */
export const officeRise = (t: number, i: number) => easeOut((t - CUE.offices - i * 0.4) / 0.7)
export const signRise = (t: number) => spring((t - CUE.signUp) / CUE.signFor)
export const tossAt = (i: number) => CUE.toss + i * CUE.tossEvery
export const hasTile = (t: number, i: number) => t >= tossAt(i) + CUE.flight

/** Top left corner of the logo on the sign. */
export const logoCorner = (at: Layout) => ({
  x: at.sign + (PAD + 1) * PW,
  y: -at.signHeight + (PAD + 1) * PH,
})

export type CrewPose = {
  x: number
  y: number
  isRunning: boolean
  /** Which red square is over their head, or -1. */
  tile: number
  isCheering: boolean
  isHome: boolean
}

const LEAP = 0.5
const CLIMB = 0.4
/** The door of the truck, and when each has run from it to their post. */
function trip(at: Layout, i: number) {
  const start = CUE.hop + i * CUE.hopEvery
  const home = stationOf(at, i)
  const isAhead = home.x > at.truck
  const door = isAhead ? at.truck + 6 : at.truck - 3 - (i % 3) * 0.5
  // One pace for all, so they keep their distance; quicker over a wide box.
  const pace = Math.max(13, (at.truck - at.stow) / 4.2)
  const run = Math.abs(home.x - door) / pace

  return { start, home, door, run, there: start + LEAP + run }
}

/** One of the team in the arrival; null while still in the truck. */
export function crewAt(t: number, at: Layout, i: number): CrewPose | null {
  const { start, home, door, run, there } = trip(at, i)
  if (t < start) return null
  const order = TOSSERS.indexOf(i)
  const hasTile = order >= 0 && t < tossAt(order)
  const pose = { y: 0, isRunning: false, tile: hasTile ? order : -1, isCheering: false, isHome: false }
  if (t < start + LEAP) {
    const u = (t - start) / LEAP
    const bed = at.truck + (2 + (i % 4) * 3) * PW
    return { ...pose, x: bed + (door - bed) * u, y: -1.6 * (1 - u) - 6 * u * (1 - u) }
  }
  if (t < there) {
    const u = (t - start - LEAP) / run
    return { ...pose, x: door + (home.x - door) * u, isRunning: true }
  }
  // Up to the floor above, or onto the lift, in one jump.
  const u = home.y < 0 ? clamp((t - there) / CLIMB) : 1
  const y = home.y * u - (home.y < 0 ? 3 * u * (1 - u) : 0)
  const isThrowing = order >= 0 && t > tossAt(order) - 0.35 && t < tossAt(order) + 0.5

  return { ...pose, x: home.x, y, isHome: u === 1, isCheering: isThrowing || t > CUE.lights }
}

/** An office floor lights up when the first of its people walks in. */
export function isFloorLit(t: number, at: Layout, office: 'stow' | 'rochester', floor: number) {
  return TEAM.some((p, i) => {
    if (p.post.at !== office || p.post.floor !== floor) return false
    return t >= trip(at, i).there
  })
}

/** A tile in the air, from the thrower's head to its place in the logo. */
export function flyingTile(t: number, at: Layout, order: number) {
  const u = (t - tossAt(order)) / CUE.flight
  const tile = TILES[order]
  if (u < 0 || u >= 1 || !tile) return null
  const corner = logoCorner(at)
  const from = { x: stationOf(at, TOSSERS[order] ?? 0).x, y: -2 }
  const to = { x: corner.x + tile.x * PW * at.logoScale, y: corner.y + tile.y * PH * at.logoScale }

  return {
    x: from.x + (to.x - from.x) * u,
    y: from.y + (to.y - from.y) * u - 2 * u * (1 - u),
  }
}

export const isBoss = (i: number) => i === ZAC

/**
 * How far an office sinks to keep off the text above it: not at all, by one
 * whole floor, or out of sight. Half a face at a window helps nobody.
 */
export function houseSink(room: readonly number[], x: number, width: number): number {
  const need = sinkFor(room, x, width, HOUSE_HEIGHT + 0.15)
  if (need === 0) return 0

  return need <= STOREY ? STOREY + PH * 0.5 : HOUSE_HEIGHT + 0.5
}

/** How far to sink a thing of this height so that it covers no text above it. */
export function sinkFor(room: readonly number[], x: number, width: number, height: number): number {
  let clear = Infinity
  const to = Math.min(room.length, Math.ceil(x + width))
  for (let c = Math.max(0, Math.floor(x)); c < to; c++) clear = Math.min(clear, room[c] ?? Infinity)

  return clamp(height - clear, 0, height)
}
