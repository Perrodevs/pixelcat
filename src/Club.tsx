import { useState, useImperativeHandle, type Ref, type Dispatch, type SetStateAction } from 'react'
import { Arcade, titles, type Pad } from './Arcade'
import {
  stage,
  stages,
  traits,
  trait,
  pets,
  shells,
  forecast,
  seasons,
  day,
  remember,
  progress,
  type Life,
} from './life'
import type { Game } from './game'

export const charms = ['★', '♥', '☾', '❀']
export const stickers = ['', '✿', '♥', '⚡︎', '☁︎']
const lists = {
  shell: shells,
  charm: charms,
  sticker: ['Sin pegatina', ...stickers.slice(1)],
  tint: ['Oliva', 'Azul', 'Ámbar', 'Lavanda'],
  weather: ['Automático', 'Despejado', 'Lluvia', 'Nieve'],
  pet: pets,
}
const design = ['Carcasa', 'Llavero', 'Pegatina', 'Pantalla']
const root = ['Juegos', 'Personalizar', 'Mi gatito', 'Álbum', 'Reloj y clima', 'Apagar']
type Menu =
  keyof typeof lists | 'root' | 'games' | 'design' | 'cat' | 'album' | 'weatherMenu' | 'off' | 'gallery'
export function Club({
  game,
  setGame,
  quit,
  pad,
  photo,
  now,
}: {
  game: Game
  setGame: Dispatch<SetStateAction<Game>>
  quit: () => void
  pad: Ref<Pad>
  photo: string
  now: number
}) {
  const [menu, open] = useState<Menu>('root'),
    [cursor, move] = useState(0),
    [arcade, play] = useState(-1)
  const l = game.life,
    env = forecast(l, now)
  const change = (patch: Partial<Life>) => setGame((g) => ({ ...g, life: { ...g.life, ...patch } }))
  function go(m: Menu) {
    open(m)
    move(0)
  }
  function back() {
    if (menu === 'root' || menu === 'off') quit()
    else if (['shell', 'charm', 'sticker', 'tint'].includes(menu)) go('design')
    else if (menu === 'pet') go('cat')
    else if (menu === 'weather') go('weatherMenu')
    else if (menu === 'gallery') go('album')
    else go('root')
  }
  const unlocked = stage(l) < 3 ? 1 : Math.min(7, 2 + l.wins)
  const album = [...l.photos.slice().reverse(), ...l.memories.slice().reverse()]
  if (!album.length) album.push('Primer día')
  const rows =
    menu === 'root'
      ? root
      : menu === 'design'
        ? design
        : menu === 'games'
          ? titles
          : menu === 'weatherMenu'
            ? [
                l.auto ? 'Reloj automático ✓' : 'Usar hora local',
                'Clima',
                l.buzz ? 'Vibración sí' : 'Vibración no',
              ]
            : menu === 'cat'
              ? ['Colección · ' + unlocked + '/7']
              : menu === 'album'
                ? ['Guardar foto', 'Ver recuerdos']
                : menu === 'gallery'
                  ? album
                  : menu === 'off'
                    ? ['Encender']
                    : lists[menu]
  function next(step = 1) {
    move((i) => (i + step + rows.length) % rows.length)
  }
  function ok(i = cursor) {
    if (menu === 'root') return go((['games', 'design', 'cat', 'album', 'weatherMenu', 'off'] as const)[i])
    if (menu === 'games') return play(i)
    if (menu === 'design') return go((['shell', 'charm', 'sticker', 'tint'] as const)[i])
    if (menu === 'cat') return go('pet')
    if (menu === 'weatherMenu') {
      if (i === 0) change({ auto: !l.auto })
      if (i === 1) go('weather')
      if (i === 2) change({ buzz: !l.buzz })
      return
    }
    if (menu === 'album') {
      if (i === 0 && photo) change({ photos: [...l.photos, photo].slice(-8) })
      go('gallery')
      return
    }
    if (menu === 'gallery') return next()
    if (menu === 'off') return quit()
    if (menu === 'pet' && i >= unlocked) {
      move(i)
      return
    }
    change({ [menu]: i })
    back()
  }
  useImperativeHandle(arcade < 0 ? pad : null, () => ({ next, ok, back }))
  if (arcade >= 0)
    return (
      <Arcade
        id={arcade}
        pad={pad}
        quit={() => play(-1)}
        finish={(score) => {
          setGame((g) => {
            const records = g.life.records.slice()
            records[arcade] = Math.max(records[arcade], score)
            const won = score >= 3
            const updated = { ...g.life, records, wins: g.life.wins + Number(won) }
            const life = score
              ? progress(won ? remember(updated, 'Primera victoria') : updated, 5, won ? 2 : 1)
              : updated
            return {
              ...g,
              life,
              coins: g.coins + score,
              stats: { ...g.stats, joy: Math.min(100, g.stats.joy + score * 3) },
            }
          })
        }}
      />
    )
  if (menu === 'off') return <button className="off" aria-label="Encender" onClick={quit} />
  if (menu === 'gallery')
    return (
      <button className="intro" onClick={() => next()}>
        {rows[cursor].startsWith('data:') ? (
          <img src={rows[cursor]} alt="Recuerdo" />
        ) : (
          <>
            <b>✦</b>
            {rows[cursor]}
          </>
        )}
        <small>
          {cursor + 1}/{rows.length} · Siguiente
        </small>
      </button>
    )
  const start = Math.floor(cursor / 4) * 4
  const heading =
    menu === 'root'
      ? 'Club Pixel'
      : menu === 'design'
        ? 'Personalizar'
        : menu === 'games'
          ? 'Juegos · récord'
          : menu === 'cat'
            ? game.name
            : menu === 'weatherMenu'
              ? seasons[env.season]
              : menu === 'album'
                ? 'Álbum'
                : menu === 'pet'
                  ? 'Colección'
                  : menu === 'weather'
                    ? 'Clima'
                    : design[['shell', 'charm', 'sticker', 'tint'].indexOf(menu)]
  return (
    <div className="club">
      <b>
        {heading}{' '}
        {rows.length > 4 && (
          <button className="more" aria-label="Otra página" onClick={() => move(start ? 0 : 4)}>
            {start ? 2 : 1}/2 ▶︎
          </button>
        )}
      </b>
      {menu === 'cat' && (
        <div>
          {stages[stage(l)]} · {traits[trait(l)]}
          <br />
          {Math.floor((now - l.born) / day)} días · {l.xp} XP
          <br />
          Victorias {l.wins}
        </div>
      )}
      {menu === 'weatherMenu' && (
        <small>
          {new Date(now).toLocaleDateString('es-MX')} · {lists.weather[env.weather]}
        </small>
      )}
      {menu === 'album' && <small>Últimas 8 fotos · {l.photos.length}/8</small>}
      {rows.slice(start, start + 4).map((s, j) => {
        const i = start + j
        return (
          <button key={i} aria-pressed={cursor === i} onClick={() => ok(i)}>
            {s}
            <span>
              {menu === 'pet' && i >= unlocked
                ? stage(l) < 3
                  ? 'Adulto'
                  : i - 1 + ' ♛'
                : menu === 'games'
                  ? l.records[i] + '/5'
                  : menu in lists && l[menu as keyof typeof lists] === i
                    ? '✓'
                    : cursor === i
                      ? '◂'
                      : ''}
            </span>
          </button>
        )
      })}
    </div>
  )
}
