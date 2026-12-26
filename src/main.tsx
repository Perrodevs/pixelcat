import { items, type Accessory } from './boutique'
import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { drawRoom, type Pose } from './art'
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
  const pixels = icons[kind].flatMap((row, y) => [...row].flatMap((pixel, x) =>
    pixel === '#' ? [`${x * 2}px ${y * 2}px 0 currentColor`] : [],
  ))
  return <span className="icon" aria-hidden="true" style={{ '--pixels': pixels.join(',') } as CSSProperties} />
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
    eat: [392, 523], pet: [523, 659, 784], play: [440, 587, 880], sleep: [523, 392, 262], wake: [392, 659],
  }
  void audio.resume().then(() => notes[action].forEach((frequency, i) => {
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
  })).catch(() => {})
}

function Room({ night, pose, started, wearing }: { wearing: Accessory | null; night: boolean; pose: Pose; started: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    let handle = 0
    let last = -Infinity
    const render = (now: number) => {
      if (now - last >= 70) {
        drawRoom(ctx, night, pose, Math.max(0, now - started), now, preference.matches, wearing)
        last = now
      }
      handle = requestAnimationFrame(render)
    }
    render(performance.now())
    return () => cancelAnimationFrame(handle)
  }, [night, pose, started, wearing])

  return <canvas ref={canvas} width={256} height={144} role="img" aria-label={`Habitación pixel art de ${night ? 'noche' : 'día'}. ${reactions[pose]}`} />
}

function App() {
  const [game, setGame] = useState(loadGame)
  const [animation, setAnimation] = useState({ pose: 'idle' as Pose, started: 0 })
  const [editName, setEditName] = useState(false)
  const [draft, setDraft] = useState(game.name)
  const [saved, setSaved] = useState(true)
  const audio = useRef<AudioContext | null>(null)
  const renameButton = useRef<HTMLButtonElement>(null)
  const restoreNameFocus = useRef(false)
  const pose = game.asleep ? 'sleep' : animation.pose

  useEffect(() => setSaved(saveGame(game)), [game])
  useEffect(() => {
    let visibleSince = performance.now()
    const reset = () => { visibleSince = performance.now() }
    document.addEventListener('visibilitychange', reset)
    const clock = window.setInterval(() => {
      if (document.hidden || performance.now() - visibleSince < 44_500) return
      reset()
      setGame(current => tick(current))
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
    setGame(current => care(current, action))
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
    if (name) setGame(current => ({ ...current, name }))
    closeName()
  }

  const mood = game.stats.hunger >= 65 ? 'Tiene antojo de croquetas.'
    : game.stats.energy <= 35 ? 'Le vendría bien una siesta.'
    : game.stats.joy <= 45 ? 'Tiene ganas de jugar.'
    : reactions.idle

  return (
    <main className="shell">
      <header className="masthead">
        <div className="brand">
          <span className="brand-mark"><Icon kind="cat" /></span>
          <div><h1>Pixel<span>Cat</span></h1><p>Tu mascota virtual</p></div>
        </div>
        <button className="sound" aria-label="Sonidos" aria-pressed={game.sound} title={game.sound ? 'Silenciar' : 'Activar sonidos'}
          onClick={() => setGame(current => ({ ...current, sound: !current.sound }))}>
          <Icon kind={game.sound ? 'audio' : 'mute'} />
          <span>Sonido {game.sound ? 'sí' : 'no'}</span>
        </button>
      </header>

      <div className="game">
        <section className="room panel" aria-label="Habitación">
          <div className="panel-top">
            <h2><span className="led" /> Habitación</h2>
            <div className="lighting" role="group" aria-label="Iluminación">
              <button aria-pressed={!game.night} onClick={() => setGame(current => ({ ...current, night: false }))}><Icon kind="sun" /> Día</button>
              <button aria-pressed={game.night} onClick={() => setGame(current => ({ ...current, night: true }))}><Icon kind="moon" /> Noche</button>
            </div>
          </div>
          <div className="viewport"><Room wearing={game.wearing} night={game.night} pose={pose} started={animation.started} /></div>
          <div className="caption"><span className="caption-icon"><Icon kind={pose === 'sleep' ? 'moon' : pose === 'pet' ? 'heart' : 'cat'} /></span>
            <p role="status">{pose === 'idle' || pose === 'walk' ? (pose === 'walk' && mood === reactions.idle ? reactions.walk : mood) : reactions[pose]}</p>
          </div>
        </section>

        <section className="controls panel" aria-labelledby="care-heading">
          <h2 id="care-heading">Cuidados</h2>
          <div className="buttons">
            {actions.map(({ id, label, icon }) => {
              const wake = game.asleep && id === 'sleep'
              return <button className={`action ${id}`} key={id} disabled={game.asleep && !wake} onClick={() => interact(wake ? 'wake' : id)}>
                <span className="action-icon"><Icon kind={wake ? 'sun' : icon} /></span><span>{wake ? 'Despertar' : label}</span>
              </button>
            })}
          </div>
        </section>

        <aside className="panel profile" aria-label="Estado de la mascota">
          <div className="identity">
            <img src={`${import.meta.env.BASE_URL}cat.png`} alt="" width={54} height={54} />
            <div className="identity-text">
              <p>Tu gatito</p>
              {editName ? (
                <form className="rename" onSubmit={rename} onKeyDown={event => { if (event.key === 'Escape') closeName() }}>
                  <input aria-label="Nombre del gato" value={draft} placeholder="Nombre" maxLength={18} autoFocus
                    onFocus={event => event.target.select()} onChange={event => setDraft(event.target.value)} />
                  <button aria-label="Guardar nombre" type="submit">✓</button>
                </form>
              ) : <h2>{game.name}</h2>}
            </div>
            {!editName && <button ref={renameButton} className="edit" aria-label="Cambiar nombre" title="Cambiar nombre" onClick={() => { setDraft(game.name); setEditName(true) }}><Icon kind="pen" /></button>}
          </div>

          <div className="meters">
            {meters.map(({ id, label, icon }) => (
              <div className={`meter ${id}`} key={id}>
                <div className="meter-label"><span><Icon kind={icon} />{label}</span><span>{game.stats[id]}%</span></div>
                <div className="track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={game.stats[id]}
                  aria-valuetext={id === 'hunger' ? `${game.stats[id]}%, menos es mejor` : undefined}>
                  <span style={{ width: `${game.stats[id]}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="save" role="status"><span className="led" />{saved ? 'Progreso guardado' : 'Guardado local no disponible'}</div>
        </aside>
      </div>

      <section className="boutique panel" aria-label="Tienda de accesorios">
        <div className="panel-top">
          <h2>Accesorios</h2>
          <strong role="status"><Icon kind="star" /> {game.coins} {game.coins === 1 ? 'moneda' : 'monedas'}</strong>
        </div>
        <p>Gana una moneda por cada cuidado que mejore el estado de {game.name}. Al comprar un accesorio se lo pondrás al instante.</p>
        <div className="shelf">
          {items.map(item => {
            const owned = game.owned.includes(item.id)
            const on = game.wearing === item.id
            return <button key={item.id} className="action" aria-pressed={on}
              disabled={!owned && game.coins < item.price} onClick={() => setGame(current => dress(current, item.id))}>
              <svg viewBox="0 0 9 6" width="45" height="30" aria-hidden="true" shapeRendering="crispEdges">
                {item.pixels.flatMap((row, y) => [...row].map((pixel, x) => pixel === '.' ? null :
                  <rect key={y * 9 + x} x={x} y={y} width="1" height="1" fill={item.colors[Number(pixel)-1]} />))}
              </svg>
              <span>{item.name}<small>{on ? 'En uso · Quitar' : owned ? 'Poner' : item.price + ' monedas'}</small></span>
            </button>
          })}
        </div>
      </section>

      <footer><span>30 Days, 30 Projects · Día 05</span><a href="https://github.com/Perrodevs/pixelcat">GitHub <Icon kind="arrow" /></a></footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
