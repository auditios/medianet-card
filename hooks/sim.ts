import type { Beneath, JsonValue } from 'claude-code'

import type { CardSignals } from '../types'
import { PH, PW } from './art'
import type { Ground } from './ground'
import { measureRoom } from './ground'
import {
  CREW_WIDTH,
  CUE,
  houseSink,
  isBoss,
  layOut,
  LIFT_HEIGHT,
  NAMED_HEIGHT,
  sinkFor,
  stationOf,
  TRADES,
  TRUCK_HEIGHT,
  TRUCK_WIDTH,
  truckAt,
} from './show'
import type { Layout } from './show'
import { sleepsInTruck, TEAM, whoRuns } from './team'

export type Props = {
  isWorking: boolean
  boxColumns: number
  calls: number[]
  errors: number
  faulty: number
  helpers: number
  outcome: CardSignals['outcome']
  /** When the arrival began, in the computer's own milliseconds. */
  startedAt: number
  saved?: JsonValue
}

type Speck = { x: number; y: number; vx: number; vy: number; color: string | null }
type Note = { x: number; y: number; age: number; sway: number }
export type Hand = { x: number; dir: 1 | -1; stride: number; isRunning: boolean }
/** `inside` runs from 0, out and about, to 1, in the truck; `up` from the ground to their floor. */
export type Mate = Hand & { inside: number; up: number; busy: number; errand: 'none' | 'out' }
type Save = { depth: number[]; cap: number; idleFor: number }

export type World = {
  props: Props
  ground: Ground | null
  at: Layout | null
  /** Snow depth in rows, one entry per column of the message box. */
  depth: number[]
  /** How high things may reach before they would cover text, per column. */
  room: number[]
  /** Snow on the truck's roof, in rows. */
  cap: number
  flakes: { x: number; y: number; v: number; sway: number }[]
  specks: Speck[]
  notes: Note[]
  mates: Mate[]
  helpers: Hand[]
  /** Ticks left of the last fault, and the trade it hit. */
  trouble: number
  faulty: number
  /** Rows the truck, the lift and each office are sunk to clear the text. */
  truckSink: number
  liftSink: number
  stowSink: number
  rochesterSink: number
  /** Rows the boss ducks into the bed, his flag with him. */
  bossSink: number
  ticks: number
  /** Seconds since the arrival began. */
  time: number
  idleFor: number
  stillFor: number
  seen: { calls: number[]; errors: number }
  /** All snow that ever came down on the box, and all that left it. */
  fallen: number
  cleared: number
}

export const MS = 50
const DT = MS / 1000
export const TROUBLE = 60
const BUSY = 26
const MAX_HELPERS = 4
const BURY_SECONDS = 120
const REST_AFTER = 30
/** Idle this long, the crew climb back into the warm truck. */
const HOME_AFTER = 8
/** Snow steeper than this, in rows a column, slides. */
const REPOSE = 0.36
const CAP = 3 * PH
const CONFETTI = ['#ed1c24', '#f2b632', '#2f9e5b', '#5fa8d3', '#ffffff']

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v))
const lump = (c: number) => 0.8 + 0.2 * Math.sin(c * 0.31) + 0.12 * Math.sin(c * 0.83 + 2)
/** Snow thins out over the box's rounded corners. */
const corner = (c: number, n: number) => Math.min(1, (Math.min(c, n - 1 - c) + 0.4) / 3)
const at = (list: readonly number[], c: number) => list[c] ?? 0
/** The free height over a column; a shade less, so that nothing touches a word. */
const headroom = (room: readonly number[], x: number) => (room[Math.floor(x)] ?? Infinity) - 0.1

export function newWorld(props: Props): World {
  return {
    props,
    ground: null,
    at: null,
    depth: [],
    room: [],
    cap: 0,
    flakes: [],
    specks: [],
    notes: [],
    mates: [],
    helpers: [],
    trouble: 0,
    faulty: 0,
    truckSink: 0,
    bossSink: 0,
    liftSink: 0,
    stowSink: 0,
    rochesterSink: 0,
    ticks: 0,
    time: 0,
    idleFor: 0,
    stillFor: 0,
    seen: { calls: props.calls, errors: props.errors },
    fallen: 0,
    cleared: 0,
  }
}

export const mass = (w: World) => w.depth.reduce((a, b) => a + b, 0) + w.cleared - w.fallen

export const isShowOn = (w: World) => w.time < CUE.end

function readSave(value: unknown): Save | null {
  if (typeof value !== 'object' || value === null) return null
  const s = value as Partial<Save>
  const isSound =
    Array.isArray(s.depth) &&
    s.depth.every(d => typeof d === 'number' && d >= 0 && d < 10) &&
    typeof s.cap === 'number' &&
    s.cap >= 0 &&
    s.cap <= CAP &&
    typeof s.idleFor === 'number' &&
    s.idleFor >= 0

  return isSound ? (s as Save) : null
}

export const toSave = (w: World): Save => ({
  depth: w.depth.map(d => Math.round(d * 100) / 100),
  cap: w.cap,
  idleFor: Math.round(w.idleFor),
})

export const readClock = (w: World, now: number) => {
  w.time = Math.max(0, (now - w.props.startedAt) / 1000)
}

/** Takes in what is new: where the box is, and what Claude did. */
export function sense(w: World, props: Props, ground: Ground, beneath: readonly Beneath[]) {
  const n = Math.floor(ground.columns)
  w.ground = ground
  w.room = measureRoom(ground, beneath)
  if (w.depth.length !== n) {
    const before = mass(w)
    const save = w.depth.length === 0 ? readSave(props.saved) : null
    const old = save?.depth ?? w.depth
    w.at = layOut(n)
    w.depth = Array.from({ length: n }, (_, c) => old[c] ?? 0.42 * lump(c) * corner(c, n))
    if (save) {
      w.cap = save.cap
      w.idleFor = save.idleFor
    }
    w.fallen += mass(w) - before
    const place = w.at
    w.mates = place
      ? TEAM.map((_, i) => ({
          x: stationOf(place, i).x,
          dir: -1,
          stride: i * 7,
          isRunning: false,
          inside: sleepsInTruck(i) && w.idleFor > HOME_AFTER + 4 ? 1 : 0,
          up: 1,
          busy: 0,
          errand: 'none',
        }))
      : []
  }

  if (props.startedAt !== w.props.startedAt) {
    // The card plays again, from fresh snow.
    w.cap = 0
    w.idleFor = 0
    for (const m of w.mates) [m.inside, m.up, m.errand] = [0, 1, 'none']
  }
  w.props = props
  props.calls.forEach((count, i) => {
    const mate = w.mates[whoRuns(TRADES[i] ?? 'audio')]
    if (count <= at(w.seen.calls, i) || !mate || isShowOn(w)) return
    mate.busy = BUSY
  })
  if (props.errors > w.seen.errors && !isShowOn(w)) {
    w.trouble = TROUBLE
    w.faulty = clamp(props.faulty, 0, TRADES.length - 1)
  }
  w.seen = { calls: props.calls, errors: props.errors }

  const wanted = isShowOn(w) ? 0 : clamp(props.helpers, 0, MAX_HELPERS)
  while (w.helpers.length > wanted) w.helpers.pop()
  while (w.helpers.length < wanted) {
    const i = w.helpers.length
    const from = w.at ? w.at.stow + w.at.houseWidth : 0
    const reach = (w.at?.rochester ?? n) - CREW_WIDTH - from
    const share = [0.15, 0.7, 0.42, 0.9][i] ?? 0.5
    w.helpers.push({ x: from + share * reach, dir: i % 2 ? -1 : 1, stride: i * 5, isRunning: true })
  }
}

function spray(w: World, x: number, y: number, vx: number, count: number, isParty = false) {
  for (let i = 0; i < count && w.specks.length < 40; i++) {
    w.specks.push({
      x: x + Math.random() * 1.2 * Math.sign(vx),
      y: y - Math.random() * 0.6,
      vx: vx * (0.3 + Math.random()),
      vy: isParty ? -5 - Math.random() * 6 : -1 - Math.random() * 3,
      color: isParty ? (CONFETTI[Math.floor(Math.random() * CONFETTI.length)] ?? null) : null,
    })
  }
}

/** Boots, shovels and tyres take the snow between two columns down to `low`. */
function clear(w: World, from: number, to: number, low: number): number {
  let taken = 0
  for (let c = Math.max(0, Math.floor(from)); c < Math.min(w.depth.length, to); c++) {
    const extra = Math.max(0, at(w.depth, c) - low)
    w.depth[c] = at(w.depth, c) - extra
    taken += extra
  }
  w.cleared += taken

  return taken
}

function party(w: World, x: number) {
  spray(w, x, -2, 3, 4, true)
  spray(w, x, -2, -3, 4, true)
}

/** The side effects of the arrival: what it kicks up, and when. */
function act(w: World, place: Layout) {
  const { time } = w
  const isAt = (cue: number) => time >= cue && time - DT * 1.5 < cue
  const truck = truckAt(time, place, w.ground?.x ?? 0)
  if (time >= CUE.land && time < CUE.park) {
    const taken = clear(w, truck.x, truck.x + TRUCK_WIDTH, 0.08)
    if (taken > 0.1) spray(w, truck.x + TRUCK_WIDTH, -0.2, 7, 3)
    if (w.ticks % 2 === 0) spray(w, truck.x, -0.2, -5, 1)
  }
  if (isAt(CUE.land)) {
    spray(w, truck.x + TRUCK_WIDTH / 2, -0.2, 9, 12)
    spray(w, truck.x + TRUCK_WIDTH / 2, -0.2, -9, 12)
  }
  if (isAt(CUE.offices + 0.1)) spray(w, place.stow + place.houseWidth, -0.3, 2, 6)
  if (isAt(CUE.offices + 0.5)) spray(w, place.rochester, -0.3, -2, 6)
  if (isAt(CUE.signUp + 0.1)) {
    for (const share of [0.1, 0.4, 0.6, 0.9]) {
      spray(w, place.sign + place.signWidth * share, -0.3, share < 0.5 ? -3 : 3, 6)
    }
  }
  for (const beat of [0, 0.9, 1.8]) {
    if (isAt(CUE.lights + beat)) party(w, place.lift + 1 + beat * 9)
  }
}

/** Sends one of the crew towards a column; true once there. */
function walk(m: Hand, goal: number, speed: number): boolean {
  const gap = goal - m.x
  m.isRunning = Math.abs(gap) > 0.1
  if (!m.isRunning) return true
  m.dir = gap > 0 ? 1 : -1
  m.x += Math.sign(gap) * Math.min(Math.abs(gap), speed * DT)
  m.stride += 1

  return false
}

/** Rows a second up to a floor and down again. */
const CLIMB = 3
/** Runners leave in turn, this many ticks apart. */
const TURN = 400

function crew(w: World, place: Layout) {
  const { isWorking } = w.props
  const isBedtime = w.idleFor > HOME_AFTER
  const door = place.truck - 3
  let runner = 0
  w.mates.forEach((m, i) => {
    if (isBoss(i)) return
    const home = stationOf(place, i)
    m.busy = Math.max(0, m.busy - 1)
    if (isBedtime && sleepsInTruck(i)) {
      m.up = Math.max(0, m.up - CLIMB * DT)
      if (m.up > 0 && home.y < 0) return
      if (m.inside > 0 || walk(m, door - (i % 4) * 0.5, 9)) m.inside = Math.min(1, m.inside + DT / 0.5)
      return
    }
    if (m.inside > 0) {
      m.inside = Math.max(0, m.inside - DT / 0.5)
      if (m.inside === 0) [m.x, m.up] = [door, 0]
      return
    }
    // Those on the road between the offices: over to the other side and back.
    if (TEAM[i]?.isRunner) {
      if (isWorking && w.ticks % (2 * TURN) === runner * TURN + 30) m.errand = 'out'
      runner += 1
    }
    if (m.errand === 'out' && isWorking) {
      // One brings the clipboard to the other office, one the cable to the job.
      const goal = runner === 1 ? place.field + 3 * place.spot - 1 : place.rochester - CREW_WIDTH - 0.3
      if (walk(m, goal, 10)) m.errand = 'none'
    } else {
      m.errand = 'none'
      if (walk(m, home.x, m.up === 1 ? 10 : 9)) m.up = Math.min(1, m.up + CLIMB * DT)
    }
    if (m.isRunning && clear(w, m.x, m.x + CREW_WIDTH, 0.2) > 0.12) {
      spray(w, m.x + CREW_WIDTH / 2, -0.4, 2.5 * m.dir, 2)
    }
  })
  const west = place.stow + place.houseWidth + 0.5
  const east = place.rochester - CREW_WIDTH - 0.5
  for (const h of w.helpers) {
    if (walk(h, h.dir > 0 ? east : west, 4.5)) {
      h.dir = h.dir > 0 ? -1 : 1
      h.isRunning = true
    }
    if (clear(w, h.x, h.x + CREW_WIDTH, 0.15) > 0.12) {
      spray(w, h.x + CREW_WIDTH / 2, -0.4, 2.5 * h.dir, 3)
    }
  }

  const audio = whoRuns('audio')
  const mixer = stationOf(place, audio)
  const isBusy = (w.mates[audio]?.busy ?? 0) > 0
  if ((isBusy || isWorking) && w.ticks % (isBusy ? 11 : 30) === 0 && w.notes.length < 5) {
    w.notes.push({ x: mixer.propX + 0.9, y: mixer.y - 1.3, age: 0, sway: w.ticks })
  }
  const isProud = w.props.outcome === 'answer' && !w.props.isWorking && w.idleFor < 3
  if (isProud && w.ticks % 14 === 0) {
    party(w, place.lift + Math.random() * (place.rochester - place.lift))
  }
}

function targetDepth(w: World, c: number): number {
  const n = w.depth.length
  const drift = (w.props.isWorking || isShowOn(w) ? 0.34 : 0.6) * lump(c)
  // The offices keep their doorsteps clear, so nobody at a desk is snowed in.
  const isDoorstep =
    w.at !== null && (c < w.at.stow + w.at.houseWidth || c >= Math.floor(w.at.rochester))
  const low = Math.min(isDoorstep ? 0.3 : Infinity, drift * corner(c, n))
  if (isDoorstep) return Math.min(low, w.room[c] ?? Infinity)
  if (w.idleFor < HOME_AFTER || !w.at) return Math.min(low, w.room[c] ?? Infinity)
  // Left alone, it drifts up against the truck, highest at the tail.
  const x = c + 0.5 - w.at.truck
  const away = Math.max(0, -x, x - TRUCK_WIDTH)
  const bank = 1.45 - 0.045 * Math.max(0, x) - away * 0.32

  return Math.min(Math.max(low, bank * corner(c, n)), w.room[c] ?? Infinity)
}

function settle(w: World) {
  const n = w.depth.length
  let isStill = !w.props.isWorking && !isShowOn(w)
  for (let c = 0; c < n; c++) {
    const target = targetDepth(w, c)
    const now = at(w.depth, c)
    if (now >= target - 1e-6) continue
    isStill = false
    const seconds = w.idleFor < HOME_AFTER ? 20 : BURY_SECONDS
    const grown = Math.min(target - now, (target / seconds) * DT)
    w.depth[c] = now + grown
    w.fallen += grown
  }

  // Too steep a face slides to its lower neighbour, or off the box's end.
  for (let c = 0; c < n; c++) {
    for (const d of [c - 1, c + 1]) {
      const isOff = d < 0 || d >= n
      const slide = (at(w.depth, c) - (isOff ? 0 : at(w.depth, d)) - REPOSE) * 0.3
      if (slide <= 1e-4) continue
      w.depth[c] = at(w.depth, c) - slide
      if (isOff) w.cleared += slide
      else w.depth[d] = at(w.depth, d) + slide
    }
  }

  if (w.idleFor > HOME_AFTER) {
    w.cap = Math.min(CAP, w.cap + (CAP / BURY_SECONDS) * DT)
  } else if (w.cap > 0 && w.props.isWorking && w.at) {
    // Back to work: the roof sheds its snow, and the wheels are dug out.
    spray(w, w.at.truck + TRUCK_WIDTH / 2, -TRUCK_HEIGHT, 6, 14)
    spray(w, w.at.truck + TRUCK_WIDTH / 2, -TRUCK_HEIGHT, -6, 14)
    clear(w, w.at.truck - 4, n, 0.2)
    w.cap = 0
  }
  w.stillFor = isStill && w.idleFor > HOME_AFTER ? w.stillFor + DT : 0
}

function weather(w: World, ground: Ground, rows: number) {
  const n = w.depth.length
  // Once all is quiet the sky clears, and the drawing can rest.
  if (w.stillFor < REST_AFTER && w.flakes.length < n / 6 && Math.random() < 0.14) {
    w.flakes.push({
      x: Math.random() * n,
      y: -ground.y,
      v: 0.9 + Math.random() * 0.9,
      sway: Math.random() * 6,
    })
  }
  for (const f of w.flakes) {
    f.y += f.v * DT
    f.x += Math.sin(w.ticks * 0.06 + f.sway) * 0.05
  }
  w.flakes = w.flakes.filter(f => f.y < -at(w.depth, Math.floor(f.x)))

  for (const s of w.specks) {
    s.vy += 14 * DT
    s.x += s.vx * DT
    s.y += s.vy * DT
  }
  w.specks = w.specks.filter(s => s.y < (s.x >= 0 && s.x < n ? 0.1 : rows - ground.y))

  for (const m of w.notes) {
    m.age += DT
    m.y -= 1.3 * DT
  }
  w.notes = w.notes.filter(m => m.age < 1 && -m.y < headroom(w.room, m.x))
}

const ease = (now: number, goal: number) => now + clamp(goal - now, -4 * DT, 4 * DT)

/** Things settle into the snow where they would cover the conversation. */
function duck(w: World, place: Layout, isInstant: boolean) {
  const move = (now: number, goal: number) => (isInstant ? goal : ease(now, goal))
  const goal = isShowOn(w) ? 0 : sinkFor(w.room, place.truck, TRUCK_WIDTH, TRUCK_HEIGHT)
  w.truckSink = move(w.truckSink, goal)
  // His hat and flag reach this far above the ground.
  const bossTop = TRUCK_HEIGHT + 8 * PH + 1
  const bossGoal = isShowOn(w) ? 0 : sinkFor(w.room, place.truck, 26 * PW, bossTop)
  w.bossSink = move(w.bossSink, Math.min(bossGoal, 15 * PH))
  const isOn = isShowOn(w)
  const lift = isOn ? 0 : sinkFor(w.room, place.lift, place.desk, LIFT_HEIGHT + NAMED_HEIGHT)
  w.liftSink = move(w.liftSink, Math.min(lift, LIFT_HEIGHT - 0.3))
  w.stowSink = move(w.stowSink, isOn ? 0 : houseSink(w.room, place.stow, place.houseWidth))
  w.rochesterSink = move(
    w.rochesterSink,
    isOn ? 0 : houseSink(w.room, place.rochester, place.houseWidth),
  )
}

export function step(w: World, rows: number, isMotionReduced: boolean) {
  const { ground, at: place } = w
  if (!ground || !place) return
  w.trouble = Math.max(0, w.trouble - 1)
  if (isMotionReduced) w.time = Math.max(w.time, CUE.end)
  w.idleFor = w.props.isWorking || isShowOn(w) ? 0 : w.idleFor + DT
  duck(w, place, isMotionReduced)
  if (isMotionReduced) {
    // No arrival and nothing that flies; the snow, faults and flag still tell.
    w.flakes = []
    w.specks = []
    w.notes = []
    w.mates.forEach((m, i) => {
      m.x = stationOf(place, i).x
      m.isRunning = false
      m.up = 1
      m.inside = sleepsInTruck(i) && w.idleFor > HOME_AFTER ? 1 : 0
    })
  } else {
    if (isShowOn(w)) act(w, place)
    else crew(w, place)
    weather(w, ground, rows)
  }
  settle(w)
}

export const isAsleep = (w: World) =>
  w.stillFor >= REST_AFTER &&
  !w.props.isWorking &&
  w.helpers.length + w.flakes.length + w.specks.length + w.notes.length + w.trouble === 0
