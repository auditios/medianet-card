import type { ClientModule } from 'claude-code'

import { LAMP, PH, PW, treeArt } from './art'
import { makePen, toRuns } from './draw'
import { ART, packed } from './drawings'
import { findGround, guessGround, measureRoom } from './ground'
import type { Ground } from './ground'
import { LOGO_COLORS } from './logo'
import {
  CUE,
  crewAt,
  hasTile,
  LIFT_HEIGHT,
  NAMED_HEIGHT,
  officeRise,
  HOUSE_HEIGHT,
  houseSink,
  isFloorLit,
  layOut,
  logoCorner,
  signRise,
  sinkFor,
  stationOf,
  STOREY,
  TRADES,
} from './show'
import type { Layout } from './show'
import { MS, TROUBLE } from './sim'
import type { Props } from './sim'
import { TEAM } from './team'

/**
 * What stands still: the offices, the sign, the tree and the ribbon. It has far
 * more pixels than the crew, so it is drawn apart, and only when it changes.
 * It is mounted twice, once a part, as the app limits how much one may draw.
 */
type Part = 'rooms' | 'sign'
type StageProps = Props & { part: Part }
type Stage = {
  props: StageProps
  ground: Ground | null
  room: number[]
  ticks: number
  idleTicks: number
  trouble: number
  seenErrors: number
  sinks: { sign: number; ribbon: number; tree: number; stow: number; rochester: number; lift: number }
  drawn: string
}

const PLATE = '#f4f6f8'
const DARK_PLATE = '#7e848b'
const DARK_LOGO: Record<string, string> = {
  A: '#373a36',
  b: '#4c504d',
  a: '#656a6b',
  R: '#9c2a2f',
  y: '#94474c',
  x: '#8b666b',
}
const FRAME = '#59606a'
const BULBS = ['#ff4b41', '#ffd35a', '#3fc476']
/** While something is broken the frame blinks red. */
const ALARM = ['#ff3b30', '#4a2320']
const RIBBON_WIDTH = (ART.ribbon?.[0]?.length ?? 0) * PW
const RIBBON_TOP = 5.95
/** The lights stop taking turns this long after Claude has gone quiet. */
const TWINKLE_TICKS = (150 * 1000) / MS

const timeOf = (s: Stage, isMotionReduced: boolean) =>
  isMotionReduced ? CUE.end : (Date.now() - s.props.startedAt) / 1000

/** Everything the drawing depends on, so that no change means no redraw. */
function look(s: Stage, place: Layout, isMotionReduced: boolean) {
  const time = timeOf(s, isMotionReduced)
  const isLit = time >= CUE.lights
  const isTwinkling = isLit && !isMotionReduced && s.idleTicks < TWINKLE_TICKS
  const beat = isTwinkling ? Math.floor(s.ticks / (s.props.isWorking ? 7 : 20)) % 6 : 0
  const isFaulty = s.trouble > 0
  const near = (v: number) => Math.round(v / PH) * PH

  if (s.props.part === 'rooms') {
    return {
      part: 'rooms' as const,
      isLit,
      beat: beat % 3,
      fault: isFaulty ? s.props.faulty : -1,
      flip: s.props.isWorking && !isMotionReduced ? Math.floor(s.ticks / 24) % 2 : 0,
      isManned: TEAM.map((_, i) => time >= CUE.end || crewAt(time, place, i)?.isHome === true),
      stow: [0, 1].map(f => isFloorLit(time, place, 'stow', f)),
      rochester: [0, 1].map(f => isFloorLit(time, place, 'rochester', f)),
      tree: near(s.sinks.tree),
      stowSink: near(s.sinks.stow + (1 - officeRise(time, 0)) * (HOUSE_HEIGHT + 0.5)),
      rochesterSink: near(s.sinks.rochester + (1 - officeRise(time, 1)) * (HOUSE_HEIGHT + 0.5)),
      liftSink: near(s.sinks.lift),
    }
  }

  return {
    part: 'sign' as const,
    isLit,
    beat,
    fault: isFaulty ? s.props.faulty : -1,
    blink: isFaulty ? Math.floor(s.trouble / 6) : 0,
    sign: near(signRise(time) * 100) / 100,
    tiles: [0, 1, 2, 3].map(i => hasTile(time, i)),
    sinks: { sign: near(s.sinks.sign), ribbon: near(s.sinks.ribbon) },
  }
}

function duck(s: Stage, isMotionReduced: boolean) {
  const place = s.ground && layOut(Math.floor(s.ground.columns))
  if (!place) return
  const isShowOn = timeOf(s, isMotionReduced) < CUE.end
  const move = (now: number, goal: number) => now + Math.max(-0.2, Math.min(0.2, goal - now))
  const sink = (now: number, x: number, width: number, height: number) =>
    move(now, isShowOn ? 0 : sinkFor(s.room, x, width, height))
  const ribbon = place.sign + place.signWidth
  const tall = place.signHeight + LAMP.length * PH
  s.sinks = {
    // All or nothing: a logo is not for cutting in half.
    sign: move(s.sinks.sign, !isShowOn && sinkFor(s.room, place.sign, place.signWidth, tall) > 0 ? tall + 0.4 : 0),
    ribbon: sink(s.sinks.ribbon, ribbon, place.rochester - ribbon, RIBBON_TOP),
    tree: sink(s.sinks.tree, place.tree ?? 0, 11 * PW, 16 * PH),
    stow: move(s.sinks.stow, isShowOn ? 0 : houseSink(s.room, place.stow, place.houseWidth)),
    rochester: move(
      s.sinks.rochester,
      isShowOn ? 0 : houseSink(s.room, place.rochester, place.houseWidth),
    ),
    lift: Math.min(
      LIFT_HEIGHT - 0.3,
      sink(s.sinks.lift, place.lift, place.desk, LIFT_HEIGHT + NAMED_HEIGHT),
    ),
  }
}

const ROOF = { stow: '#23623f', rochester: '#8f2a2c' }

/** An office with its front taken off, so the people in it can be seen. */
function drawOffice(
  pen: ReturnType<typeof makePen>,
  place: Layout,
  office: 'stow' | 'rochester',
  isLit: readonly boolean[],
  sink: number,
  beat: number,
) {
  if (sink > HOUSE_HEIGHT) return
  const x = place[office]
  const width = place.houseWidth
  const top = -HOUSE_HEIGHT + sink
  const band = HOUSE_HEIGHT - 2 * STOREY
  const wall = 0.36
  pen.stand(x, top + band, width, 2 * STOREY, '#a98563')
  for (const floor of [0, 1]) {
    const y = -(floor + 1) * STOREY + sink
    // The street door stands open, on the side of the job.
    const isOpen = floor === 0
    const left = x + (isOpen && office === 'rochester' ? 0 : wall)
    const right = x + width - (isOpen && office === 'stow' ? 0 : wall)
    pen.stand(left, y, right - left, STOREY - PH / 2, isLit[floor] ? '#44536e' : '#1c222c')
  }
  pen.stand(x - 0.25, top, width + 0.5, band, ROOF[office])
  const sign = ART[office] ?? []
  const across = (sign[0]?.length ?? 0) * PW
  const scale = Math.min(1, (width - 0.4) / across)
  pen.draw(packed(office), x + (width - across * scale) / 2, top + (1 + 2.5 * (1 - scale)) * PH, {
    scale,
    inks: { F: isLit[0] || isLit[1] ? '#ffffff' : '#9aa0a8' },
  })
  // Snow on the roof, bulbs along its edge.
  for (const [from, share, deep] of [[0, 0.3, 1], [0.28, 0.42, 2], [0.68, 0.32, 1]] as const) {
    const w = (width + 0.7) * share
    pen.stand(x - 0.35 + (width + 0.7) * from, top - deep * PH, w, deep * PH + 0.03, '#f3f8ff')
  }
  for (let i = 0, px = x; px < x + width; i++, px += 1.3) {
    pen.stand(px, top + band, PW, PH, beat < 0 ? '#4d525a' : BULBS[(i + beat) % 3] ?? '')
  }
}

/** With the trade's power out, its gear goes dark. */
const DEAD = { F: '#4d525a', Y: '#4d525a', G: '#4d525a', M: '#4d525a', E: '#3a3f47', C: '#4d525a' }

/** What each of the team works with, beside their post. */
function drawProps(
  pen: ReturnType<typeof makePen>,
  place: Layout,
  now: { isManned: boolean[]; fault: number; flip: number },
  sinks: { stow: number; rochester: number; lift: number },
) {
  TEAM.forEach((person, i) => {
    const { y, propX, hasProp } = stationOf(place, i)
    const { at } = person.post
    if (!hasProp || !person.prop || !now.isManned[i]) return
    const sink = at === 'stow' || at === 'rochester' || at === 'lift' ? sinks[at] : 0
    const floor = y + sink
    if (y === 0 ? sink > 0.2 : floor > 0.05) return
    const isDead = now.fault >= 0 && person.trade === TRADES[now.fault]
    const frame = isDead ? 0 : (now.flip + i) % 2
    // On the ground it stands a little into the snow.
    pen.draw(packed(`${person.name}${frame}`), propX, (floor || -0.18) - 8 * PH, {
      inks: isDead ? DEAD : {},
    })
  })
}

const StageView: ClientModule<StageProps, Stage> = (props, surface) => {
  const { Box, Text } = surface.elements
  const { columns, rows } = surface

  let s = surface.state
  if (!s) {
    s = {
      props,
      ground: null,
      room: [],
      ticks: 0,
      idleTicks: 0,
      trouble: 0,
      seenErrors: props.errors,
      sinks: { sign: 0, ribbon: 0, tree: 0, stow: 0, rochester: 0, lift: 0 },
      drawn: '',
    }
    surface.setState(s)
    surface.every(MS, () => {
      const now = surface.state
      if (!now) return
      now.ticks += 1
      if (!now.ground) {
        if (now.ticks % 10 === 0) surface.setState({ ...now })
        return
      }
      now.idleTicks = now.props.isWorking ? 0 : now.idleTicks + 1
      now.trouble = Math.max(0, now.trouble - 1)
      duck(now, surface.isMotionReduced)
      if (!surface.isWindowFocused && !now.props.isWorking) return
      const place = layOut(Math.floor(now.ground.columns))
      if (place && JSON.stringify(look(now, place, surface.isMotionReduced)) !== now.drawn) {
        surface.setState({ ...now })
      }
    })
  }

  let ground = findGround(surface.beneath)
  if (!ground && s.ticks >= 10 && columns > 0) ground = guessGround(columns, rows, props.boxColumns)
  const place = ground && layOut(Math.floor(ground.columns))
  if (!ground || !place) return <Box />
  if (props.startedAt !== s.props.startedAt) s.idleTicks = 0
  s.ground = ground
  s.room = measureRoom(ground, surface.beneath)
  if (props.errors > s.seenErrors) s.trouble = TROUBLE
  s.seenErrors = props.errors
  s.props = props

  const now = look(s, place, surface.isMotionReduced)
  s.drawn = JSON.stringify(now)
  const pen = makePen({ Box, Text }, ground)
  const { beat, isLit } = now

  if (now.part === 'rooms') {
    if (place.tree !== null) {
      const tree = treeArt(beat)
      pen.draw(toRuns(`tree${beat}`, tree), place.tree, -tree.length * PH + now.tree)
    }
    drawOffice(pen, place, 'stow', now.stow, now.stowSink, isLit ? beat : -1)
    drawOffice(pen, place, 'rochester', now.rochester, now.rochesterSink, isLit ? beat : -1)
    const sinks = { stow: now.stowSink, rochester: now.rochesterSink, lift: now.liftSink }
    drawProps(pen, place, now, sinks)

    return (
      <Box width={columns} height={rows}>
        {pen.boxes}
      </Box>
    )
  }

  if (now.sign > 0) {
    const { sign: x, signWidth, signHeight } = place
    const top = -signHeight * now.sign + now.sinks.sign
    const board = signHeight - place.legs
    // Its posts stand between people, not through them.
    const isWide = signWidth > 3 * place.spot
    for (const post of isWide ? [1, 4] : [2, 3]) {
      pen.stand(place.field + post * place.spot - 1.5 * PW, top + board, 2 * PW, signHeight + 1, FRAME)
    }
    pen.stand(x, top, signWidth, board, FRAME)
    pen.stand(x + PW, top + PH, signWidth - 2 * PW, board - 2 * PH, isLit ? PLATE : DARK_PLATE)

    const corner = logoCorner(place)
    const inks = isLit ? LOGO_COLORS : DARK_LOGO
    const logoTop = corner.y + signHeight + top
    const scale = place.logoScale
    pen.draw(packed(place.logoWidth > 24 ? 'letters' : 'mark'), corner.x, logoTop, { inks, scale })
    now.tiles.forEach((isUp, i) => {
      if (!isUp) return
      const mine = now.fault === i ? DARK_LOGO : inks
      pen.draw(packed(`square${i}`), corner.x, logoTop, { inks: mine, scale })
    })

    // Christmas bulbs run round the frame.
    if (isLit) {
      const across = Math.round(signWidth / PW)
      const down = Math.round(board / PH)
      const bulb = (px: number, py: number, i: number) =>
        pen.stand(x + px * PW, top + py * PH, PW, PH, now.fault >= 0 ? ALARM[(i + Math.floor(s.trouble / 6)) % 2] ?? '' : BULBS[(i + beat) % 3] ?? '')
      let i = 0
      for (let px = 1; px < across - 1; px += 4) bulb(px, 0, i++)
      for (let py = 2; py < down; py += 4) bulb(across - 1, py, i++)
      for (let px = across - 2; px > 0; px -= 4) bulb(px, down - 1, i++)
      for (let py = down - 2; py > 0; py -= 4) bulb(0, py, i++)
    }

    const lamps = place.logoWidth > 40 ? [0.16, 0.5, 0.84] : [0.5]
    for (const share of lamps) {
      const lampX = x + signWidth * share - 3.5 * PW
      pen.draw(toRuns('lamp', LAMP), lampX, top - LAMP.length * PH, {
        inks: { Z: isLit ? '#ffe9a8' : '#4d525a' },
      })
    }
    // Snow lies on the frame between the lamps.
    for (let c = 0.4; c < signWidth - 1.5; c += 1.6) {
      if (lamps.some(l => Math.abs(signWidth * l - c - 0.8) < 2)) continue
      const depth = (1 + (Math.sin(c * 1.7) > 0 ? 1 : 0)) * PH
      pen.stand(x + c, top - depth, 1.65, depth + 0.02, '#f3f8ff')
    }
  }

  // The ribbon hangs from the sign to the Rochester roof.
  const from = place.sign + place.signWidth
  const to = place.rochester
  const isRoomy = ground.y >= RIBBON_TOP && to - from > RIBBON_WIDTH + 1
  if (isLit && isRoomy && now.sinks.ribbon < 0.3) {
    const middle = (from + to) / 2
    const steps = 26
    const heightAt = (u: number) => -RIBBON_TOP + 0.35 + 1.1 * 4 * u * (1 - u) * 0.35
    for (let i = 0; i < steps; i++) {
      const u = i / steps
      const px = from + (to - from) * u
      if (Math.abs(px - middle) < RIBBON_WIDTH / 2) continue
      pen.stand(px, heightAt(u), (to - from) / steps + 0.05, PH / 2, '#7b828c')
      if (i % 2) pen.stand(px, heightAt(u) + PH / 2, 1.5 * PW, 1.5 * PH, BULBS[(i + beat) % 3] ?? '')
    }
    pen.draw(packed('ribbon'), middle - RIBBON_WIDTH / 2, heightAt(0.5) - 3 * PH, {
      inks: { R: '#c1272d' },
    })
  }

  return (
    <Box width={columns} height={rows}>
      {pen.boxes}
    </Box>
  )
}

export default StageView
