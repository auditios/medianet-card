import { atom, read, update } from 'claude-code'
import type { Register, StateDollar } from 'claude-code'

import type { CardSignals, Trade } from '../types'
import { GUTTER, SKIRT } from './layout'
import { TRADES } from './show'

const SKY = 7
const COMMAND = 'medianet-card'
const QUIET: CardSignals = {
  calls: { audio: 0, video: 0, lighting: 0, control: 0 },
  errors: 0,
  faulty: 'control',
  agents: [],
  outcome: null,
  replays: 0,
}
const signals = atom({ plugin: 'medianet-card', key: 'signals' } as const, QUIET, {
  shape: 'signals-1',
})

/** Looking is the camera's job, building the lights', commands the control rack's. */
function tradeOf(tool: string): Trade {
  if (/^(Read|Grep|Glob|WebFetch|WebSearch|LSP)$/.test(tool)) return 'video'
  if (/^(Edit|Write|NotebookEdit)$/.test(tool)) return 'lighting'
  if (/^(Bash|PowerShell|Monitor)$/.test(tool)) return 'control'

  return 'audio'
}

/** The card is decoration: a failed write must never reach Claude's work. */
async function tell($: StateDollar, change: (now: CardSignals) => CardSignals) {
  try {
    await update($, signals, change)
  } catch {
    // The crew misses one cue.
  }
}

export const register: Register = on => {
  // Where the snow lay, so a question that hides the card does not reset it.
  let saved: unknown = null
  // The arrival starts when the card is first seen, not when it loads.
  let startedAt = 0
  let playedFor = -1

  on('session.start', async ($, e, next) => {
    // Subagents of a session that stopped midway never report their end.
    await tell($, s => ({ ...s, agents: [] }))
    try {
      await $.command.register({
        name: COMMAND,
        description: 'Play the MediaNet AV Christmas card again',
      })
    } catch {
      // The card still plays on load.
    }

    return next(e)
  })

  on('command.run', { command: COMMAND }, async $ => {
    await tell($, s => ({ ...s, replays: s.replays + 1 }))

    return { text: 'Merry Christmas! Here comes the crew.' }
  })

  on('turn.start', async ($, e, next) => {
    const { agentId } = e
    await tell($, s =>
      agentId === undefined
        ? { ...s, outcome: null }
        : { ...s, agents: [...s.agents.filter(a => a !== agentId), agentId] },
    )

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const { agentId, reason } = e
    const outcome = reason === 'answer' ? 'answer' : reason === 'aborted' ? null : 'error'
    await tell($, s =>
      agentId === undefined
        ? { ...s, outcome }
        : { ...s, agents: s.agents.filter(a => a !== agentId) },
    )

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const answer = await next(e)
    const trade = tradeOf(e.tool)
    const isError = answer.deny !== undefined || answer.isError === true
    await tell($, s => ({
      ...s,
      calls: { ...s.calls, [trade]: s.calls[trade] + 1 },
      errors: s.errors + (isError ? 1 : 0),
      faulty: isError ? trade : s.faulty,
    }))

    return answer
  })

  on('ui.message', ($, e, next) => {
    saved = e.data

    return next(e)
  })

  // Two crabs on one message box would run into each other.
  on('ui.render', { component: 'BesidePromptList' }, ($, e, next) =>
    next({
      ...e,
      props: { ...e.props, plugins: e.props.plugins.filter(p => p !== 'snow-dozer') },
    }),
  )

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop') return next(e)

    const { floatColumns, floatRows, isWorking, maxColumns } = e.props
    const sky = Math.min(SKY, Math.floor(floatRows))
    if (sky < 6 || floatColumns < 60) return next(e)

    const now = await read($, signals)
    if (now.replays !== playedFor) {
      playedFor = now.replays
      startedAt = Date.now()
    }
    const { Box, Client } = $.ui.resolve(e)
    const width = floatColumns + GUTTER
    const height = sky + SKIRT
    const props = {
      isWorking,
      boxColumns: Math.max(20, floatColumns - 2 * maxColumns),
      calls: TRADES.map(t => now.calls[t]),
      errors: now.errors,
      faulty: TRADES.indexOf(now.faulty),
      helpers: now.agents.length,
      outcome: now.outcome,
      startedAt,
    }

    // The cell takes no room. What floats from it reaches past the message
    // box on both sides and a little below its top edge.
    return (
      <Box width={0} height={0}>
        <Box
          position="absolute"
          anchor="above"
          bottom={-SKIRT}
          right={-GUTTER}
          width={width}
          height={height}
        >
          <Box position="absolute" left={0} top={0} width={width} height={height}>
            <Client
              key="rooms"
              module="./stage.tsx"
              width={width}
              height={height}
              props={{ ...props, part: 'rooms' }}
            />
          </Box>
          <Box position="absolute" left={0} top={0} width={width} height={height}>
            <Client
              key="sign"
              module="./stage.tsx"
              width={width}
              height={height}
              props={{ ...props, part: 'sign' }}
            />
          </Box>
          <Box position="absolute" left={0} top={0} width={width} height={height}>
            <Client
              key="crew"
              module="./crew.tsx"
              width={width}
              height={height}
              props={{ ...props, saved }}
            />
          </Box>
        </Box>
      </Box>
    )
  })
}
