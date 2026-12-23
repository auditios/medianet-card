import type { Trade } from '../types'

/**
 * The team as medianetav.com/about lists it. Its page names an office for the
 * people at `stow` and `rochester`; everyone else works on the job in between.
 * To move someone, change `post`: each desk and each field spot holds one. They
 * climb out of the truck in this order, those with the longest way to go first,
 * so that nobody runs past anyone who is already in place.
 */
export type Post =
  | { at: 'stow' | 'rochester'; floor: 0 | 1; desk: 0 | 1 }
  | { at: 'field'; spot: number }
  | { at: 'lift' }
  | { at: 'truck' }

export type Person = {
  name: string
  post: Post
  /** The tool calls that set this one to work. */
  trade?: Trade
  /** Carries something across to the other side while Claude works. */
  isRunner?: boolean
  hat: 'elf' | 'phones' | 'santa'
  /** What they work with, in two frames. */
  prop?: readonly [readonly string[], readonly string[]]
}

const swap = (art: readonly string[], rows: Record<number, string>) =>
  art.map((row, y) => rows[y] ?? row)
const frames = (art: readonly string[], rows: Record<number, string>) =>
  [art, swap(art, rows)] as const

export const TEAM: readonly Person[] = [
  {
    // Office Manager, with her green thumb: a plant and a mug.
    name: 'Katie',
    post: { at: 'stow', floor: 1, desk: 0 },
    hat: 'elf',
    prop: frames(
      ['.GG.GG...', 'GGGGGGG..', '.GGGGG...', '...G..FF.', '.RRRRRFFF', 'PPPPPPPPP', 'P.......P', 'P.......P'],
      { 0: 'GG.GG....', 2: '.GGGGG.F.' },
    ),
  },
  {
    // Business Operations Coordinator: files and papers.
    name: 'Alicia',
    post: { at: 'stow', floor: 1, desk: 1 },
    hat: 'elf',
    prop: frames(
      ['.........', '......FFF', 'YYYY..FxF', 'YFFY..FFF', 'YYYY..FxF', 'PPPPPPPPP', 'P.......P', 'P.......P'],
      { 0: '......FFF', 1: '......FxF', 2: 'YYYY..FFF' },
    ),
  },
  {
    // Installation Technician, the cable wrangler: a rack, half wired.
    name: 'Jared',
    post: { at: 'stow', floor: 0, desk: 0 },
    isRunner: true,
    hat: 'elf',
    prop: frames(
      ['..xxxxxxx', '..xkGkYkx', 'CCxXXXXXx', 'C.xkYkGkx', 'C.xXXXXXx', 'CCxkGkGkx', '.CxXXXXXx', 'CCxxxxxxx'],
      { 1: '..xkYkGkx', 5: 'CCxkGkYkx' },
    ),
  },
  {
    // Director of Operations, for both offices: the list, and the road.
    name: 'Heather',
    post: { at: 'stow', floor: 0, desk: 1 },
    isRunner: true,
    hat: 'elf',
    prop: frames(
      ['.PPPPPPP.', '.PGFxxxP.', '.PFFFFFP.', '.PGFxxxP.', '.PFFFFFP.', '.PRFxxxP.', '.PPPPPPP.', '.........'],
      { 5: '.PGFxxxP.' },
    ),
  },
  {
    // AVL-C Senior Engineer: programs the control system.
    name: 'John',
    post: { at: 'field', spot: 0 },
    trade: 'control',
    hat: 'elf',
    prop: frames(
      ['XXXXXXXXX', 'XkkkkkkkX', 'XkGkkkGkX', 'XGkkFkkGX', 'XkGkkkGkX', 'XkkkkkkkX', 'ccccccccc', 'X.......X'],
      { 2: 'XkEkkkEkX', 3: 'XEkFkFkEX', 4: 'XkEkkkEkX' },
    ),
  },
  {
    // Installation Technician, the one for networks: a switch and its cables.
    name: 'Tim',
    post: { at: 'field', spot: 1 },
    hat: 'elf',
    prop: frames(
      ['xxxxxxxxx', 'xGkGkYkGx', 'xxxxxxxxx', 'xkCkYkGkx', 'xxxCxYxGx', '...C.Y.G.', '.CCC.Y.GG', '.....YYY.'],
      { 1: 'xYkGkGkYx' },
    ),
  },
  {
    // Installation Technician: a projector and its screen.
    name: 'Griffin',
    post: { at: 'field', spot: 2 },
    trade: 'video',
    hat: 'elf',
    prop: frames(
      ['....xxxxx', '....xEEYx', 'XXXYxEEEx', 'XFXYxGEGx', 'XXX.xGGGx', '.x..xxxxx', '.x....x..', 'x.x...x..'],
      { 1: '....xMMMx', 2: 'XXXYxMFMx', 3: 'XEXYxMFMx', 4: 'XXX.xMMMx' },
    ),
  },
  {
    // Project Manager of Awesomeness: a board with a gold star.
    name: 'Dave',
    post: { at: 'field', spot: 3 },
    hat: 'elf',
    prop: frames(
      ['xxxxxxxxx', 'xFFFYFFFx', 'xFYYYYYFx', 'xFFYYYFFx', 'xFFYFYFFx', 'xxxxxxxxx', '..x...x..', '..x...x..'],
      { 1: 'xFFFFFFGx', 2: 'xFFFFFGFx', 3: 'xFGFFGFFx', 4: 'xFFGGFFFx' },
    ),
  },
  {
    // System and Sales Associate: talks with the client.
    name: 'Jordan',
    post: { at: 'field', spot: 4 },
    hat: 'elf',
    prop: frames(
      ['FFFFFFFFF', 'FFRRFRRFF', 'FFRRRRRFF', 'FFFRRRFFF', 'FFFFRFFFF', 'FFFFFFFFF', '.FF......', 'F........'],
      { 1: 'FFFFFFFFF', 2: 'FXFFXFFXF', 3: 'FXFFXFFXF', 4: 'FFFFFFFFF' },
    ),
  },
  {
    // Field Technician, at home up high: a stage light on the lift.
    name: 'Dominic',
    post: { at: 'lift' },
    trade: 'lighting',
    hat: 'elf',
    prop: frames(
      ['.XXXXXX..', 'XYYYYYYX.', 'XYFFFFYX.', 'XYFFFFYX.', 'XYYYYYYX.', '.XXXXXX..', '...xx....', '..xxxx...'],
      { 1: 'XMMMMMMX.', 2: 'XMFFFFMX.', 3: 'XMFFFFMX.', 4: 'XMMMMMMX.' },
    ),
  },
  {
    // Office Administrator, orders and clients: a telephone, a parcel under the desk.
    name: 'Naivi',
    post: { at: 'rochester', floor: 1, desk: 1 },
    hat: 'elf',
    prop: frames(
      ['.RRRRRRR.', 'RRRRRRRRR', 'RR.RRR.RR', '..RFkFR..', '.RRkFkRR.', 'PPPPPPPPP', 'P..DYD..P', 'P..DYD..P'],
      { 0: 'RRRRRRR..', 1: 'RR...RR..', 2: '...RRR...' },
    ),
  },
  {
    // General Manager, sales and design: a drawing on the table.
    name: 'Jim',
    post: { at: 'rochester', floor: 1, desk: 0 },
    hat: 'elf',
    prop: frames(
      ['BBBBBBBBB', 'BFFFFBBBB', 'BFBBFFFFB', 'BFBBFBBFB', 'BFFFFFFFB', 'BBBBBBBBB', '.P.....P.', '.P.....P.'],
      { 1: 'BFFFFBYBB', 2: 'BFBBFYFFB' },
    ),
  },
  {
    // AVL Installation Technician, the one for audio: a mixer and a speaker.
    name: 'Max',
    post: { at: 'rochester', floor: 0, desk: 1 },
    trade: 'audio',
    hat: 'phones',
    prop: frames(
      ['.....xxxx', '.....xccx', '.....xxxx', 'kFkFkxkkx', 'FkFkFxkkx', 'XXXXXxkkx', 'X...Xxkkx', 'X...Xxxxx'],
      { 3: 'FkkFFxkkx', 4: 'kFFkkxkkx' },
    ),
  },
  {
    // Project Manager, installs and service calls: the schedule.
    name: 'Ron',
    post: { at: 'rochester', floor: 0, desk: 0 },
    hat: 'elf',
    prop: frames(
      ['xxxxxxxxx', 'xGGFYYFCx', 'xFFFFFFFx', 'xCFRRFGGx', 'xFFFFFFFx', 'xYYFCFRRx', 'xxxxxxxxx', '.........'],
      { 3: 'xCFGGFGGx', 5: 'xYYFCFYYx' },
    ),
  },
  // Owner: drives them all there, then leads from the truck.
  { name: 'Zac', post: { at: 'truck' }, hat: 'santa' },
]

export const ZAC = TEAM.findIndex(p => p.post.at === 'truck')
/** Who throws the logo's red squares: whoever is on spots 0 to 3. */
export const TOSSERS = TEAM.flatMap((p, i) => (p.post.at === 'field' && p.post.spot < 4 ? [i] : []))
/** Who answers for each trade. */
export const whoRuns = (trade: Trade) => TEAM.findIndex(p => p.trade === trade)
/** Those with no office to go home to wait in the warm truck. */
export const sleepsInTruck = (i: number) => {
  const at = TEAM[i]?.post.at
  return at === 'field' || at === 'lift'
}
