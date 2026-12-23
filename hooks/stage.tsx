import type { ClientModule } from 'claude-code'

import { GEAR, LAMP, PH, PW, treeArt } from './art'
import { makePen, toRuns } from './draw'
import { ART, packed } from './drawings'
import { findGround, guessGround, measureRoom } from './ground'
import type { Ground } from './ground'
import { LOGO_COLORS } from './logo'
import {
  CUE,
  gearHeight,
  gearRise,
  hasTile,
  layOut,
  logoCorner,
  POSTS,
  signRise,
  sinkFor,
  TRADES,
} from './show'
import { MS, TROUBLE } from './sim'
import type { Props } from './sim'

/**
 * What stands still: the sign, the gear, the tree and the ribbon. It has far
 * more pixels than the crew, so it is drawn apart, and only when it changes.
 */
type Stage = {
  props: Props
  ground: Ground | null
  room: number[]
  ticks: number
  idleTicks: number
  trouble: number
  seenErrors: number
  sinks: { sign: number; ribbon: number; tree: number; gear: number[] }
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
const RIBBON_TOP = 6.35
/** The lights stop taking turns this long after Claude has gone quiet. */
const TWINKLE_TICKS = (150 * 1000) / MS

const timeOf = (s: Stage, isMotionReduced: boolean) =>
  isMotionReduced ? CUE.end : (Date.now() - s.props.startedAt) / 1000

/** Everything the drawing depends on, so that no change means no redraw. */
function look(s: Stage, isMotionReduced: boolean) {
  const time = timeOf(s, isMotionReduced)
  const isLit = time >= CUE.lights
  const isTwinkling = isLit && !isMotionReduced && s.idleTicks < TWINKLE_TICKS
  const beat = isTwinkling ? Math.floor(s.ticks / (s.props.isWorking ? 7 : 20)) % 6 : 0
  const isFaulty = s.trouble > 0
  const near = (v: number) => Math.round(v / PH) * PH

  return {
    isLit,
    beat,
    fault: isFaulty ? s.props.faulty : -1,
    blink: isFaulty ? Math.floor(s.trouble / 6) : 0,
    sign: near(signRise(time) * 100) / 100,
    tiles: [0, 1, 2, 3].map(i => hasTile(time, i)),
    gear: [0, 1, 2, 3].map(i => near(gearRise(time, i) * 100) / 100),
    sinks: {
      sign: near(s.sinks.sign),
      ribbon: near(s.sinks.ribbon),
      tree: near(s.sinks.tree),
      gear: s.sinks.gear.map(near),
    },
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
    ribbon: sink(s.sinks.ribbon, ribbon, (s.ground?.columns ?? 0) - ribbon, RIBBON_TOP),
    tree: sink(s.sinks.tree, place.tree ?? 0, 11 * PW, 16 * PH),
    gear: s.sinks.gear.map((g, i) => sink(g, place.gear[i] ?? 0, 12 * PW, gearHeight(i))),
  }
}

const StageView: ClientModule<Props, Stage> = (props, surface) => {
  const { Box } = surface.elements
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
      sinks: { sign: 0, ribbon: 0, tree: 0, gear: [0, 0, 0, 0] },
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
      if (JSON.stringify(look(now, surface.isMotionReduced)) !== now.drawn) {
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

  const now = look(s, surface.isMotionReduced)
  s.drawn = JSON.stringify(now)
  const pen = makePen(Box, ground)
  const { beat, isLit } = now

  if (place.tree !== null) {
    const tree = treeArt(beat % 3)
    pen.draw(toRuns(`tree${beat % 3}`, tree), place.tree, -tree.length * PH + now.sinks.tree)
  }

  // The gear, with its lamps and screens live once the power is on.
  const colors = ['#f2b632', '#c86bd6', '#5fa8d3', '#ff5a4d', '#3fc476', '#f2b632']
  TRADES.forEach((trade, i) => {
    const art = GEAR[trade]
    const rise = now.gear[i] ?? 0
    if (rise <= 0) return
    const isDead = !isLit || now.fault === i
    const led = (n: number, on: string) =>
      isDead ? '#272a30' : (beat + n) % 3 === 0 ? '#3a3f47' : on
    pen.draw(
      packed(trade),
      place.gear[i] ?? 0,
      -art.length * PH * rise + (now.sinks.gear[i] ?? 0),
      {
        inks:
          trade === 'control'
            ? {
                a: led(0, '#3fc476'),
                b: led(1, '#f2b632'),
                d: led(2, '#5fa8d3'),
                E: isDead ? '#272a30' : '#2f6fb0',
                F: isDead ? '#3a3f47' : '#dcecff',
              }
            : trade === 'lighting'
              ? { Z: isDead ? '#3a3f47' : colors[beat], F: isDead ? '#4d525a' : '#ffffff' }
              : { Z: isDead ? '#3a3f47' : '#ff3b30', C: isDead ? '#4d525a' : '#7db7e8' },
      },
    )
  })

  if (now.sign > 0) {
    const { sign: x, signWidth, signHeight } = place
    const top = -signHeight * now.sign + now.sinks.sign
    const board = signHeight - POSTS * PH
    for (const share of [0.16, 0.8]) {
      pen.stand(x + signWidth * share, top + board, 3 * PW, signHeight + 1, FRAME)
    }
    pen.stand(x, top, signWidth, board, FRAME)
    pen.stand(x + PW, top + PH, signWidth - 2 * PW, board - 2 * PH, isLit ? PLATE : DARK_PLATE)

    const corner = logoCorner(place)
    const inks = isLit ? LOGO_COLORS : DARK_LOGO
    const logoTop = corner.y + signHeight + top
    pen.draw(packed(place.logoWidth > 24 ? 'letters' : 'mark'), corner.x, logoTop, { inks })
    now.tiles.forEach((isUp, i) => {
      if (!isUp) return
      const mine = now.fault === i ? DARK_LOGO : inks
      pen.draw(packed(`square${i}`), corner.x, logoTop, { inks: mine })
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

  // The ribbon hangs from the sign to a pole at the far end.
  const from = place.sign + place.signWidth
  const to = ground.columns - 0.5
  const isRoomy = ground.y >= RIBBON_TOP && to - from > RIBBON_WIDTH + 4
  if (isLit && isRoomy && now.sinks.ribbon < 0.3) {
    pen.stand(to, -RIBBON_TOP, PW, RIBBON_TOP, FRAME)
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
