// One art pixel, in cells. A cell is about 2.2 times as tall as it is wide.
export const PW = 0.32
export const PH = 0.145

export const COLORS: Record<string, string> = {
  O: '#d97757',
  K: '#1f1a17',
  Y: '#f2b632',
  G: '#2f9e5b',
  R: '#d6453d',
  F: '#ffffff',
  C: '#5fa8d3',
  E: '#7db7e8',
  P: '#7a5230',
  H: '#2c7a4b',
  D: '#c98a1b',
  M: '#c86bd6',
  // Gear: edge, case, dark, bright metal.
  x: '#8f97a2',
  X: '#5a606a',
  k: '#272a30',
  c: '#aab2bd',
  // Truck: steel light to dark, glass, trim, lamps.
  1: '#cdd3d8',
  2: '#bcc3c9',
  3: '#a4acb3',
  4: '#7f8790',
  g: '#1d2733',
  t: '#45494f',
  h: '#ffffff',
  r: '#ff3b30',
  T: '#303338',
}

const BODY = '..OOOOOOOO..'
const ARMS = 'OOOOOOOOOOOO'

/** Claude, the boss, in the bed of the truck. */
export const BOSS = {
  awake: [BODY, BODY, '..OKOOOOKO..', 'OOOKOOOOKOOO', ARMS, BODY],
  asleep: [BODY, BODY, BODY, 'OOKKOOOKKOOO', ARMS, BODY],
  sad: ['............', BODY, BODY, 'OOKKOOOKKOOO', 'OOOEOOOOOOOO', BODY],
  cheer: ['O.OOOOOOOO.O', 'O.OOOOOOOO.O', 'OOOKOOOOKOOO', '..OKOOOOKO..', BODY, BODY],
  left: ['O.OOOOOOOO..', 'O.OOOOOOOO..', 'OOOKOOOOKO..', '..OKOOOOKOOO', '..OOOOOOOOOO', BODY],
  right: ['..OOOOOOOO.O', '..OOOOOOOO.O', '..OKOOOOKOOO', 'OOOKOOOOKO..', 'OOOOOOOOOO..', BODY],
}
export const SANTA_HAT = ['.....RRR....', '...RRRRRR...', '..RRRRRR.FF.', '.FFFFFFFFFF.']

export const CREW = {
  stand: ['.OOOOOO.', '.OKOOKO.', 'OOKOOKOO', '.OOOOOO.', '.O.OO.O.'],
  stride: ['.OOOOOO.', '.OKOOKO.', 'OOKOOKOO', '.OOOOOO.', 'O..OO..O'],
  up: ['O.OOOO.O', 'OOKOOKOO', '.OKOOKO.', '.OOOOOO.', '.O.OO.O.'],
}
export const ELF_HAT = ['...GG.R.', '..GGGG..', '.GGGGGG.']
export const HARD_HAT = ['..YYYY..', 'YYYYYYYY']
/** A crab in a seat, and the same with an elf's hat. */
export const HEAD = ['.OOO.', 'OKOKO', 'OOOOO']
export const ELF_HEAD = ['...R.', '..G..', '.GGG.', 'GGGGG', ...HEAD]

/** What the extra hands carry over their heads. */
export const LOADS = [
  ['.xxxxxx.', '.xXccXx.', '.xckkcx.', '.xXccXx.', '.xxxxxx.'],
  ['........', 'cc......', 'ccXXXXXX', 'cc......', '........'],
  ['..kkkk..', '.kXXXXk.', '.kXccXk.', '.kXXXXk.', '..kkkk..'],
  ['........', '.XXXX...', '.XXXXXYY', '.XXXX...', '........'],
]

export const GEAR = {
  audio: [
    '....xxxxxxxx',
    '....xXXccXXx',
    '....xXckkcXx',
    '....xXXccXXx',
    '....xxxxxxxx',
    'ccc.xXccccXx',
    'ccc.xckkkkcx',
    'kkk.xckcckcx',
    '.x..xckcckcx',
    '.x..xckkkkcx',
    '.x..xXccccXx',
    '.x..xxxxxxxx',
    '.x..xXccccXx',
    '.x..xckkkkcx',
    '.x..xckcckcx',
    '.x..xckcckcx',
    '.x..xckkkkcx',
    '.x..xXccccXx',
    '.x..xxxxxxxx',
    '.x..xXXXXXXx',
    '.x..xxxxxxxx',
    '.x...x....x.',
    '.x...x....x.',
    'xxx..x....x.',
  ],
  video: [
    '....xxxxx...',
    '....x...x...',
    '.XXXXXXXXX..',
    '.XZXXXXXXXkk',
    '.XXXXcccXXkC',
    '.XXXcEEEcXkC',
    '.XXXXcccXXkC',
    '.XXXXXXXXXkk',
    '.XXXXXXXXX..',
    '....xxxx....',
    '.....xx.....',
    '....xxxx....',
    '.....xx.....',
    '.....xx.....',
    '.....xx.....',
    '.....xx.....',
    '....x..x....',
    '....x..x....',
    '....x..x....',
    '...x....x...',
    '...x....x...',
    '...x....x...',
    '..x......x..',
    '..x......x..',
  ],
  lighting: [
    '..XXXXXXXX..',
    '.XXZZZZZZXX.',
    'xXZZZFFZZZXx',
    'xXZZFFFFZZXx',
    'xXZZFFFFZZXx',
    'xXZZZFFZZZXx',
    'xXXZZZZZZXXx',
    'x.XXXXXXXX.x',
    'xxxxxxxxxxxx',
    '.....cc.....',
    '.....xx.....',
    '.....xx.....',
    '.....xx.....',
    '.....xx.....',
    '.....xx.....',
    '.....xx.....',
    '.....xx.....',
    '....x..x....',
    '....x..x....',
    '...x....x...',
    '...x....x...',
    '..x......x..',
    '..x......x..',
    '.x........x.',
  ],
  control: [
    'cccccccccccc',
    'cEEEEEEEEEEc',
    'cEFFEFFEFFEc',
    'cEFFEFFEFFEc',
    'cEEEEEEEEEEc',
    'cEFFFFFFEEEc',
    'cEEEEEEEEEEc',
    'cccccccccccc',
    'xkkkkkkkkkkx',
    'xXXXXXXabdXx',
    'xkkkkkkkkkkx',
    'xXXXXXXbdaXx',
    'xkkkkkkkkkkx',
    'xXXXXXXdabXx',
    'xkkkkkkkkkkx',
    'xXXXXXXabbXx',
    'xkkkkkkkkkkx',
    'xXXXXXXbadXx',
    'xkkkkkkkkkkx',
    'xXXXXXXdbaXx',
    'xkkkkkkkkkkx',
    'xxxxxxxxxxxx',
    'x..........x',
  ],
}

export const FLAG = {
  answer: ['GGGGGGGGG', 'GGGGGGGFG', 'GGGGGGFFG', 'GFGGGFFGG', 'GFFGFFGGG', 'GGFFFGGGG', 'GGGFGGGGG', 'GGGGGGGGG'],
  error: ['RRRRRRRRR', 'RFFRRRFFR', 'RRFFRFFRR', 'RRRFFFRRR', 'RRRFFFRRR', 'RRFFRFFRR', 'RFFRRRFFR', 'RRRRRRRRR'],
}

export const WRENCH = {
  up: ['CC..CC', 'CC..CC', 'CCCCCC', '..CC..', '..CC..', '..CC..'],
  down: ['......', 'CCC...', '..CCCC', '..CCCC', 'CCC...', '......'],
}
export const NOTE = ['..##', '..#.', '..#.', '###.', '###.']
export const LAMP = ['..xxx..', '.xxxxx.', '..ZZZ..']

/** Two views of a wheel half a spoke apart: seven-spoke cover, dark tyre. Half-size pixels. */
export const WHEEL = [
  [
    '.....TTTTTT.....',
    '...TTTTTTTTTT...',
    '..TTTTT333TTTT..',
    '.TTT3TT333TTTTT.',
    '.TT333T33TT33TT.',
    'TTT333T33T333TTT',
    'TTTTT3344333TTTT',
    'TT3TTT4444TTTTTT',
    'TT333344443333TT',
    'TT333TT44T3333TT',
    'TTTTTT3T33TT3TTT',
    '.TTTT33T333TTTT.',
    '.TTT333TT333TTT.',
    '..TTTT3TT3TTTT..',
    '...TTTTTTTTTT...',
    '.....TTTTTT.....',
  ],
  [
    '.....TTTTTT.....',
    '...TTTTTTTTTT...',
    '..TTTT3TT3TTTT..',
    '.TTT333TT333TTT.',
    '.TTTT333T33TTTT.',
    'TTT3TT33T3TTTTTT',
    'TT3333T44TT333TT',
    'TT333344443333TT',
    'TTTTTT4444TTT3TT',
    'TTTT3334433TTTTT',
    'TTT333T33T333TTT',
    '.TT33TT33T333TT.',
    '.TTTTT333TT3TTT.',
    '..TTTT333TTTTT..',
    '...TTTTTTTTTT...',
    '.....TTTTTT.....',
  ],
]

/** A red square of the logo, held level while it is carried. */
export const CARRIED = ['FFFFFFFF', 'FRRRRRRF', 'FRRRRRRF', 'FRRRRRRF', 'FRRRRRRF', 'FFFFFFFF']

/** The tree's lights take turns. */
export function treeArt(beat: number): string[] {
  const bulbs = ['R', 'Y', 'E']
  const bulb = (i: number) => bulbs[(i + beat) % 3] ?? 'Y'

  return [
    '.....Y.....',
    '....YYY....',
    '.....H.....',
    '....HHH....',
    `...H${bulb(0)}HHH...`,
    '..HHHHHHH..',
    '....HHH....',
    `...HHH${bulb(1)}H...`,
    `..H${bulb(2)}HHHHH..`,
    '.HHHHHHHHH.',
    '...HHHHH...',
    `..HH${bulb(1)}HH${bulb(0)}H..`,
    '.HHHHHHHHH.',
    `HH${bulb(0)}HHH${bulb(2)}HHHH`,
    '....PPP....',
    '....PPP....',
  ]
}

const FONT: Record<string, readonly string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  C: ['###', '#..', '#..', '#..', '###'],
  E: ['###', '#..', '##.', '#..', '###'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['#', '#', '#', '#', '#'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['###', '#..', '###', '..#', '###'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
}

/** A red ribbon with white words. */
export function ribbonArt(words: string): string[] {
  const lines = [0, 1, 2, 3, 4].map(y =>
    [...words].map(ch => FONT[ch]?.[y] ?? '..').join('.'),
  )
  const width = (lines[0]?.length ?? 0) + 6
  const plain = 'R'.repeat(width)
  const inked = lines.map(l => `RRR${l.replaceAll('#', 'F').replaceAll('.', 'R')}RRR`)
  const all = [plain, ...inked, plain]

  // Notched ends.
  return all.map((l, y) => {
    const cut = Math.max(0, 2 - Math.abs(y - 3))
    return '.'.repeat(cut) + l.slice(cut, width - cut) + '.'.repeat(cut)
  })
}
