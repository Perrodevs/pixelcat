import { forecast, stage, trait, type Life } from './life'
import { items, type Accessory } from './boutique'
export type Pose = 'idle' | 'walk' | 'eat' | 'sleep' | 'play' | 'pet' | 'wake'

type Brush = (x: number, y: number, w: number, h: number, color: string) => void

const sprite = [
  '...kk................kk...',
  '..kddk..............kddk..',
  '..kdppk............kppdk..',
  '..kdppdkkkkkkkkkkkkdppdk..',
  '..kddddddddddddddddddddk..',
  '.kdddddhhhhhhhhhhhddddddk.',
  '.kdddhdddddddddddddhddddk.',
  'kddddddddddddddddddddddddk',
  'kddddddddddddddddddddddddk',
  'kddddddddddddddddddddddddk',
  'kddddddddddppddddddddddddk',
  '.kdddddddddkkdddddddddddk.',
  '.kddddddddkddkddddddddddk.',
  '..kkddddddddddddddddddkk..',
  '....kkkkkkkkkkkkkkkkkk....',
]

function catFrame(
  rect: Brush,
  x: number,
  y: number,
  pose: Pose,
  frame: number,
  drift: number,
  wearing: Accessory | null,
) {
  const ink = '#100d1c',
    coat = '#211c30',
    light = '#352c48'
  const asleep = pose === 'sleep',
    eating = pose === 'eat',
    walking = pose === 'walk'
  const tailY = y + 1 + (frame % 3)
  rect(x + 16, y + 8, 16, 10, ink)
  rect(x + 20, y + 9, 11, 7, coat)
  rect(x + 20, y + 9, 10, 2, light)
  rect(x + 29, tailY, 5, y + 13 - tailY, ink)
  rect(x + 30, tailY + 1, 3, 6, light)
  rect(x + 27, tailY - 2, 5, 4, ink)
  rect(x + 28, tailY - 1, 3, 2, coat)

  const legShift = walking ? frame % 2 : 0
  for (const [i, foot] of [5, 12, 23, 28].entries()) {
    rect(x + foot + (i % 2 ? legShift : -legShift), y + 14, 4, asleep ? 3 : 6 - ((i + legShift) % 2), ink)
  }

  const headY = y + (eating ? 4 + (frame % 2) : asleep ? 2 : 0)
  const colors: Record<string, string> = { k: ink, d: coat, p: '#d785ac', h: light }
  sprite.forEach((row, j) =>
    [...row].forEach((pixel, i) => {
      if (colors[pixel]) rect(x + i, headY + j, 1, 1, colors[pixel])
    }),
  )

  const item = items.find((i) => i.id === wearing)
  if (item) {
    const left = x + (wearing === 'bow' ? 15 : 8)
    const top = headY + (wearing === 'bow' ? -1 : -3)
    item.pixels.forEach((row, j) =>
      [...row].forEach((pixel, i) => {
        if (pixel !== '.') rect(left + i, top + j, 1, 1, item.colors[Number(pixel) - 1])
      }),
    )
  }

  const blink = drift > 0 && drift % 53 > 49
  for (const eye of [6, 17]) {
    if (asleep || eating || blink || pose === 'pet') {
      rect(x + eye, headY + 8, 3, 1, '#e8bcf4')
      if (pose === 'pet') rect(x + eye + 1, headY + 7, 1, 1, '#e8bcf4')
    } else {
      rect(x + eye, headY + 7, 3, 4, '#efc7fa')
      rect(x + eye + 1, headY + 8, 2, 2, '#7e519e')
      rect(x + eye, headY + 7, 1, 1, '#fff3ff')
    }
  }
  for (const cheek of [3, 21]) rect(x + cheek, headY + 11, 2, 1, '#a7618b')
}

export function drawRoom(
  ctx: CanvasRenderingContext2D,
  night: boolean,
  pose: Pose,
  elapsed: number,
  time: number,
  reduced: boolean,
  wearing: Accessory | null,
) {
  const r: Brush = (x, y, w, h, color) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  const edge = '#2c203c',
    wood = night ? '#714953' : '#9b625d',
    darkWood = night ? '#4d344e' : '#694451'
  const glow = night ? '#ffd39a' : '#fff0bf'
  const frame = reduced ? 0 : Math.floor(time / 115)

  // Wallpaper, wainscoting, and offset floorboards.
  r(0, 0, 256, 144, night ? '#514467' : '#9a729b')
  for (let x = 4; x < 256; x += 13) {
    r(x, 0, 1, 99, night ? '#5b4b71' : '#a67ca7')
    for (let y = x % 2 ? 6 : 18; y < 92; y += 23) {
      r(x + 5, y, 1, 3, night ? '#736087' : '#c095bb')
      r(x + 4, y + 1, 3, 1, night ? '#736087' : '#c095bb')
    }
  }
  r(0, 84, 256, 12, night ? '#45354f' : '#855862')
  r(0, 84, 256, 2, night ? '#876582' : '#bf8b8e')
  r(0, 95, 256, 49, wood)
  for (let y = 97; y < 144; y += 8) {
    r(0, y, 256, 1, darkWood)
    for (let x = (y % 3) * 22 - 12; x < 256; x += 57) {
      r(x, y, 1, 8, darkWood)
      r(x + 11, y + 4, 12, 1, night ? '#81545f' : '#ad756d')
    }
  }

  // Window and distant skyline.
  r(94, 14, 68, 58, edge)
  r(97, 17, 62, 52, '#aa798c')
  r(101, 20, 54, 45, night ? '#322953' : '#9ac0d9')
  const cloud = night ? '#534673' : '#e3d7e7'
  for (const [x, y] of [
    [106, 32],
    [136, 46],
  ]) {
    r(x, y, 15, 3, cloud)
    r(x + 3, y - 2, 8, 3, cloud)
  }
  r(134, 25, 10, 10, glow)
  r(132, 27, 14, 6, glow)
  if (night) {
    r(139, 24, 7, 7, '#322953')
    for (const [x, y] of [
      [105, 24],
      [114, 40],
      [126, 35],
      [149, 38],
      [146, 22],
      [108, 49],
    ]) {
      r(x, y, 1, 1, '#dfc1f4')
    }
  }
  for (let x = 101; x < 155; x += 6) {
    const height = 3 + ((x * 13) % 11)
    r(x, 65 - height, 5, height, night ? '#67608e' : '#827fa7')
  }
  r(126, 18, 3, 50, '#b98394')
  r(98, 42, 60, 3, '#b98394')
  r(91, 68, 74, 4, edge)
  r(92, 68, 72, 2, '#cb98a4')
  for (const x of [89, 154]) {
    r(x, 13, 13, 5, '#dfadbb')
    r(x + 1, 18, 10, 28, '#b77a9c')
    r(x + 2, 19, 2, 24, '#e4afbd')
    r(x + 6, 18, 2, 26, '#d18ca9')
    r(x + 1, 40, 10, 2, '#f4c0ad')
  }
  r(85, 11, 86, 2, '#48304d')
  r(84, 10, 3, 4, '#d7a4a4')
  r(170, 10, 3, 4, '#d7a4a4')

  // Framed print and shelf with books, planter, and trailing leaves.
  r(30, 24, 30, 25, edge)
  r(32, 26, 26, 21, '#c08793')
  r(35, 29, 20, 15, '#ecd0ba')
  r(43, 31, 4, 11, '#a2709c')
  r(39, 34, 12, 4, '#a2709c')
  r(44, 35, 2, 2, '#ffe1ab')
  r(192, 43, 47, 5, edge)
  r(191, 42, 49, 2, '#bc8590')
  for (const [x, h, c] of [
    [196, 11, '#ebb097'],
    [201, 14, '#a993cb'],
    [207, 10, '#e9bd99'],
  ] as const) {
    r(x, 42 - h, 4, h, c)
    r(x, 39, 4, 1, '#fff0cb')
  }
  r(222, 34, 10, 8, '#d08d93')
  r(221, 33, 12, 3, '#f2b8a5')
  r(226, 24, 2, 9, '#94b5a3')
  r(222, 25, 4, 3, '#a6c5a4')
  r(228, 22, 4, 4, '#a6c5a4')
  r(232, 29, 3, 4, '#7d9e92')
  r(235, 32, 2, 14, '#7d9e92')
  r(237, 37, 3, 3, '#a6c5a4')

  // Bed, cushion, blanket, and lamp.
  r(19, 86, 50, 32, edge)
  r(22, 87, 44, 25, '#a65f83')
  r(22, 89, 41, 12, '#df9fba')
  r(26, 88, 22, 8, '#f4c6cb')
  r(29, 88, 16, 2, '#ffe0dd')
  r(23, 101, 43, 8, '#c783ab')
  r(24, 109, 42, 3, '#ad618f')
  r(24, 114, 4, 5, darkWood)
  r(60, 114, 4, 5, darkWood)
  r(69, 75, 15, 19, darkWood)
  r(68, 73, 17, 3, '#b68282')
  r(73, 70, 7, 3, '#d9979c')
  r(76, 61, 2, 10, '#eab3a6')
  r(72, 54, 10, 6, '#eebb8d')
  r(70, 57, 14, 5, glow)
  r(69, 62, 16, 1, '#b06e77')

  // Stepped rug and play objects.
  r(86, 109, 87, 25, '#62436e')
  r(82, 113, 95, 17, '#62436e')
  r(87, 111, 85, 21, '#b480ac')
  r(84, 115, 91, 13, '#b480ac')
  r(90, 114, 79, 15, '#c691ba')
  for (let x = 94; x < 166; x += 12) {
    r(x, 116, 2, 1, '#e1aed0')
    r(x + 4, 127, 3, 1, '#a3729f')
  }
  r(188, 102, 26, 3, darkWood)
  r(188, 102, 25, 2, '#f8c1ba')
  r(190, 104, 21, 4, '#d28a9d')
  for (const x of [191, 197, 201, 206]) r(x, 101, 3, 1, '#ae6f57')

  const bounce = pose === 'play' && !reduced ? Math.round(Math.abs(Math.sin(elapsed / 170)) * 9) : 0
  const ball = 181 + (pose === 'play' && !reduced ? Math.round(Math.sin(elapsed / 260) * 13) : 0)
  r(ball, 118 - bounce, 7, 8, '#855f9d')
  r(ball + 1, 117 - bounce, 5, 8, '#ac8bcb')
  r(ball + 1, 119 - bounce, 4, 1, '#e5b8dc')
  r(ball + 3, 122 - bounce, 4, 1, '#d5a6cb')

  // Action poses share the same original sprite and move on the pixel grid.
  let x = 112,
    y = 98
  let renderedPose = pose
  if (pose === 'sleep') {
    x = 28
    y = 85
  } else if (pose === 'eat' || pose === 'wake') {
    const trip = reduced ? 1 : Math.min(elapsed / 475, 1, Math.max(0, (2200 - elapsed) / 450))
    x = pose === 'eat' ? 112 + 94 * trip : 112 - 84 * (reduced ? 0 : 1 - Math.min(elapsed / 650, 1))
    y = pose === 'eat' ? 98 - 9 * trip : 98 - (13 * (112 - x)) / 84
    if ((pose === 'eat' && trip < 1) || (pose === 'wake' && elapsed < 650)) renderedPose = 'walk'
  } else if (pose === 'play') {
    x = 112 + (reduced ? 23 : Math.sin(Math.min(elapsed / 1900, 1) * Math.PI) * 31)
    y -= bounce
  } else if (pose === 'walk') {
    x += reduced ? 0 : Math.sin(Math.min(elapsed / 2100, 1) * Math.PI * 2) * 16
  }
  r(x + 1, pose === 'play' ? 117 : y + 19, 31, 2, '#674867')
  catFrame(r, x, y, renderedPose, frame, reduced ? 0 : Math.floor(time / 90), wearing)

  if (pose === 'pet' || pose === 'play' || pose === 'sleep') {
    const drift = reduced ? 0 : Math.floor(time / 135) % 7
    for (let i = 0; i < 2; i++) {
      const px = x + 8 + i * 18
      const py = y - 8 - ((drift + i * 3) % 7)
      if (pose === 'pet') {
        r(px, py, 2, 3, '#ffaccb')
        r(px + 3, py, 2, 3, '#ffaccb')
        r(px + 1, py + 2, 3, 2, '#ffaccb')
        r(px + 2, py + 4, 1, 1, '#ffaccb')
      } else if (pose === 'sleep') {
        r(px, py, 4, 1, '#ead0ef')
        r(px + 1, py + 1, 2, 1, '#ead0ef')
        r(px, py + 2, 4, 1, '#ead0ef')
      } else {
        r(px + 1, py, 1, 3, '#ffe3aa')
        r(px, py + 1, 3, 1, '#ffe3aa')
      }
    }
  }
}

// A low-resolution, four-tone display. The room and the pocket view share sprites.
export function drawPocket(
  ctx: CanvasRenderingContext2D,
  night: boolean,
  pose: Pose,
  elapsed: number,
  time: number,
  reduced: boolean,
  wearing: Accessory | null,
  life: Life,
  pointer: number,
) {
  const ink = '#253e32',
    mid = '#597450',
    faint = '#91ac72',
    paper = '#c6d994'
  let sx = 1,
    sy = 1,
    ox = 0,
    oy = 0
  const r: Brush = (x, y, w, h, color) => {
    ctx.fillStyle = color
    const px = Math.round(x * sx + ox),
      py = Math.round(y * sy + oy)
    ctx.fillRect(
      px,
      py,
      Math.max(1, Math.round((x + w) * sx + ox) - px),
      Math.max(1, Math.round((y + h) * sy + oy) - py),
    )
  }
  const frame = reduced ? 0 : Math.floor(time / 150)
  r(0, 0, 104, 60, paper)
  const glyph = (x: number, y: number, rows: string[], color: string) =>
    rows.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v === '#') r(x + i, y + j, 1, 1, color)
      }),
    )
  glyph(
    82,
    4,
    night
      ? ['...###', '..###', '.###', '####', '####', '#####', '.#####..##', '..#######', '...#####']
      : ['....#', '.#.....#', '...###', '..#####', '#.#####.#', '..#####', '...###', '.#.....#', '....#'],
    mid,
  )
  for (const [x, y] of [
    [7, 14],
    [27, 5],
    [66, 10],
    [94, 23],
    [22, 27],
    [74, 32],
  ]) {
    if (night) {
      r(x, y, 1, 1, mid)
      if ((frame + x) % 12 < 8) {
        r(x - 1, y, 3, 1, mid)
        r(x, y - 1, 1, 3, mid)
      }
    }
  }
  if (!night)
    for (const x of [6, 56]) glyph(x, 7, ['....####', '..########', '.###########', '#############'], faint)
  for (const x of [0, 84]) {
    for (let i = 0; i < 20; i += 7) {
      r(x + i, 34, 4, 12, faint)
      r(x + i + 1, 33, 2, 2, faint)
    }
    r(x, 38, 20, 2, faint)
  }
  r(0, 46, 104, 1, mid)
  for (let x = 0; x < 104; x += 4) r(x, 48, 1, 1, faint)
  for (const x of [6, 16, 82, 92]) {
    glyph(x, 39, ['..##', '.####', '..##', '...#', '.#.#.#', '..###', '...#'], mid)
  }
  for (const x of [3, 22, 67, 94]) glyph(x, 52, ['#.#.#', '.###'], faint)
  const age = stage(life),
    personality = trait(life),
    env = forecast(life, Date.now())
  const t = reduced ? 0 : Math.floor(time / 180)
  const motion = pose === 'idle' && !reduced
  const beat = Math.floor(t / 15) % 12
  const approach = motion && (beat === 4 || (personality === 1 && pointer !== 52))
  const chase = motion && (beat === 5 || (personality === 2 && beat === 8))
  const rest = pose === 'sleep' || (motion && personality === 3 && beat === 7)
  const wash = motion && beat === 1,
    stretch = motion && beat === 2,
    scratch = motion && beat === 3
  const catX = motion && pointer !== 52 && personality !== 4 ? Math.round((pointer - 52) * 0.4) : 0
  if (env.weather !== 1)
    for (let i = 0; i < 18; i++) {
      const py = (i * 17 + t * (env.weather === 2 ? 3 : 1)) % 46
      r((i * 31 + Math.floor(py / 4)) % 104, py, 1, env.weather === 2 ? 3 : 1, faint)
    }
  if (life.auto && env.twilight) for (let j = 0; j < 4; j++) r(0, 1 + 3 * j, 104, 1, faint)
  const ornaments = [
    ['..#..', '#.#.#', '.###.', '#.#.#', '..#..'],
    ['.#.#.', '#####', '.###.', '..#..'],
    ['..#..', '.###.', '#####', '.###.', '..#..'],
    ['.#.#.', '#####', '#.#.#', '#####', '.###.'],
  ]
  glyph(4, 4, ornaments[env.season], mid)
  if (env.birthday) glyph(12, 5, ['.#.#.#.', '.#.#.#.', '#######', '#.#.#.#', '#######'], ink)
  if (chase) glyph(26 + (t % 15) * 3, 16 + (t % 3), ['##.##', '#####', '.#.#.'], ink)
  if (pose === 'walk' || (motion && beat === 6))
    for (let j = 0; j < 4; j++) glyph(22 + j * 12, 51 + (j % 2) * 3, ['#.#', '.#.'], mid)
  const phase = reduced ? 0 : Math.sin(elapsed / 250)
  const x =
    35 +
    (chase ? (t % 15) * 3 - 20 : catX) +
    Math.round(phase * (pose === 'walk' ? 10 : pose === 'play' ? 6 : 0))
  const y = 26 - (pose === 'play' ? Math.round(Math.abs(phase) * 7) : 0) + (pose === 'sleep' ? 2 : 0)
  r(x + 2, 47, 30, 2, faint)
  const palette: Record<string, string> = {
    '#100d1c': ink,
    '#211c30': ink,
    '#352c48': mid,
    '#7e519e': ink,
    '#a7618b': mid,
    '#d785ac': faint,
  }
  const scale = approach ? 1.33 : age === 1 ? 0.85 : age === 2 ? 0.94 : 1
  const bob = reduced
    ? 0
    : Math.round(
        Math.sin((t * (life.pet + 1)) / 4) * (life.pet === 2 || life.pet === 4 || life.pet === 6 ? 3 : 1),
      )
  sx = scale * (stretch ? 1.23 : 1)
  sy = scale * (stretch || (rest && t % 10 < 5) ? 0.85 : 1)
  ox = x + 17 * (1 - sx)
  oy = y + 20 * (1 - sy) + bob
  if (life.pet === 1 || life.pet === 2 || life.pet === 6) palette['#211c30'] = life.pet === 1 ? mid : paper
  if (life.pet === 3 || life.pet === 2 || life.pet === 6) palette['#352c48'] = faint
  if (life.pet === 4 || life.pet === 6)
    for (const dx of [-5, 30]) glyph(dx, 6, ['##..##', '########', '.######', '..####'], mid)
  catFrame(
    (a, b, w, h, c) =>
      r(a, b, w, h, palette[c] ?? (c === items.find((i) => i.id === wearing)?.colors[1] ? mid : paper)),
    0,
    0,
    rest ? 'sleep' : wash ? 'pet' : pose,
    frame,
    frame,
    wearing,
  )
  if (life.pet === 1) for (let j = 0; j < 3; j++) r(9 + j * 3, 4, 1, 3, ink)
  if (life.pet === 3) {
    r(24, -3, 1, 5, ink)
    r(23, -4, 3, 3, mid)
    glyph(24, 10, ['.#.', '###', '.#.'], paper)
  }
  if (life.pet === 5) glyph(22, 10, ['#.#.#', '#####', '#.#.#'], paper)
  if (life.pet === 2) glyph(21, 16, ['#.#.#', '.#.#.'], paper)
  if (life.pet === 6) glyph(15, 0, ['..###..', '.#####.', '#######'], faint)
  if (life.pet > 0 && !reduced) {
    const sparkle = (t + life.pet) % 12
    if (life.pet === 1) r(28, 3 + (sparkle % 3), 2, 2, faint)
    if (life.pet === 2) r(-4, 18 - sparkle, 2, 2, mid)
    if (life.pet === 3) glyph(24 + sparkle, -3, ['.#.', '###', '.#.'], mid)
    if (life.pet === 4) for (const dx of [-6, 32]) r(dx, 4 + (sparkle % 4), 5, 2, mid)
    if (life.pet === 5) glyph(29, 8 + (sparkle % 4), ['#.#', '.#.', '#.#'], paper)
    if (life.pet === 6) r(33 - sparkle, 3, 6, 2, faint)
  }
  if (age === 3)
    glyph(
      10,
      14,
      [
        ['#####', '..#..'],
        ['##.##', '.###.'],
        ['..##.', '.##..'],
        ['####.', '..##.'],
        ['#...#', '.#.#.'],
        ['..#..', '#####'],
      ][personality],
      faint,
    )
  if (age === 4) for (const dx of [1, 18]) r(dx, 11, 6, 1, paper)
  if (wash || scratch) r(scratch ? 1 : 10, (scratch ? 4 : 11) + (t % 3), 4, 5, mid)
  if (motion && beat === 9) r(11, 11, 3, (t % 4) + 1, paper)
  if (motion && beat === 10) for (const dx of [6, 17]) r(dx, 7, 3, 3, paper)
  if (motion && personality === 0 && beat === 7) glyph(-7, 2, ['...##', '###.#', '...##'], ink)
  if (rest && t % 12 < 7) glyph(27, -5, ['.##.##', '#######', '.#####', '..###.', '...#..'], mid)
  sx = sy = 1
  ox = oy = 0
  if (pose === 'sleep') glyph(65, 17, ['#####', '...#.', '..#..', '.#...', '#####'], ink)
  else if (pose === 'eat') glyph(27, 42, ['..#.#.#', '#########', '.#######', '..#####'], ink)
  else if (pose === 'play')
    glyph(23, 40 - Math.floor(Math.abs(phase) * 14), ['.###', '##.##', '#.#.#', '##.##', '.###'], ink)
  else if (!rest && !chase)
    glyph(
      48,
      pose === 'pet' ? 6 : 10 + (Math.floor(frame / 5) % 2),
      ['.##.##', '#######', '#######', '.#####', '..###', '...#'],
      pose === 'pet' ? ink : mid,
    )
}
