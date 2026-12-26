import { fresh, restore, type Life, progress, remember, forecast, today } from './life'
import { items, type Accessory } from './boutique'

export type Stat = 'hunger' | 'joy' | 'energy' | 'love'
export type Care = 'eat' | 'pet' | 'play' | 'sleep' | 'wake'
export type Game = {
  life: Life
  coins: number
  owned: Accessory[]
  wearing: Accessory | null
  name: string
  stats: Record<Stat, number>
  asleep: boolean
  pocket: boolean
  night: boolean
  sound: boolean
}

const key = 'pixelcat.save.v1'
const initial: Game = {
  life: fresh(),
  coins: 2,
  owned: [],
  wearing: null,
  name: 'Mochi',
  stats: { hunger: 26, joy: 78, energy: 85, love: 92 },
  asleep: false,
  pocket: true,
  night: true,
  sound: false,
}

function limit(value: number) {
  return Math.min(100, Math.max(0, value))
}

export function loadGame(): Game {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!data || typeof data !== 'object') return initial
    const stats = { ...initial.stats }
    for (const stat of Object.keys(stats) as Stat[]) {
      const score = data.stats?.[stat]
      if (typeof score === 'number' && Number.isFinite(score)) stats[stat] = limit(Math.round(score))
    }
    const owned = items
      .map((item) => item.id)
      .filter((id) => Array.isArray(data.owned) && data.owned.includes(id))
    return resume(
      {
        life: restore(data.life, Date.now()),
        coins: Number.isSafeInteger(data.coins) && data.coins >= 0 ? data.coins : initial.coins,
        owned,
        wearing: owned.includes(data.wearing) ? data.wearing : null,
        name: typeof data.name === 'string' ? data.name.trim().slice(0, 18) || initial.name : initial.name,
        stats,
        asleep: data.asleep === true,
        pocket: data.pocket !== false,
        night: data.night !== false,
        sound: data.sound === true,
      },
      Date.now(),
    )
  } catch {
    return initial
  }
}

export function saveGame(game: Game) {
  try {
    localStorage.setItem(key, JSON.stringify(game))
    return true
  } catch {
    return false
  }
}

const effects: Record<Care, Partial<Record<Stat, number>>> = {
  eat: { hunger: -24, joy: 4 },
  pet: { love: 14, joy: 8 },
  play: { joy: 18, love: 5, hunger: 5, energy: -9 },
  sleep: { energy: 10 },
  wake: {},
}

export function care(game: Game, action: Care): Game {
  if ((game.asleep && action !== 'wake') || (!game.asleep && action === 'wake')) return game
  const stats = { ...game.stats }
  for (const stat of Object.keys(stats) as Stat[]) {
    stats[stat] = limit(stats[stat] + (effects[action][stat] ?? 0))
  }
  const improved =
    stats.hunger < game.stats.hunger ||
    stats.love > game.stats.love ||
    stats.joy > game.stats.joy ||
    stats.energy > game.stats.energy
  const coins = improved ? Math.min(Number.MAX_SAFE_INTEGER, game.coins + 1) : game.coins
  return {
    ...game,
    life: improved ? progress(game.life, ['eat', 'pet', 'play', 'sleep'].indexOf(action)) : game.life,
    coins,
    stats,
    asleep: action === 'sleep',
  }
}

export function tick(game: Game): Game {
  const { hunger, joy, energy, love } = game.stats
  return {
    ...game,
    stats: game.asleep
      ? { hunger, joy, energy: limit(energy + 4), love }
      : {
          hunger: hunger < 78 ? hunger + 1 : hunger,
          joy: joy > 30 ? joy - 1 : joy,
          energy: energy > 25 ? energy - 1 : energy,
          love: love > 45 ? love - 1 : love,
        },
  }
}

export function dress(game: Game, id: Accessory): Game {
  if (game.owned.includes(id)) return { ...game, wearing: game.wearing === id ? null : id }
  const item = items.find((item) => item.id === id)
  if (!item || game.coins < item.price) return game
  return {
    ...game,
    life: remember(game.life, 'Primer accesorio'),
    coins: game.coins - item.price,
    owned: [...game.owned, id],
    wearing: id,
  }
}

export function resume(game: Game, now: number): Game {
  const absent = Math.max(0, now - game.life.seen)
  let life = { ...game.life, seen: now }
  const gift = life.gift !== today(now) && now >= game.life.seen
  if (gift) life = remember({ ...life, gift: today(now) }, 'Regalo diario')
  if (forecast(life, now).birthday) life = remember(life, '¡Cumpleaños!')
  const ticks = life.warm === 3 ? Math.min(8, Math.floor(absent / 900000)) : 0
  let next: Game = { ...game, life, coins: game.coins + (gift ? (forecast(life, now).birthday ? 10 : 3) : 0) }
  for (let i = 0; i < ticks; i++) next = tick(next)
  if (ticks >= 4) next = { ...next, life: progress(life, 4, 0) }
  return next
}
