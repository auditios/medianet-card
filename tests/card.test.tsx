import { expect, test } from 'claude-code/testing'

import { TEAM } from '../hooks/team'

const at = (isWorking: boolean) =>
  ({
    plugin: 'medianet-card',
    component: 'BesidePrompt',
    surface: 'desktop',
    props: { maxColumns: 20, floatRows: 30, floatColumns: 120, isWorking, view: {} },
  }) as const
const BOX = [{ x: 20, y: 7.2, columns: 80, rows: 3.8, kind: 'interface' }] as const
type CallTool = (e: object) => Promise<{ result?: unknown; isError?: boolean }>
const END = { answer: '', durationMs: 1, isAborted: false }

test('both layers draw in the app, and the sign ends up lit', async $ => {
  const ui = await $.ui.mount(at(false))
  for (const key of ['rooms', 'sign', 'crew']) {
    await ui.resize({ columns: 128, rows: 11, in: key })
    await ui.setBeneath(BOX, { in: key })
  }
  // The arrival runs by the computer's clock, which the kit leaves alone, so
  // this looks at the finished scene that reduced motion goes straight to.
  await ui.setMotionReduced(true)
  await ui.advance(6000)
  const colors = async (key: string) =>
    new Set(
      (await ui.findAll({ type: 'Box', in: key })).map(
        b => (b.props as Record<string, unknown>).backgroundColor,
      ),
    )
  const stage = await colors('sign')
  // The logo's own two colours, on the lit plate.
  for (const color of ['#ed1c24', '#373a36', '#f4f6f8']) expect(stage.has(color)).toBe(true)
  const crew = await colors('crew')
  for (const color of ['#d97757', '#cdd3d8']) expect(crew.has(color)).toBe(true)
  // Everyone on the team is there by name, as is each office's roof.
  const names = (await ui.findAll({ type: 'Text', in: 'crew' })).map(t => t.text)
  expect([...names].sort().join()).toBe(TEAM.map(p => p.name).sort().join())
  const rooms = await colors('rooms')
  for (const color of ['#23623f', '#8f2a2c']) expect(rooms.has(color)).toBe(true)
  await ui.unmount()
})

test('real events reach the crew, and a tool keeps its own result', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('tool.call', (_, e) =>
    e.tool === 'Bash' ? { result: { n: 1 }, isError: true } : { result: { n: 2 } },
  )
  // The full type spans every connected tool, too many for the checker.
  const { call } = $.tool as unknown as { call: CallTool }
  const callTool: CallTool = e => call(e)
  const seen = async (isWorking: boolean) => {
    const ui = await $.ui.mount(at(isWorking))
    const client = await ui.find({ key: 'crew' })
    await ui.unmount()
    return (client?.props as { props: Record<string, unknown> }).props
  }

  await $.turn.start({ text: 'go', turnId: 'a' })
  await $.turn.start({ text: 'help', turnId: 'b', agentId: 'one' })
  const bad = await callTool({ tool: 'Bash', command: 'false' })
  expect(JSON.stringify([bad.result, bad.isError])).toBe('[{"n":1},true]')
  const good = await callTool({ tool: 'Read', file_path: '/x' })
  expect(JSON.stringify(good.result)).toBe('{"n":2}')
  expect(await seen(true)).toMatchObject({
    calls: [0, 1, 0, 1],
    errors: 1,
    faulty: 3,
    helpers: 1,
    outcome: null,
  })

  await $.turn.complete({ ...END, turnId: 'b', agentId: 'one', reason: 'answer' })
  await $.turn.complete({ ...END, turnId: 'a', reason: 'answer' })
  expect(await seen(false)).toMatchObject({ helpers: 0, outcome: 'answer' })
})
