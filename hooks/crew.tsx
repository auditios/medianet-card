import type { ClientModule } from 'claude-code'

import {
  BOSS,
  CARRIED,
  CREW,
  ELF_HAT,
  FLAG,
  HARD_HAT,
  ELF_HEAD,
  HEAD,
  LOADS,
  NOTE,
  PH,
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
  gearHeight,
  TILES,
  TRUCK_HEIGHT,
  TRUCK_WIDTH,
  truckAt,
} from './show'
import type { Layout, TruckPose } from './show'
import { isAsleep, isShowOn, MS, newWorld, readClock, sense, step, toSave, TROUBLE } from './sim'
import type { Props, World } from './sim'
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
  const isHome = !isShow && w.mates.every(m => m.inside === 1)
  const bossIsOut = isShow ? w.time >= CUE.boss : true

  // Behind the bed's rail: the crew on the way in, the boss, his flag.
  if (isShow) {
    for (let i = 0; i < 4; i++) {
      if (w.time >= CUE.hop + i * CUE.hopEvery) continue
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
  }

  const isDriving = isShow && w.time < CUE.boss
  const warm = isHome ? '#f0b64a' : '#1d2733'
  pen.draw(packed('truck'), x, y, { ...free, inks: { g: warm }, scale: 0.5 })
  if (isDriving) {
    // Claude at the wheel.
    pen.draw(toRuns('head', HEAD), x + 30 * PW, y + 2 * PH, free)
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
  stride: number
}

function drawCrab(pen: Pen, { x, y, isRunning, isCheering, stride }: Pose, hat: 'elf' | 'hard') {
  const pose = isCheering ? 'up' : isRunning && stride % 6 < 3 ? 'stride' : 'stand'
  const hop = isCheering && stride % 12 < 6 ? PH * 1.5 : isRunning && stride % 6 < 3 ? PH / 2 : 0
  const top = y - CREW.stand.length * PH - hop
  const cover = hat === 'elf' ? ELF_HAT : HARD_HAT
  pen.draw(toRuns(pose, CREW[pose]), x, top)
  pen.draw(toRuns(hat, cover), x, top - cover.length * PH + (hat === 'elf' ? 0 : PH / 2))

  return top - cover.length * PH
}

/** Boots stand a little into the snow. */
const footing = (w: World, x: number) =>
  -Math.min(0.3, (w.depth[Math.floor(x + CREW_WIDTH / 2)] ?? 0) * 0.6)

function drawShowCrew(pen: Pen, w: World, place: Layout) {
  for (let i = 0; i < 4; i++) {
    const tile = TILES[i]
    const c = crewAt(w.time, place, i)
    if (c && tile) {
      const y = c.y || footing(w, c.x)
      const top = drawCrab(pen, { ...c, y, stride: w.ticks + i * 3 }, 'elf')
      if (c.hasTile) {
        pen.draw(toRuns('carried', CARRIED), c.x, top - (CARRIED.length - 1) * PH, { inks: LOGO_COLORS })
      }
    }
    const air = flyingTile(w.time, place, i)
    if (air && tile) pen.draw(toRuns(`tile${i}`, tile.art), air.x, air.y, { inks: LOGO_COLORS })
  }
}

function drawCrew(pen: Pen, w: World, place: Layout) {
  const { isWorking, outcome } = w.props
  const isProud = outcome === 'answer' && !isWorking && w.idleFor < 5

  w.mates.forEach((m, i) => {
    if (m.inside === 1) return
    const isFixing = w.trouble > 0 && w.faulty === i
    const u = m.inside
    const bed = place.truck + (2 + i * 3) * PW
    const x = u > 0 ? m.x + (bed - m.x) * u : m.x
    const y = u > 0 ? -1.6 * u - 5 * u * (1 - u) : footing(w, m.x)
    const isCheering = !m.isRunning && (isProud || m.busy > 0)
    const top = drawCrab(pen, { ...m, x, y, isCheering, stride: isCheering ? w.ticks : m.stride }, 'elf')
    if (m.isOnErrand && m.isRunning) {
      // A reel of cable for the sign.
      pen.draw(toRuns('load2', LOADS[2] ?? []), x, top - 4 * PH)
    }
    if (isFixing && !m.isRunning) {
      const swing = w.trouble % 14 < 7 ? 'up' : 'down'
      pen.draw(toRuns(`wrench-${swing}`, WRENCH[swing]), x + 7 * PW, y - 8 * PH)
    }
  })

  w.helpers.forEach((h, i) => {
    const pose = { x: h.x, y: footing(w, h.x), isRunning: true, isCheering: false }
    const top = drawCrab(pen, { ...pose, stride: h.stride }, 'hard')
    pen.draw(toRuns(`load${i % 4}`, LOADS[i % 4] ?? []), h.x, top - 4.5 * PH, {
      mirror: h.dir < 0 ? 8 : 0,
    })
  })
}

/** What the gear gives off while its trade is busy. */
function drawSignals(pen: Pen, w: World, place: Layout) {
  for (const n of w.notes) {
    const x = n.x + Math.sin(n.age * 5 + n.sway) * 0.5
    pen.draw(toRuns('note', NOTE), x, n.y, { inks: { '#': TRADE_COLORS[0] } })
  }
  w.mates.forEach((m, i) => {
    if (m.busy === 0) return
    const x = place.gear[i] ?? 0
    const top = -gearHeight(i) + (w.gearSink[i] ?? 0)
    const color = TRADE_COLORS[i] ?? SNOW
    const beat = m.busy % 8 < 4
    if (i === 0) {
      // Rings of sound on both sides of the speaker.
      for (const [side, reach] of beat ? [[1, 1], [-1, 1]] : [[1, 3], [-1, 3]]) {
        const edge = x + ((side ?? 1) > 0 ? 12 : 3) * PW
        const bow = (dx: number, dy: number, tall: number) =>
          pen.stand(edge + (side ?? 1) * dx * PW, top + (5 + dy) * PH, PW, tall * PH, color)
        const r = reach ?? 1
        bow(r, -r, 2 * r)
        bow(r - 1, -r - 1, 1)
        bow(r - 1, r, 1)
      }
    } else if (i === 1 && beat) {
      // The camera's flash.
      pen.stand(x + 11 * PW, top + 1 * PH, PW, 7 * PH, SNOW_TOP)
      pen.stand(x + 9 * PW, top + 4 * PH, 5 * PW, PH, SNOW_TOP)
    } else if (i === 2) {
      // Rays from the stage light.
      const rays = beat ? [[-1, -1], [4.5, -3], [10, -1]] : [[-2.5, -2], [4.5, -4.5], [11.5, -2]]
      for (const [dx, dy] of rays) {
        pen.stand(x + (dx ?? 0) * PW, top + (dy ?? 0) * PH, 1.5 * PW, 1.5 * PH, color)
      }
    } else if (i === 3) {
      // A radio signal over the touch panel.
      pen.stand(x + 3 * PW, top - 2 * PH, 4 * PW, PH, color)
      if (beat) pen.stand(x + 1 * PW, top - 4 * PH, 8 * PW, PH, color)
    }
  })

  if (w.trouble > 0) {
    const x = place.gear[w.faulty] ?? 0
    const top = -gearHeight(w.faulty) + (w.gearSink[w.faulty] ?? 0)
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
  const { Box } = surface.elements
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

  const pen = makePen(Box, ground)
  drawTruck(pen, w, truckAt(w.time, place, ground.x))
  if (isShowOn(w)) {
    drawShowCrew(pen, w, place)
  } else {
    drawSignals(pen, w, place)
    drawCrew(pen, w, place)
  }
  drawSnow(pen, w)
  if (!isShowOn(w)) {
    // The cable from the gear to the sign lies on the snow.
    const from = place.sign + place.signWidth * 0.82
    const to = (place.gear[3] ?? 0) + 2
    for (let c = Math.floor(from); c < to; ) {
      const high = Math.round((w.depth[c] ?? 0) / PH)
      let end = c + 1
      while (end < to && Math.round((w.depth[end] ?? 0) / PH) === high) end++
      pen.put(c, -high * PH, end - c, PH * 0.8, '#6b7078')
      c = end
    }
  }
  for (const p of w.pulses) {
    const lie = w.depth[Math.floor(p.x)] ?? 0
    pen.put(p.x, -lie - 1.5 * PH, 2 * PW, 2 * PH, TRADE_COLORS[p.trade] ?? SNOW)
  }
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
