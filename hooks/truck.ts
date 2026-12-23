// The side of a Cybertruck, sampled from an orthographic render of
// the 279,953-vertex model: 104 pixels long, 32 high, one pixel is 5.5 cm and half a pixel
// of the rest of the art.
// 1 to 4 steel from light to dark, g glass, t trim, h front lamps, r tail lamp.

export const TRUCK = [
  '.....................................................1111111111.........................................',
  '............................................1111111111111ggggg1111g.....................................',
  '......................................1111111111ggggggttggggggggg1111g..................................',
  '...............................111111121ggggggggggggggtttggggggggggg1111g...............................',
  '.........................1111111111111ttggggggggggggggtttgggggggggggggg1111gg...........................',
  '..................11111111111111111111ttggggggggggggggtttggggggggggggggggg2111gt........................',
  '............11111111111111111111111111ttggggggggggggggtttgggggggggggggggtgggg2111gt.....................',
  '.....111111111111111111111111111111111ttggggggggggggggtttggggggggggggggtttgggggg211ggt..................',
  '.r11111111111111111111111111111111111233333333343gggggtttggggggggggggggttttggggggg2211ggt...............',
  '.r11111111111111111111111111111111111211111111111111111333333333344gggtttttgggggggggg2222gg.............',
  '.r11111111111111111111111111111111111211111111111111111121111111111111112213333343gggggg2224t...........',
  '.1111111111111111111111111111111111112111111111111111111322222222211111111112222222222222211134t........',
  '.111111111111111111111111111111111111222222222222222222232222222222222222222222222222222222211124tt.....',
  '.11111111111111ttttttttttttt1111111112222222222222222222322222222222222222222222222222222222222222ggtt..',
  '.1111111111111ttttttttttttttt1111111122222222222222222223222222222222222222232222ttttttttttttt22hhhhhhh.',
  '.111111111111tttttttttttttttt1111111122222222222222222223333333222222222222232222tttttttttttttt2hhhhhhh.',
  '.111111111111ttttttttttttttttt11111112333333333333333333333333333333333333333222tttttttttttttttt22ttttt.',
  '.11111111111ttttttttttttttttttt1111112333333333333333333333333333333333333333222tttttttttttttttt22ttttt.',
  '..111111111tttttttttttttttttttt111111233333333333333333333333333333333333333322tttttttttttttttttt2ttttt.',
  '..11111111tttttttttttttttttttttt1111123333333333333333334333333333333333333332ttttttttttttttttttttttttt.',
  '...tttttttttttttttttttttttttttttt111123333333333333333334333333333333333333332tttttttttttttttttttggghht.',
  'ttttttttttttttttttttttttttttttttt33334333333333333333333433333333333333333333ttttttttttttttttttttttthhtt',
  'ttttttttttttttttttttttttttttttttt44444444444444444444444444444444444444444444ttttttttttttttttttttttttttt',
  'tttttttttttttttttttttttttttttttttt4444444444444444444444444444444444444444444ttttttttttttttttttttttttt..',
  '.ttttttttttttttttttttttttttttttttt444444444444444444444444444444444444444444tttttttttttttttttttttttttt..',
  '.ttttttttttttttttttttttttttttttttttttttttttttttt2222222222222233333333333333tttttttttttttttttttttttttt..',
  '...tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt...',
  '........tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt......',
  '...............ttttttttttttt...tt............................................t...tttttttttttttt.........',
  '...............tttttttttttt.......................................................tttttttttttt..........',
  '.................ttttttttt.........................................................tttttttttt...........',
  '..................tttttt.............................................................tttttt.............',
]

/** Wheel centres and radius in the same pixels, from the model's own numbers. */
export const WHEELS = { x: [21.2, 87.9], y: 24, radius: 8 } as const
