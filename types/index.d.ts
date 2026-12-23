/** The four trades, in the order of the four red squares of the logo. */
export type Trade = 'audio' | 'video' | 'lighting' | 'control'

/** What the crew acts out. Counters only go up, so the drawing can spot news. */
export type CardSignals = {
  calls: Record<Trade, number>
  errors: number
  /** The trade whose gear the last failed tool call hit. */
  faulty: Trade
  /** Ids of the subagents at work. */
  agents: string[]
  /** How the last main turn ended; null while one runs or after a stop. */
  outcome: 'answer' | 'error' | null
  /** Goes up each time the arrival should play again. */
  replays: number
}

declare module 'claude-code' {
  interface PluginState {
    'medianet-card': { signals: Shaped<CardSignals> }
  }
}
