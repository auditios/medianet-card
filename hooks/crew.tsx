import type { ClientModule } from 'claude-code'

import {
  BOSS,
  CARRIED,
  CLIPBOARD,
  ELF_HAT,
  ELF_HEAD,
  FLAG,
  HARD_HAT,
  HEAD,
  LOADS,
  NOTE,
  PH,
  PHONES,
  PW,
  SANTA_HAT,
  WRENCH,
} from './art'
import { makePen, toRuns } from './draw'
import { packed } from './drawings'
import { findGround, guessGround } from './ground'
import { LOGO_COLORS } from './logo'
import {
  crewAt,
  CREW_WIDTH,
  CUE,
  flyingTile,
  isBoss,
  LIFT_HEIGHT,
  NAME_HEIGHT,
  officeRise,
  stationOf,
  TILES,
  TRADES,
  TRUCK_HEIGHT,
  TRUCK_WIDTH,
  truckAt,
} from './show'
import type { Layout, TruckPose } from './show'
import { isAsleep, isShowOn, MS, newWorld, readClock, sense, step, toSave, TROUBLE } from './sim'
import type { Mate, Props, World } from './sim'
import { sleepsInTruck, TEAM, whoRuns, ZAC } from './team'
import { TRUCK, WHEELS } from './truck'

const SNOW = '#cfdceb'
const SNOW_TOP = '#f3f8ff'
const SPECK = '#c9d9ec'
const TRADE_COLORS = ['#f2b632', '#5fa8d3', '#c86bd6', '#3fc476']
const SILL_LIGHTS = ['#ff4b41', '#ffd35a', '#3fc476', '#5fa8d3']
/** First steel or glass row in each column: the line the snow follows. */
const ROOF = Array.from({ length: (TRUCK[0]?.length ?? 0) / 2 }, (_, x) =>
  TRUCK.findIndex(row => row[x * 2] !== '.' || row[x * 2 + 1] !== '.') / 2,
)
const BED = 10

type Pen = ReturnType<typeof makePen>

function bossPose(w: World): keyof typeof BOSS {
  const { isWorking, outcome } = w.props
  if (isShowOn(w)) return w.time > CUE.lights ? (w.ticks % 12 < 6 ? 'cheer' : 'awake') : 'awake'
  if (isWorking) {
    // He conducts the crew.
    if (w.trouble > 0) return 'cheer'
    return w.ticks % 24 < 12 ? 'left' : 'right'
  }
  if (outcome === 'error') return 'sad'
  if (outcome === 'answer' && w.idleFor < 5) return w.ticks % 14 < 7 ? 'cheer' : 'awake'

  return w.idleFor > 20 ? 'asleep' : 'awake'
}

function drawTruck(pen: Pen, w: World, pose: TruckPose) {
  const { x } = pose
  const y = pose.y - TRUCK_HEIGHT + w.truckSink
  const isShow = isShowOn(w)
  const isAloft = pose.y < 0 || x < 0
  const free = { isFree: isAloft }
  const { isWorking, outcome } = w.props
  const isHome = !isShow && w.mates.every((m, i) => m.inside === 1 || !sleepsInTruck(i))
  const bossIsOut = isShow ? w.time >= CUE.boss : true

  // Behind the bed's rail: the crew on the way in, the boss, his flag.
  if (isShow) {
    for (let i = 0; i < 4; i++) {
      // The bed fills up again behind each one who hops out, to the last.
      const waiting = TEAM.length - 1 - Math.floor((w.time - CUE.hop) / CUE.hopEvery + 1)
      if (w.time >= CUE.hop && i >= waiting) continue
      const nod = (w.ticks + i * 3) % 8 < 4 ? PH / 2 : 0
      const headY = y + ((ROOF[2 + i * 5] ?? 4) - 7) * PH + nod
      pen.draw(toRuns('elf-head', ELF_HEAD), x + i * 5 * PW, headY, free)
    }
  }
  if (!isShow && outcome && !isWorking && w.bossSink < 9 * PH) {
    const top = y - 11 * PH + w.bossSink
    pen.stand(x + 1 * PW, top, PW, 16 * PH, '#b8b2ac')
    pen.draw(toRuns(`flag-${outcome}`, FLAG[outcome]), x + 2 * PW, top)
  }
  if (bossIsOut) {
    const mood = bossPose(w)
    const u = isShow ? Math.min(1, (w.time - CUE.boss) / 0.4) : 1
    const hop = mood === 'cheer' ? -PH : 0
    const bossX = x + (BED + 2) * PW
    const bossY = y + (3 - 7 * u) * PH - 2 * u * (1 - u) + hop + w.bossSink
    pen.draw(toRuns(`boss-${mood}`, BOSS[mood]), bossX, bossY)
    const droop = mood === 'sad' ? 1 : 0
    pen.draw(toRuns('santa', SANTA_HAT), bossX, bossY + (droop - 3) * PH)
    if (u === 1 && w.bossSink < 0.3) {
      pen.label(TEAM[ZAC]?.name ?? '', bossX + 6 * PW, bossY - 3 * PH - NAME_HEIGHT)
    }
  }

  const isDriving = isShow && w.time < CUE.boss
  const warm = isHome ? '#f0b64a' : '#1d2733'
  pen.draw(packed('truck'), x, y, { ...free, inks: { g: warm }, scale: 0.5 })
  if (isDriving) {
    // Claude at the wheel.
    pen.draw(toRuns('head', HEAD), x + 30 * PW, y + 2 * PH, free)
    if (w.time > CUE.park) pen.label(TEAM[ZAC]?.name ?? '', x + 32 * PW, y - NAME_HEIGHT - 0.1)
  }
  if (isHome) {
    pen.draw(toRuns('head', HEAD), x + 21 * PW, y + 2 * PH)
    pen.draw(toRuns('head', HEAD), x + 30 * PW, y + 2 * PH)
  }

  const turn = Math.floor(x / 0.9) % 2 ? 1 : 0
  for (const center of WHEELS.x) {
    pen.draw(
      packed(`wheel${turn}`),
      x + ((center - WHEELS.radius) / 2) * PW,
      y + ((WHEELS.y - WHEELS.radius) / 2) * PH,
      { ...free, scale: 0.5 },
    )
  }

  // Snow on the roof, and a string of lights along the sill, clear of the roof's line.
  const beat = isShow || isWorking ? Math.floor(w.ticks / 8) : 0
  const place = isAloft ? pen.put : pen.stand
  const cap = Math.round(w.cap / PH)
  ROOF.forEach((row, i) => {
    if (i < 1 || i > 45) return
    if (cap > 0) place(x + i * PW, y + (row - cap) * PH, PW + 0.03, cap * PH + 0.02, SNOW_TOP)
  })
  for (let i = 0; i < 7; i++) {
    const color = SILL_LIGHTS[(i + beat) % 4] ?? ''
    place(x + (17.5 + i * 3) * PW, y + 11.4 * PH, PW, PH, color)
  }
}

type Pose = {
  x: number
  y: number
  isRunning: boolean
  isCheering: boolean
  isAsleep?: boolean
  stride: number
}
type Hat = 'elf' | 'hard' | 'phones' | 'santa'
/** Each hat, and how far it comes down over the head. */
const HATS: Record<Hat, readonly [readonly string[], number]> = {
  elf: [ELF_HAT, 0],
  hard: [HARD_HAT, 0.5],
  phones: [PHONES, 3],
  santa: [SANTA_HAT, 0],
}

/** Draws one, and returns where the top of the hat is. */
function drawCrab(pen: Pen, pose: Pose, hat: Hat) {
  const { x, y, isRunning, isCheering, stride } = pose
  const isStriding = isRunning && stride % 6 < 3
  const body = pose.isAsleep ? 'sleeping' : isCheering ? 'up' : isStriding ? 'stride' : 'stand'
  const hop = isCheering && stride % 12 < 6 ? PH : isStriding ? PH / 2 : 0
  const top = y - 5 * PH - hop
  const [art, over] = HATS[hat]
  pen.draw(packed(body), x, top)
  pen.draw(toRuns(hat, art), x, top - (art.length - over) * PH)

  return top - 3 * PH
}

/** Boots stand a little into the snow. */
const footing = (w: World, x: number) =>
  -Math.min(0.3, (w.depth[Math.floor(x + CREW_WIDTH / 2)] ?? 0) * 0.6)

/** How far the floor under a post has sunk, or null once it is out of sight. */
function floorOf(w: World, place: Layout, i: number): number | null {
  const at = TEAM[i]?.post.at
  const { y } = stationOf(place, i)
  const sink = at === 'stow' ? w.stowSink : at === 'rochester' ? w.rochesterSink : at === 'lift' ? w.liftSink : 0
  if (y === 0) return sink > 0.2 ? null : 0

  return y + sink > 0.05 ? null : y + sink
}

/** A name over someone at their post; with little room every other goes higher. */
function drawName(pen: Pen, w: World, place: Layout, i: number, x: number, top: number) {
  const person = TEAM[i]
  if (!person) return
  const { post } = person
  const raised = place.isStaggered && post.at === 'field' && post.spot % 2 ? NAME_HEIGHT : 0
  const y = top - NAME_HEIGHT - 0.03 - raised
  const room = w.room[Math.floor(x + CREW_WIDTH / 2)] ?? Infinity
  if (!isShowOn(w) && -y > room) return
  // On the lift the name keeps clear of the sign beside it.
  pen.label(person.name, x + CREW_WIDTH / 2 + (post.at === 'lift' ? 1.7 : 0), y)
}

function drawShowCrew(pen: Pen, w: World, place: Layout) {
  TEAM.forEach((person, i) => {
    if (isBoss(i)) return
    const c = crewAt(w.time, place, i)
    if (!c) return
    const y = c.y || footing(w, c.x)
    const top = drawCrab(pen, { ...c, y, stride: w.ticks + i * 3 }, person.hat)
    if (c.tile >= 0) {
      pen.draw(toRuns('carried', CARRIED), c.x, top - (CARRIED.length - 1) * PH, { inks: LOGO_COLORS })
    }
    // The name comes along from the first hop, over whatever they carry.
    drawName(pen, w, place, i, c.x, y - (c.tile >= 0 ? 13.5 : 8) * PH)
  })
  TILES.forEach((tile, order) => {
    const air = flyingTile(w.time, place, order)
    if (!air) return
    pen.draw(toRuns(`tile${order}`, tile.art), air.x, air.y, {
      inks: LOGO_COLORS,
      scale: place.logoScale,
    })
  })
}

const isAway = (m: Mate, home: number) => Math.abs(m.x - home) > 0.6

function drawCrew(pen: Pen, w: World, place: Layout) {
  const { isWorking, outcome } = w.props
  const isProud = outcome === 'answer' && !isWorking && w.idleFor < 5
  const stuck = w.trouble > 0 ? whoRuns(TRADES[w.faulty] ?? 'audio') : -1
  const names: { i: number; x: number; top: number; isMoving: boolean }[] = []

  w.mates.forEach((m, i) => {
    const person = TEAM[i]
    if (isBoss(i) || !person || m.inside === 1) return
    const home = stationOf(place, i)
    const away = isAway(m, home.x)
    const floor = floorOf(w, place, i)
    if (floor === null && !away) return
    const u = m.inside
    const bed = place.truck + (2 + (i % 4) * 3) * PW
    const x = u > 0 ? m.x + (bed - m.x) * u : m.x
    const ground = footing(w, m.x)
    const y = u > 0 ? -1.6 * u - 5 * u * (1 - u) : away || !floor ? ground : Math.min(ground, floor * m.up)
    // At work an arm goes up now and then, each in their own time.
    const isWaving = isWorking && (w.ticks + i * 17) % 140 < 8
    const isCheering = !m.isRunning && (isProud || m.busy > 0 || isWaving)
    const isDozing = !sleepsInTruck(i) && w.idleFor > 20
    const stride = isProud || m.busy > 0 ? w.ticks + i * 3 : isCheering ? 7 : m.stride
    const top = drawCrab(pen, { ...m, x, y, isCheering, isAsleep: isDozing, stride }, person.hat)
    if (u === 0) names.push({ i, x, top: y - 8 * PH, isMoving: m.isRunning })
    if (m.isRunning && person.isRunner && m.errand === 'out') {
      if (person.name === 'Heather') {
        pen.draw(toRuns('clipboard', CLIPBOARD), x + 7.5 * PW, y - 5 * PH)
      } else {
        pen.draw(toRuns('load0', LOADS[0] ?? []), x + 8.5 * PW, y - 6 * PH)
      }
    }
    if (stuck === i && !m.isRunning) {
      const swing = w.trouble % 14 < 7 ? 'up' : 'down'
      pen.draw(toRuns(`wrench-${swing}`, WRENCH[swing]), x + 7 * PW, top + PH)
    }
  })

  w.helpers.forEach((h, i) => {
    const pose = { x: h.x, y: footing(w, h.x), isRunning: true, isCheering: false }
    drawCrab(pen, { ...pose, stride: h.stride }, 'hard')
    const load = LOADS[i % 4] ?? []
    const loadX = h.dir > 0 ? h.x + 8.5 * PW : h.x - 6.5 * PW
    pen.draw(toRuns(`load${i % 4}`, load), loadX, pose.y - load.length * PH)
  })

  // Whoever is on the road goes in front, name and all.
  names.sort((a, b) => Number(a.isMoving) - Number(b.isMoving))
  for (const n of names) drawName(pen, w, place, n.i, n.x, n.top)
}

/** The lift Dominic works from: it comes down where text needs the room. */
function drawLift(pen: Pen, w: World, place: Layout) {
  const width = place.isStaggered ? 4.4 : place.desk - 0.2
  const height = (LIFT_HEIGHT - w.liftSink) * officeRise(w.time, 1)
  if (height < 0.6) return
  const x = place.lift
  pen.stand(x, -height, width, PH, '#f2b632')
  pen.stand(x + 0.2, -2.5 * PH, width - 0.4, 1.5 * PH, '#c98a1b')
  const steps = 9
  for (let k = 0; k < steps; k++) {
    const y = -height + PH + ((height - 3.5 * PH) * k) / steps
    const u = (k + 0.5) / steps
    const tall = (height - 3.5 * PH) / steps + 0.03
    pen.stand(x + 0.4 + (width - 1.2) * u, y, 1.3 * PW, tall, '#8f97a2')
    pen.stand(x + 0.4 + (width - 1.2) * (1 - u), y, 1.3 * PW, tall, '#aab2bd')
  }
}

/** What a trade gives off while it is busy. */
function drawSignals(pen: Pen, w: World, place: Layout) {
  for (const n of w.notes) {
    const x = n.x + Math.sin(n.age * 5 + n.sway) * 0.4
    if (w.rochesterSink < 0.2) pen.draw(toRuns('note', NOTE), x, n.y, { inks: { '#': TRADE_COLORS[0] } })
  }
  TRADES.forEach((trade, k) => {
    const i = whoRuns(trade)
    const busy = w.mates[i]?.busy ?? 0
    const floor = floorOf(w, place, i)
    if (busy === 0 || floor === null) return
    const x = stationOf(place, i).propX
    const top = floor - 8.5 * PH
    const color = TRADE_COLORS[k] ?? SNOW
    const beat = busy % 8 < 4
    if (trade === 'audio') {
      // Rings of sound off the speaker.
      const r = beat ? 1 : 2.5
      pen.stand(x + (4 - r) * PW, top + (3 - r) * PH, PW, (2 * r + 1) * PH, color)
    } else if (trade === 'video' && beat) {
      pen.stand(x + 4 * PW, top - PH, 5 * PW, PH, SNOW_TOP)
      pen.stand(x + 2 * PW, top + 3 * PH, 2 * PW, PH, SNOW_TOP)
    } else if (trade === 'lighting') {
      const rays = beat ? [[-1, -1], [3, -2], [7.5, -1]] : [[-2, -2], [3, -3.2], [8.5, -2]]
      for (const [dx, dy] of rays) {
        pen.stand(x + (dx ?? 0) * PW, top + (dy ?? 0) * PH, 1.5 * PW, 1.5 * PH, color)
      }
    } else if (trade === 'control') {
      pen.stand(x + 3 * PW, top - PH, 3 * PW, PH, color)
      if (beat) pen.stand(x + 1 * PW, top - 3 * PH, 7 * PW, PH, color)
    }
  })

  if (w.trouble > 0) {
    const i = whoRuns(TRADES[w.faulty] ?? 'audio')
    const floor = floorOf(w, place, i)
    if (floor === null) return
    const x = stationOf(place, i).propX
    const top = floor - 8 * PH
    const frame = Math.floor((TROUBLE - w.trouble) / 4) % 2
    for (const [dx, dy] of frame
      ? [[1, -1], [6, -3], [10, 1], [4, 2]]
      : [[-1, 1], [4, -2], [8, -1], [11, -3]]) {
      pen.stand(x + (dx ?? 0) * PW, top + (dy ?? 0) * PH, 1.5 * PW, 1.5 * PH, '#ffd84a')
    }
  }
}

function drawSnow(pen: Pen, w: World) {
  const n = w.depth.length
  // Neighbours of the same height draw as one box.
  for (let c = 0; c < n; ) {
    const d = Math.round((w.depth[c] ?? 0) / PH)
    let end = c + 1
    while (end < n && Math.round((w.depth[end] ?? 0) / PH) === d) end++
    if (d > 1) pen.put(c, -(d - 1) * PH, end - c + 0.03, (d - 1) * PH + 0.05, SNOW)
    if (d > 0) pen.put(c, -d * PH, end - c + 0.03, PH + 0.02, SNOW_TOP)
    c = end
  }
}

const CrewView: ClientModule<Props, World> = (props, surface) => {
  const { Box, Text } = surface.elements
  const { columns, rows } = surface

  let w = surface.state
  if (!w) {
    w = newWorld(props)
    surface.setState(w)
    surface.every(MS, () => {
      const now = surface.state
      if (!now) return
      now.ticks += 1
      if (!now.ground) {
        // The box is not measured yet, or this app does not report it.
        if (now.ticks % 10 === 0) surface.setState({ ...now })
        return
      }
      if (isAsleep(now)) return
      readClock(now, Date.now())
      const hadTrouble = now.trouble > 0
      step(now, surface.rows, surface.isMotionReduced)
      if (now.ticks % 40 === 0) surface.post(toSave(now))

      // Idle snow is slow, so it needs few frames, and none unwatched.
      const isCalm = now.idleFor > 14 && now.specks.length + now.helpers.length === 0
      const every = surface.isMotionReduced ? 100 : isCalm ? 3 : 1
      const isWatched = surface.isWindowFocused || now.props.isWorking || isShowOn(now)
      const isOver = hadTrouble && now.trouble === 0
      if (isWatched && (isOver || now.ticks % every === 0)) surface.setState({ ...now })
    })
  }

  let ground = findGround(surface.beneath)
  if (!ground && w.ticks >= 10 && columns > 0) ground = guessGround(columns, rows, props.boxColumns)
  if (!ground) return <Box />
  readClock(w, Date.now())
  if (surface.isMotionReduced) w.time = Math.max(w.time, CUE.end)
  sense(w, props, ground, surface.beneath)
  const place = w.at
  if (!place) return <Box />

  const pen = makePen({ Box, Text }, ground)
  drawLift(pen, w, place)
  drawTruck(pen, w, truckAt(w.time, place, ground.x))
  if (isShowOn(w)) {
    drawShowCrew(pen, w, place)
  } else {
    drawCrew(pen, w, place)
    drawSignals(pen, w, place)
  }
  drawSnow(pen, w)
  for (const f of w.flakes) pen.put(f.x, f.y, PW, PH, SPECK)
  for (const s of w.specks) {
    const size = s.color ? 1.5 : 1
    pen.put(s.x, s.y, size * PW, size * PH, s.color ?? SNOW_TOP)
  }

  return (
    <Box width={columns} height={rows}>
      {pen.boxes}
    </Box>
  )
}

export default CrewView
