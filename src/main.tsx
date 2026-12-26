import { Club, charms, stickers } from './Club'
import type { Pad } from './Arcade'
import { forecast, remember, stage, type Life } from './life'
import { resume } from './game'
import '@fontsource/pixelify-sans/latin-700.css'
import { items, type Accessory } from './boutique'
import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { drawPocket, drawRoom, type Pose } from './art'
import { dress, care, loadGame, saveGame, tick, type Care, type Stat } from './game'
import './style.css'

const icons = {
  cat: ['#.....#', '##...##', '#######', '##.#.##', '#######', '.#####.'],
  bowl: ['.......', '.#.#.#.', '.#.#.#.', '#######', '.#####.', '..###..'],
  heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  ball: ['..###..', '.#####.', '##..###', '###..##', '.#####.', '..###..'],
  sleep: ['.#####.', '....#..', '...#...', '..#....', '.#####.', '.......'],
  moon: ['...##..', '..##...', '.##....', '.###..#', '..#####', '...###.'],
  sun: ['...#...', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '...#...'],
  audio: ['..#..#.', '.##...#', '###.#.#', '###.#.#', '.##...#', '..#..#.'],
  mute: ['..#....', '.##.#.#', '###..#.', '###..#.', '.##.#.#', '..#....'],
  pen: ['.....#.', '....###', '...###.', '..###..', '.###...', '.##....', '.#.....'],
  bolt: ['...###.', '..###..', '.###...', '.#####.', '...###.', '..##...', '..#....'],
  star: ['...#...', '..###..', '#######', '.#####.', '.##.##.', '.#...#.'],
  arrow: ['..#####', '.....##', '....#.#', '...#..#', '..#....', '.#.....'],
} as const

function Icon({ kind }: { kind: keyof typeof icons }) {
  const pixels = icons[kind].flatMap((row, y) =>
    [...row].flatMap((pixel, x) => (pixel === '#' ? [`${x * 2}px ${y * 2}px 0 currentColor`] : [])),
  )
  return (
    <span className="icon" aria-hidden="true" style={{ '--pixels': pixels.join(',') } as CSSProperties} />
  )
}

const meters: { id: Stat; label: string; icon: keyof typeof icons }[] = [
  { id: 'hunger', label: 'Hambre', icon: 'bowl' },
  { id: 'joy', label: 'Felicidad', icon: 'star' },
  { id: 'energy', label: 'Energía', icon: 'bolt' },
  { id: 'love', label: 'Cariño', icon: 'heart' },
]
const actions = [
  { id: 'eat', label: 'Alimentar', icon: 'bowl' },
  { id: 'pet', label: 'Acariciar', icon: 'heart' },
  { id: 'play', label: 'Jugar', icon: 'ball' },
  { id: 'sleep', label: 'Dormir', icon: 'sleep' },
] as const
const duration: Partial<Record<Pose, number>> = { eat: 2200, pet: 2000, play: 1900, wake: 800, walk: 2100 }
const reactions: Record<Pose, string> = {
  idle: 'Está a gusto en su cuarto.',
  walk: 'Está dando una vuelta.',
  eat: '¡Ñam! Hora de las croquetas.',
  pet: 'Prrrr… le encantan las caricias.',
  play: '¡A perseguir la pelotita!',
  sleep: 'Duerme en su camita.',
  wake: '¡Ya despertó!',
}

function playChime(audio: AudioContext, action: Care) {
  const notes: Record<Care, number[]> = {
    eat: [392, 523],
    pet: [523, 659, 784],
    play: [440, 587, 880],
    sleep: [523, 392, 262],
    wake: [392, 659],
  }
  void audio
    .resume()
    .then(() =>
      notes[action].forEach((frequency, i) => {
        const start = audio.currentTime + i * 0.085
        const oscillator = audio.createOscillator()
        const volume = audio.createGain()
        oscillator.type = 'triangle'
        oscillator.frequency.value = frequency
        volume.gain.setValueAtTime(0.06, start)
        volume.gain.exponentialRampToValueAtTime(0.001, start + 0.12)
        oscillator.connect(volume).connect(audio.destination)
        oscillator.start(start)
        oscillator.stop(start + 0.13)
      }),
    )
    .catch(() => {})
}

function Room({
  life,
  pocket,
  night,
  pose,
  started,
  wearing,
}: {
  life: Life
  pocket: boolean
  wearing: Accessory | null
  night: boolean
  pose: Pose
  started: number
}) {
  const pointer = useRef(52)
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    let handle = 0
    let last = -Infinity
    const render = (now: number) => {
      if (now - last >= 70) {
        const draw = pocket ? drawPocket : drawRoom
        draw(
          ctx,
          night,
          pose,
          Math.max(0, now - started),
          now,
          preference.matches,
          wearing,
          life,
          pointer.current,
        )
        last = now
      }
      handle = requestAnimationFrame(render)
    }
    render(performance.now())
    return () => cancelAnimationFrame(handle)
  }, [night, pose, started, wearing, pocket, life])

  return (
    <canvas
      ref={canvas}
      onPointerMove={(e) => (pointer.current = (e.nativeEvent.offsetX / e.currentTarget.clientWidth) * 104)}
      onPointerLeave={() => (pointer.current = 52)}
      width={pocket ? 104 : 256}
      height={pocket ? 60 : 144}
      role="img"
      aria-label={`PixelCat de ${night ? 'noche' : 'día'}. ${reactions[pose]}`}
    />
  )
}

function App() {
  const [game, setGame] = useState(loadGame)
  const [now, clockTime] = useState(Date.now)
  const [club, enter] = useState(false)
  const [photo, snap] = useState('')
  const pad = useRef<Pad>(null)
  const egg = stage(game.life) === 0
  const env = forecast(game.life, now)
  const night = game.life.auto ? env.night : game.night
  const [notice, tell] = useState('')
  useEffect(() => {
    const timer = setInterval(() => clockTime(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => tell(''), 3500)
    return () => clearTimeout(id)
  }, [notice])
  const [animation, setAnimation] = useState({ pose: 'idle' as Pose, started: 0 })
  const [editName, setEditName] = useState(false)
  const [draft, setDraft] = useState(game.name)
  const [saved, setSaved] = useState(true)
  const audio = useRef<AudioContext | null>(null)
  const renameForm = useRef<HTMLFormElement>(null)
  const renameButton = useRef<HTMLButtonElement>(null)
  const restoreNameFocus = useRef(false)
  const pose = game.asleep ? 'sleep' : animation.pose

  useEffect(() => {
    setSaved(saveGame({ ...game, life: { ...game.life, seen: Date.now() } }))
  }, [game])
  useEffect(() => {
    const resumeClock = () => {
      if (document.hidden) setGame((g) => ({ ...g, life: { ...g.life, seen: Date.now() } }))
      else setGame((g) => resume(g, Date.now()))
    }
    document.addEventListener('visibilitychange', resumeClock)
    return () => document.removeEventListener('visibilitychange', resumeClock)
  }, [])
  useEffect(() => {
    let visibleSince = performance.now()
    const reset = () => {
      visibleSince = performance.now()
    }
    document.addEventListener('visibilitychange', reset)
    const clock = window.setInterval(() => {
      if (document.hidden || performance.now() - visibleSince < 44_500) return
      reset()
      setGame((g) => {
        const t = Date.now()
        const updated = resume({ ...g, life: { ...g.life, seen: t } }, t)
        return stage(g.life) ? tick(updated) : updated
      })
    }, 1000)
    return () => {
      window.clearInterval(clock)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [])
  useEffect(() => {
    if (game.asleep) return
    const timeout = window.setTimeout(() => {
      setAnimation({ pose: animation.pose === 'idle' ? 'walk' : 'idle', started: performance.now() })
    }, duration[animation.pose] ?? 12_000)
    return () => window.clearTimeout(timeout)
  }, [animation, game.asleep])
  useEffect(() => {
    if (!editName && restoreNameFocus.current) {
      renameButton.current?.focus()
      restoreNameFocus.current = false
    }
  }, [editName])

  function interact(action: Care) {
    const preview = care(game, action)
    if (stage(preview.life) > stage(game.life)) tell('¡Evolución!')
    else if (preview.coins > game.coins) tell('+1 ★')
    setGame((current) => care(current, action))
    setAnimation({ pose: action === 'sleep' ? 'idle' : action, started: performance.now() })
    if (game.sound && typeof AudioContext !== 'undefined') {
      try {
        audio.current ??= new AudioContext()
        playChime(audio.current, action)
      } catch {
        // Audio is optional on browsers that restrict Web Audio.
      }
    }
  }

  function closeName() {
    restoreNameFocus.current = true
    setEditName(false)
  }

  function rename(event: FormEvent) {
    event.preventDefault()
    const name = draft.trim()
    if (name) setGame((current) => ({ ...current, name }))
    closeName()
  }

  const [selected, select] = useState(0)
  const [page, show] = useState<'home' | 'stats' | 'shop' | 'options'>('home')
  const [cursor, move] = useState(0)
  const { pocket } = game
  const menu = [
    ...actions,
    { label: 'Estado', icon: 'star' },
    { label: 'Tienda', icon: 'cat' },
    { label: 'Ajustes', icon: 'sun' },
    { label: 'Club Pixel', icon: 'bolt' },
  ] as const
  const options = [
    night ? 'Pasar a día' : 'Pasar a noche',
    game.sound ? 'Silenciar' : 'Activar sonido',
    pocket ? 'Ver habitación' : 'Ver jardín LCD',
    'Cambiar nombre',
  ]
  function back() {
    if (club) return pad.current?.back()
    if (egg) return
    if (editName) return closeName()
    if (page === 'home') select(0)
    show('home')
    move(0)
  }
  function cycle(step = 1) {
    if (club) return pad.current?.next(step)
    if (egg) return
    if (editName) return
    if (page === 'stats') return back()
    const size = page === 'home' ? menu.length : page === 'shop' ? items.length : options.length
    if (page === 'home') select((i) => (i + step + size) % size)
    else move((i) => (i + step + size) % size)
  }
  function confirm(i = page === 'home' ? selected : cursor) {
    if (club) return pad.current?.ok()
    if (egg) {
      const life = { ...game.life, warm: game.life.warm + 1 }
      if (life.warm === 3) tell('¡Nació!')
      setGame({ ...game, life: life.warm === 3 ? remember(life, '¡Nació!') : life })
      return
    }
    if (i === 7 && page === 'home') {
      snap(document.querySelector('canvas')?.toDataURL() ?? '')
      enter(true)
      return
    }
    if (editName) return
    if (page === 'stats') return back()
    if (page === 'shop') {
      move(i)
      const next = dress(game, items[i].id)
      if (next !== game) {
        setGame(next)
        back()
      }
      return
    }
    if (page === 'options') {
      move(i)
      if (i === 0) setGame({ ...game, night: !night, life: { ...game.life, auto: false } })
      if (i === 1) setGame({ ...game, sound: !game.sound })
      if (i === 2) setGame({ ...game, pocket: !pocket })
      if (i === 3) {
        setDraft(game.name)
        setEditName(true)
      } else back()
      return
    }
    select(i)
    if (i >= 4) {
      show(i === 4 ? 'stats' : i === 5 ? 'shop' : 'options')
      move(0)
      return
    }
    if (game.asleep && i !== 3) {
      select(3)
      return
    }
    interact(game.asleep ? 'wake' : actions[i].id)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (editName || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key.startsWith('Arrow') && e.target instanceof HTMLButtonElement) e.target.blur()
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') cycle()
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') cycle(-1)
      else if (e.key === 'Escape') back()
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) confirm()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const label = (i: number) => (i === 3 && game.asleep ? 'Despertar' : menu[i].label)
  const hint = game.asleep
    ? 'Zzz…'
    : game.stats.hunger >= 65
      ? '¡Croquetas!'
      : game.stats.energy <= 35
        ? '¡Sueño!'
        : game.stats.joy <= 45
          ? '¡Juega!'
          : ''
  return (
    <main
      data-color={game.life.shell}
      data-tint={game.life.tint}
      onClickCapture={(e) => {
        if (!(e.target instanceof Element) || !e.target.closest('button')) return
        if (game.life.buzz) navigator.vibrate?.(16)
        if (game.sound && typeof AudioContext !== 'undefined') {
          try {
            const a = (audio.current ??= new AudioContext())
            void a.resume().catch(() => {})
            const o = a.createOscillator(),
              v = a.createGain()
            o.type = 'square'
            o.frequency.value = 880
            v.gain.value = 0.018
            o.connect(v).connect(a.destination)
            o.start()
            o.stop(a.currentTime + 0.035)
          } catch {
            /* optional sound */
          }
        }
      }}
    >
      <div className="device">
        <div className="ear left" />
        <div className="ear right" />
        <div className="loop" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <b>{charms[game.life.charm]}</b>
        </div>
        <div className="case">
          <h1>PixelCat</h1>
          <span className="sticker">{stickers[game.life.sticker]}</span>
          <div className="bezel">
            <section className="lcd" aria-label="Mascota de bolsillo">
              <header>
                <time>{new Date(now).toTimeString().slice(0, 5)}</time>
                <span>{game.name}</span>
                <i
                  className="battery"
                  title="Energía"
                  style={{ '--charge': game.stats.energy + '%' } as CSSProperties}
                />
                <button
                  aria-label="Monedas y tienda"
                  onClick={() => {
                    if (!editName && !club && !egg) {
                      show('shop')
                      move(0)
                    }
                  }}
                >
                  <Icon kind="star" />
                  {game.coins}
                </button>
              </header>
              {club ? (
                <Club
                  pad={pad}
                  game={game}
                  setGame={setGame}
                  quit={() => enter(false)}
                  photo={photo}
                  now={now}
                />
              ) : egg ? (
                <button className="intro" onClick={() => confirm()}>
                  <b>¡Dame calor!</b>
                  <span className="egg">✦</span>
                  <small>OK · {game.life.warm}/3</small>
                </button>
              ) : page === 'home' ? (
                <>
                  <Room
                    life={game.life}
                    pocket={pocket}
                    night={night}
                    pose={pose}
                    started={animation.started}
                    wearing={game.wearing}
                  />
                  <div className="readout" role="status">
                    <span>▸ {label(selected)}</span>
                    <span>
                      {notice ||
                        hint ||
                        (env.birthday
                          ? '¡Cumple!'
                          : game.life.auto && env.twilight
                            ? night
                              ? 'Noche'
                              : new Date(now).getHours() === 6
                                ? 'Alba'
                                : 'Ocaso'
                            : '')}
                    </span>
                  </div>
                  <nav aria-label="Acciones">
                    {menu.map((a, i) => (
                      <button
                        key={a.label}
                        aria-label={label(i)}
                        title={label(i)}
                        aria-pressed={selected === i}
                        onClick={() => confirm(i)}
                      >
                        <Icon kind={game.asleep && i === 3 ? 'sun' : a.icon} />
                      </button>
                    ))}
                  </nav>
                </>
              ) : (
                <div className="sub">
                  {editName ? (
                    <form
                      ref={renameForm}
                      onSubmit={rename}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') closeName()
                      }}
                    >
                      <label>
                        Nombre
                        <input
                          autoFocus
                          value={draft}
                          maxLength={18}
                          onChange={(e) => setDraft(e.target.value)}
                        />
                      </label>
                      <button>Guardar</button>
                    </form>
                  ) : page === 'stats' ? (
                    meters.map((m) => (
                      <div className="stat" key={m.id}>
                        <span>{m.label}</span>
                        <meter min={0} max={100} value={game.stats[m.id]} aria-label={m.label} />
                        {game.stats[m.id]}%
                      </div>
                    ))
                  ) : page === 'shop' ? (
                    <>
                      {items.map((item, i) => (
                        <button key={item.id} aria-pressed={cursor === i} onClick={() => confirm(i)}>
                          <svg width="18" height="12" viewBox="0 0 9 6" aria-hidden="true">
                            {item.pixels.flatMap((row, y) =>
                              [...row].map((pixel, x) =>
                                pixel === '.' ? null : (
                                  <rect
                                    key={y * 9 + x}
                                    x={x}
                                    y={y}
                                    width="1"
                                    height="1"
                                    fill="currentColor"
                                    opacity={pixel === '2' ? 0.45 : 1}
                                  />
                                ),
                              ),
                            )}
                          </svg>
                          {item.name}{' '}
                          <span>
                            {game.wearing === item.id
                              ? 'Quitar'
                              : game.owned.includes(item.id)
                                ? 'Poner'
                                : item.price + ' ★'}
                          </span>
                        </button>
                      ))}
                      <small>
                        {game.coins < items[cursor].price && !game.owned.includes(items[cursor].id)
                          ? 'Cuídame para ganar ★'
                          : 'OK para cambiar'}
                      </small>
                    </>
                  ) : (
                    options.map((o, i) => (
                      <button
                        key={o}
                        ref={i === 3 ? renameButton : null}
                        aria-pressed={cursor === i}
                        onClick={() => confirm(i)}
                      >
                        {o}
                      </button>
                    ))
                  )}
                </div>
              )}
            </section>
          </div>
          <div className="keys">
            <button disabled={editName} onClick={() => cycle()}>
              <span>
                <i className="triangle" />
              </span>
              Elegir
            </button>
            <button onClick={() => (editName ? renameForm.current?.requestSubmit() : confirm())}>
              <span aria-hidden="true">♥︎</span>OK
            </button>
            <button onClick={back}>
              <span aria-hidden="true">↶</span>Volver
            </button>
          </div>
          <div className="speaker" aria-hidden="true">
            •••••
          </div>
        </div>
      </div>
      {!saved && <p role="alert">No se pudo guardar la partida</p>}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
