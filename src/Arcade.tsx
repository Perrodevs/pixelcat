import { useState, useEffect, useRef, useImperativeHandle, type Ref } from 'react'

export type Pad = { next: (step: number) => void; ok: () => void; back: () => void }
export const titles = ['Atrapa peces', 'Caza ratones', 'Salta cajas', 'Memoria', 'Pesca nocturna']
const guides = [
  'Mueve la cesta con ▶',
  'Elige el ratón y pulsa OK',
  'Salta con OK al acercarte',
  'Repite con ▶ y OK',
  'Pulsa OK al picar',
]
const symbols = ['★', '♥', '◆']
const patterns = [
  ['....###..#', '..###.####', '##########', '..######.#', '....###..#'],
  ['.##..##.', '########', '.#.##.#.', '..####..', '...##...'],
  ['#.....#', '#######', '#.###.#', '#######', '.#...#.'],
  ['#######', '#....##', '#...#.#', '#..#..#', '#.#...#', '##....#', '#######'],
  ['#.......#', '#########', '.#######.', '..#####..'],
]
function Sprite({ id, x, y }: { id: number; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {patterns[id].flatMap((r, j) =>
        [...r].map((c, i) => (c === '#' ? <rect key={i + 12 * j} x={i} y={j} width="1" height="1" /> : null)),
      )}
    </g>
  )
}
export function Arcade({
  id,
  pad,
  quit,
  finish,
}: {
  id: number
  pad: Ref<Pad>
  quit: () => void
  finish: (score: number) => void
}) {
  const [sequence] = useState(() => Array.from({ length: 5 }, () => Math.floor(Math.random() * 3)))
  const [round, setRound] = useState(0),
    [points, setPoints] = useState(0),
    [lane, setLane] = useState(1)
  const [ms, time] = useState(0),
    [running, start] = useState(false),
    [answered, answer] = useState<boolean | null>(null)
  const lock = useRef(false)
  const target = sequence[round],
    end = id === 3 ? 15000 : 3100
  const done = round === 5,
    reveal = id === 3 && round === 0 && ms < 3500
  const bite = 1200 + target * 450
  function score(hit: boolean) {
    if (lock.current) return
    lock.current = true
    answer(hit)
    if (hit) setPoints((v) => v + 1)
  }
  useEffect(() => {
    if (!running || done || answered !== null) return
    let prev = performance.now()
    const handle = setInterval(() => {
      const now = performance.now()
      const delta = Math.min(120, now - prev)
      if (!document.hidden) time((t) => t + delta)
      prev = now
    }, 40)
    return () => clearInterval(handle)
  }, [round, running, done, answered])
  useEffect(() => {
    if (ms >= end) score(id === 0 && lane === target)
  }, [ms, end, lane, target, id])
  useEffect(() => {
    if (answered === null) return
    const h = setTimeout(() => {
      const total = points
      if (round === 4) finish(total)
      time(0)
      setRound(round + 1)
      answer(null)
      lock.current = false
    }, 480)
    return () => clearTimeout(h)
  }, [answered, round, points]) // One settlement per round, even when the parent clock updates.
  function next(step: number) {
    if (running && !done && !reveal && answered === null) setLane((v) => (v + step + 3) % 3)
  }
  function ok() {
    if (done) return quit()
    if (!running) {
      start(true)
      return
    }
    if (reveal || answered !== null) return
    if (id === 0) return next(-1)
    if (id === 1) score(ms >= 700 && lane === target)
    if (id === 2) score(ms >= 1850 && ms <= 2750)
    if (id === 3) score(lane === target)
    if (id === 4) score(ms >= bite && ms <= bite + 800)
  }
  useImperativeHandle(pad, () => ({ next, ok, back: quit }))
  if (!running || done)
    return (
      <button className="intro" onClick={ok}>
        <b>{titles[id]}</b>
        {done ? (
          <>
            {points}/5 · +{points} ★<small>{points >= 3 ? '¡Victoria!' : 'Sigue practicando'}</small>
          </>
        ) : (
          guides[id]
        )}
        <b>{done ? 'Volver' : 'OK · Empezar'}</b>
      </button>
    )
  const pos = 12 + target * 33
  return (
    <div className="arcade">
      <div>
        {titles[id]} · {round + 1}/5
      </div>
      <svg viewBox="0 0 100 42" fill="currentColor" shapeRendering="crispEdges" onClick={ok}>
        {id === 0 && (
          <>
            <Sprite id={0} x={pos} y={Math.floor(ms / 100)} />
            <Sprite id={4} x={12 + lane * 33} y={36} />
          </>
        )}
        {id === 1 && (
          <>
            {[0, 1, 2].map((i) => (
              <rect key={i} x={8 + i * 33} width="18" y="28" height="3" />
            ))}
            {ms >= 700 && <Sprite id={1} x={pos} y={23} />}
            <rect x={8 + lane * 33} y="34" width="18" height="2" />
          </>
        )}
        {id === 2 && (
          <>
            <rect y="36" width="100" height="1" />
            <Sprite id={2} x={16} y={answered ? 18 : 31} />
            <Sprite id={3} x={92 - Math.floor(ms / 32)} y={29} />
          </>
        )}
        {id === 3 && (
          <text x="50" y="26" textAnchor="middle" fontSize="13">
            {reveal ? sequence.map((i) => symbols[i]).join(' ') : symbols[lane]}
          </text>
        )}
        {id === 4 && (
          <>
            <rect x="50" width="1" height="28" />
            <rect y="29" height="1" width="100" />
            <Sprite id={0} x={Math.floor(85 - ms / 45)} y={34} />
            <text x="50" y="22" textAnchor="middle" fontSize="13">
              {ms >= bite && ms <= bite + 800 ? '¡PICA!' : '…'}
            </text>
          </>
        )}
      </svg>
      <div role="status">
        {answered !== null
          ? answered
            ? '¡Bien!'
            : 'Fallaste'
          : reveal
            ? 'Memoriza'
            : id === 0
              ? '▶ derecha · OK izq.'
              : id === 3
                ? symbols.join('  ')
                : guides[id]}
      </div>
    </div>
  )
}
